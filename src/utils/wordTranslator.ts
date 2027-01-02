import { BAC_UNITS } from '../data';
import { UNIT_PREFIX_OPPOSITES } from '../data/affixesData';
import { getArabicPosLabel, normalizeArabicText, stripArabicDiacritics } from './arabicPos';

export interface WordTranslation {
  word: string;
  detectedLanguage: 'en' | 'ar' | 'other';
  pos: 'noun' | 'verb' | 'adjective' | 'adverb' | 'phrase' | 'other';
  posAr: string;
  translationAr: string;
  translationEn: string;
  synonymsEn: string[];
  synonymsAr: string[];
  exampleEn: string;
  source: 'local' | 'ai';
}

const HISTORY_KEY = 'bacmaster_translator_history';
const MAX_HISTORY = 12;

let localEnMap: Map<string, WordTranslation> | null = null;
let localArMap: Map<string, WordTranslation> | null = null;
const apiCache = new Map<string, WordTranslation>();

function isArabic(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function splitArGloss(raw: string): string[] {
  return raw
    .split(/[\/،؛|]/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function buildLocalIndex(): {
  en: Map<string, WordTranslation>;
  ar: Map<string, WordTranslation>;
} {
  if (localEnMap && localArMap) {
    return { en: localEnMap, ar: localArMap };
  }
  const en = new Map<string, WordTranslation>();
  const ar = new Map<string, WordTranslation>();

  const registerEn = (key: string, entry: WordTranslation) => {
    const clean = key.trim().toLowerCase();
    if (clean && !en.has(clean)) {
      en.set(clean, entry);
    }
  };

  const registerAr = (raw: string, entry: WordTranslation) => {
    for (const part of splitArGloss(raw)) {
      const norm = normalizeArabicText(part);
      if (norm && norm.length >= 2 && !ar.has(norm)) {
        ar.set(norm, { ...entry, detectedLanguage: 'ar' });
      }
      const stripped = norm.startsWith('ال') && norm.length >= 4 ? norm.slice(2) : '';
      if (stripped && !ar.has(stripped)) {
        ar.set(stripped, { ...entry, detectedLanguage: 'ar' });
      }
    }
  };

  for (const unit of BAC_UNITS) {
    // 1. Vocabulary entries (highest detail)
    for (const v of unit.vocab) {
      const entry: WordTranslation = {
        word: v.word,
        detectedLanguage: 'en',
        pos: v.pos,
        posAr: getArabicPosLabel(v.pos),
        translationAr: v.meaningAr,
        translationEn: v.definitionEn,
        synonymsEn: v.synonyms.slice(0, 4),
        synonymsAr: (v.synonymsAr ?? []).slice(0, 4),
        exampleEn: v.exampleEn,
        source: 'local',
      };
      registerEn(v.word, entry);
      registerAr(v.meaningAr, entry);
      for (const s of v.synonymsAr ?? []) {
        registerAr(s, entry);
      }
    }

    // 2. Synonyms & Opposites entries
    for (const s of unit.synAnts) {
      const entry: WordTranslation = {
        word: s.word,
        detectedLanguage: 'en',
        pos: s.pos,
        posAr: getArabicPosLabel(s.pos),
        translationAr: s.meaningAr,
        translationEn: s.synonyms.length > 0 ? s.synonyms.slice(0, 2).join(', ') : s.word,
        synonymsEn: s.synonyms.slice(0, 4),
        synonymsAr: (s.synonymsAr ?? []).slice(0, 4),
        exampleEn: s.exampleEn,
        source: 'local',
      };
      registerEn(s.word, entry);
      registerAr(s.meaningAr, entry);
    }

    // 3. Verbs
    for (const vb of unit.verbs) {
      const entry: WordTranslation = {
        word: vb.base,
        detectedLanguage: 'en',
        pos: 'verb',
        posAr: getArabicPosLabel('verb'),
        translationAr: vb.meaningAr,
        translationEn: vb.definitionEn,
        synonymsEn: [],
        synonymsAr: (vb.synonymsAr ?? []).slice(0, 4),
        exampleEn: vb.exampleEn,
        source: 'local',
      };
      registerEn(vb.base, entry);
      registerEn(vb.past, { ...entry, word: vb.past });
      registerEn(vb.participle, { ...entry, word: vb.participle });
      registerAr(vb.meaningAr, entry);
    }

    // 4. Word families (verb / noun / adjective / adverb forms)
    for (const wf of unit.wordForms) {
      const siblings = [wf.verb, wf.noun, wf.adjective, wf.adverb]
        .filter((x): x is string => Boolean(x && x.trim() && x.trim() !== '-'))
        .map((x) => x.trim());
      const pairs: Array<{ form: string; pos: 'verb' | 'noun' | 'adjective' | 'adverb' }> = [
        { form: wf.verb, pos: 'verb' },
        { form: wf.noun, pos: 'noun' },
        { form: wf.adjective, pos: 'adjective' },
      ];
      if (wf.adverb) pairs.push({ form: wf.adverb, pos: 'adverb' });

      for (const { form, pos } of pairs) {
        if (!form || form === '-') continue;
        const entry: WordTranslation = {
          word: form,
          detectedLanguage: 'en',
          pos,
          posAr: getArabicPosLabel(pos),
          translationAr: wf.meaningAr,
          translationEn: `${wf.concept} (${pos})`,
          synonymsEn: siblings.filter((s) => s.toLowerCase() !== form.toLowerCase()).slice(0, 3),
          synonymsAr: [],
          exampleEn: wf.note ?? '',
          source: 'local',
        };
        registerEn(form, entry);
      }
    }

    // 5. Prefix opposites
    for (const opp of UNIT_PREFIX_OPPOSITES[unit.id] ?? []) {
      const pos = opp.pos ?? 'adjective';
      registerEn(opp.word, {
        word: opp.word,
        detectedLanguage: 'en',
        pos,
        posAr: getArabicPosLabel(pos),
        translationAr: opp.meaningAr,
        translationEn: `Opposite: ${opp.opposite}`,
        synonymsEn: [],
        synonymsAr: [],
        exampleEn: opp.ruleHintEn,
        source: 'local',
      });
      registerEn(opp.opposite, {
        word: opp.opposite,
        detectedLanguage: 'en',
        pos,
        posAr: getArabicPosLabel(pos),
        translationAr: opp.oppositeMeaningAr,
        translationEn: `Opposite of ${opp.word}`,
        synonymsEn: [],
        synonymsAr: [],
        exampleEn: opp.ruleHintEn,
        source: 'local',
      });
    }
  }

  localEnMap = en;
  localArMap = ar;
  return { en, ar };
}

/**
 * Light English suffix matching so held inflected forms (e.g. "bribes",
 * "corrupted", "regulating") hit the exact local curriculum entry instantly.
 */
function lookupLocalEnglish(cleaned: string): WordTranslation | null {
  const { en } = buildLocalIndex();
  const lower = cleaned.toLowerCase();
  if (en.has(lower)) return en.get(lower)!;

  const candidates: string[] = [];
  if (lower.endsWith('ies') && lower.length > 4) candidates.push(lower.slice(0, -3) + 'y');
  if (lower.endsWith('ing') && lower.length > 5) {
    candidates.push(lower.slice(0, -3));
    candidates.push(lower.slice(0, -3) + 'e');
  }
  if (lower.endsWith('ed') && lower.length > 4) {
    candidates.push(lower.slice(0, -2));
    candidates.push(lower.slice(0, -1));
  }
  if (lower.endsWith('es') && lower.length > 4) candidates.push(lower.slice(0, -2));
  if (lower.endsWith('s') && !lower.endsWith('ss') && lower.length > 3) {
    candidates.push(lower.slice(0, -1));
  }

  for (const cand of candidates) {
    if (en.has(cand)) return en.get(cand)!;
  }
  return null;
}

export function lookupLocalTranslation(rawText: string): WordTranslation | null {
  const cleaned = rawText.trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  if (!cleaned) return null;

  if (isArabic(cleaned)) {
    const { ar } = buildLocalIndex();
    const norm = normalizeArabicText(cleaned);
    if (ar.has(norm)) return ar.get(norm)!;
    if (norm.startsWith('ال') && norm.length >= 4 && ar.has(norm.slice(2))) {
      return ar.get(norm.slice(2))!;
    }
    return null;
  }

  return lookupLocalEnglish(cleaned);
}

export function getCacheKey(text: string): string {
  const trimmed = text.trim();
  return isArabic(trimmed)
    ? `ar:${normalizeArabicText(trimmed)}`
    : `en:${trimmed.toLowerCase()}`;
}

export function getCachedTranslation(text: string): WordTranslation | null {
  const key = getCacheKey(text);
  return apiCache.get(key) ?? lookupLocalTranslation(text);
}

export async function translateWord(
  rawText: string,
  context?: string,
  options?: { forceAI?: boolean }
): Promise<WordTranslation> {
  const cleaned = rawText.trim().slice(0, 120);
  if (!cleaned) {
    throw new Error('Please enter or hold a word to translate.');
  }

  const key = getCacheKey(cleaned);
  if (!options?.forceAI) {
    const local = lookupLocalTranslation(cleaned);
    if (local) {
      saveTranslationHistory(local);
      return local;
    }
    const cached = apiCache.get(key);
    if (cached) {
      saveTranslationHistory(cached);
      return cached;
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 18000);
  let response: Response;
  try {
    response = await fetch('/api/translate-word', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: cleaned,
        context: context ? context.trim().slice(0, 240) : undefined,
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Translation took too long. Please try again.');
    }
    throw new Error('Could not reach the translation server. Check your connection.');
  } finally {
    clearTimeout(timeoutId);
  }

  let data: Record<string, unknown> | null = null;
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const fallback =
      response.status === 404
        ? 'The translator endpoint (/api/translate-word) is not available on this deployment.'
        : 'Could not translate this word right now. Please try again.';
    const message = (data && typeof data.error === 'string' && data.error) || fallback;
    throw new Error(message);
  }

  if (!data) {
    throw new Error('Empty response from translator.');
  }

  const posRaw = data.pos;
  const pos: WordTranslation['pos'] =
    posRaw === 'noun' ||
    posRaw === 'verb' ||
    posRaw === 'adjective' ||
    posRaw === 'adverb' ||
    posRaw === 'phrase'
      ? posRaw
      : 'other';

  const langRaw = data.detectedLanguage;
  const detectedLanguage: WordTranslation['detectedLanguage'] =
    langRaw === 'en' || langRaw === 'ar' ? langRaw : 'other';

  const result: WordTranslation = {
    word: typeof data.word === 'string' && data.word.trim() ? data.word.trim() : cleaned,
    detectedLanguage,
    pos,
    posAr: typeof data.posAr === 'string' ? data.posAr.trim() : '',
    translationAr: typeof data.translationAr === 'string' ? data.translationAr.trim() : '',
    translationEn: typeof data.translationEn === 'string' ? data.translationEn.trim() : '',
    synonymsEn: Array.isArray(data.synonymsEn)
      ? data.synonymsEn.filter((x): x is string => typeof x === 'string').slice(0, 4)
      : [],
    synonymsAr: Array.isArray(data.synonymsAr)
      ? data.synonymsAr.filter((x): x is string => typeof x === 'string').slice(0, 4)
      : [],
    exampleEn: typeof data.exampleEn === 'string' ? data.exampleEn.trim() : '',
    source: 'ai',
  };

  apiCache.set(key, result);
  saveTranslationHistory(result);
  return result;
}

let speakTimer: number | null = null;

export function speakWordText(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    if (speakTimer !== null) {
      window.clearTimeout(speakTimer);
      speakTimer = null;
    }
    const targetLang = isArabic(text) ? 'ar-SA' : 'en-GB';
    const speakNow = () => {
      try {
        if (synth.paused) synth.resume();
        const utterance = new SpeechSynthesisUtterance(
          isArabic(text) ? stripArabicDiacritics(text) : text
        );
        utterance.lang = targetLang;
        utterance.rate = 0.92;
        const voices = synth.getVoices();
        const langPrefix = targetLang.slice(0, 2);
        const matched =
          voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ??
          voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
        if (matched) utterance.voice = matched;
        synth.speak(utterance);
      } catch {
        // ignore speech errors
      }
    };
    if (synth.speaking || synth.pending) {
      synth.cancel();
      speakTimer = window.setTimeout(speakNow, 60);
    } else {
      speakNow();
    }
  } catch {
    // ignore speech errors
  }
}

export function loadTranslationHistory(): WordTranslation[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_HISTORY) as WordTranslation[];
  } catch {
    return [];
  }
}

export function saveTranslationHistory(entry: WordTranslation): void {
  try {
    const current = loadTranslationHistory();
    const key = getCacheKey(entry.word);
    const next = [
      entry,
      ...current.filter((item) => getCacheKey(item.word) !== key),
    ].slice(0, MAX_HISTORY);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}
