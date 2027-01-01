export interface WrittenCheckResult {
  isCorrect: boolean;
  status: 'correct' | 'wrong';
  feedbackEn: string;
  feedbackAr: string;
  accuracy?: number;
  aiChecked?: boolean;
  matchedIdeas?: string[];
  missedIdeas?: string[];
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'to', 'of', 'in', 'on', 'at', 'for', 'with', 'by', 'as', 'or', 'and',
  'that', 'which', 'who', 'from', 'into', 'about', 'when', 'it', 'its',
  'this', 'these', 'those', 'their', 'one', 'someone', 'something',
]);

function normalizeText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    // Strip Arabic diacritics (tashkeel) and tatweel
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    // Normalize Arabic Alef, Ta Marbuta, and Alif Maqsura
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    // Strip surrounding/common punctuation
    .replace(/[.,!?;:"'()«»—–]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function keywordOverlapPct(userNorm: string, targetNorm: string): number {
  const targetTokens = targetNorm
    .split(' ')
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  const userTokens = userNorm
    .split(' ')
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  if (targetTokens.length === 0) return 0;
  let hits = 0;
  for (const t of targetTokens) {
    const matched = userTokens.some(
      (u) =>
        u === t ||
        (u.length >= 4 && t.length >= 4 && (u.startsWith(t.slice(0, 4)) || t.startsWith(u.slice(0, 4))))
    );
    if (matched) hits += 1;
  }
  return Math.round((hits / targetTokens.length) * 100);
}

export function isArabicText(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

export function buildWrittenHint(expected: string): string {
  const primary = expected.split('/')[0].trim();
  const words = primary.split(/\s+/).filter(Boolean);
  if (words.length >= 4) {
    const key = words.find((w) => w.length >= 4 && !STOP_WORDS.has(w.toLowerCase()));
    return key
      ? `Starts with "${words[0]}" · key word begins with "${key[0]}..." (${words.length} words)`
      : `About ${words.length} words — starts with "${words[0]}"`;
  }
  return words
    .map((w) => {
      const clean = w.replace(/[.,!?;:"'()]/g, '');
      if (clean.length <= 1) return clean;
      if (isArabicText(clean)) {
        return `${clean[0]}… (${clean.length} حروف)`;
      }
      return `${clean[0]} ${'_ '.repeat(Math.min(clean.length - 1, 12)).trim()} (${clean.length} letters)`;
    })
    .join('   ');
}

export function checkWrittenAnswer(
  userInput: string,
  expected: string,
  acceptedAlternatives: string[] = []
): WrittenCheckResult {
  const userNorm = normalizeText(userInput);
  if (!userNorm) {
    return {
      isCorrect: false,
      status: 'wrong',
      feedbackEn: 'Wrong — please type your answer first.',
      feedbackAr: 'خطأ — اكتب إجابتك أولاً.',
    };
  }

  const primaryCandidates = expected
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean);

  const primarySet = new Set(primaryCandidates.map((c) => normalizeText(c)).filter(Boolean));

  const synonymCandidates = acceptedAlternatives
    .flatMap((alt) => alt.split('/'))
    .map((part) => part.trim())
    .filter((part) => part && !primarySet.has(normalizeText(part)));

  const allCandidates = [...primaryCandidates, ...synonymCandidates];

  let bestAccuracy = 0;
  let exactHit = false;
  let matchedSynonym = false;
  const isLongAnswer = primaryCandidates.some((c) => normalizeText(c).split(' ').length >= 4);

  for (const cand of allCandidates) {
    const targetNorm = normalizeText(cand);
    if (!targetNorm) continue;
    const isPrimary = primarySet.has(targetNorm);

    if (userNorm === targetNorm) {
      exactHit = true;
      matchedSynonym = !isPrimary;
      bestAccuracy = 100;
      break;
    }

    // Handle multi-word Arabic or English definitions flexibly via keyword overlap
    if (isPrimary && isLongAnswer && targetNorm.split(' ').length >= 4) {
      const overlap = keywordOverlapPct(userNorm, targetNorm);
      if (overlap > bestAccuracy) bestAccuracy = overlap;
      continue;
    }

    // Handle Arabic phrase where user writes a matching key word from a multi-word gloss
    if (isArabicText(targetNorm) && targetNorm.split(' ').length <= 3) {
      const targetWords = targetNorm.split(' ');
      if (targetWords.includes(userNorm) && userNorm.length >= 3) {
        bestAccuracy = Math.max(bestAccuracy, 100);
        exactHit = true;
        matchedSynonym = !isPrimary;
        break;
      }
    }
  }

  if (exactHit || (isLongAnswer && bestAccuracy >= 55)) {
    return {
      isCorrect: true,
      status: 'correct',
      feedbackEn: matchedSynonym ? 'Right! (Accepted synonym)' : 'Right!',
      feedbackAr: matchedSynonym ? 'صحيح! (مرادف مقبول)' : 'صحيح!',
    };
  }

  return {
    isCorrect: false,
    status: 'wrong',
    feedbackEn: 'Wrong',
    feedbackAr: 'خطأ',
  };
}
