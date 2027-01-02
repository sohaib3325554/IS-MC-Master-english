import { BacUnit, QuizCategory, QuizQuestion, WordFormEntry } from '../types';
import { getArabicPosLabel } from './arabicPos';

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickDistractors(
  correct: string,
  pool: string[],
  count = 3,
  extraBlocked: string[] = []
): string[] {
  const blocked = new Set(
    [correct, ...extraBlocked].map((s) => s.trim().toLowerCase()).filter(Boolean)
  );
  const unique = Array.from(
    new Set(
      pool.filter(
        (item) =>
          !blocked.has(item.trim().toLowerCase()) &&
          item.trim() !== '' &&
          item.trim() !== '—'
      )
    )
  );
  return shuffle(unique).slice(0, count);
}

function makeOptions(
  correct: string,
  distractors: string[]
): { options: string[]; correctIndex: number } {
  const combined = shuffle([correct, ...distractors]);
  return {
    options: combined,
    correctIndex: combined.indexOf(correct),
  };
}

function buildDefinitionQuestions(unit: BacUnit): QuizQuestion[] {
  const allWords = unit.vocab.map((v) => v.word);
  const allDefs = unit.vocab.map((v) => v.definitionEn);
  const forward = shuffle(unit.vocab).map((entry) => {
    const posAr = getArabicPosLabel(entry.pos);
    const distractors = pickDistractors(entry.word, allWords, 3, entry.synonyms);
    const { options, correctIndex } = makeOptions(entry.word, distractors);
    return {
      id: `def-${entry.id}-${Math.random().toString(36).slice(2, 6)}`,
      category: 'definitions' as const,
      categoryLabel: 'Definition → Term',
      targetPos: entry.pos,
      promptEn: 'Which B2 term best matches this definition?',
      promptHighlight: entry.definitionEn,
      promptAr: `(${posAr}) ${entry.explanationAr}`,
      options,
      correctIndex,
      acceptedAnswers: [entry.word, ...entry.synonyms],
      explanationEn: entry.explanationEn,
      explanationAr: `${entry.word} (${posAr}) — ${entry.meaningAr}: ${entry.explanationAr}`,
    };
  });

  const reverse = shuffle(unit.vocab).map((entry) => {
    const posAr = getArabicPosLabel(entry.pos);
    const distractors = pickDistractors(entry.definitionEn, allDefs, 3);
    const { options, correctIndex } = makeOptions(entry.definitionEn, distractors);
    return {
      id: `rdef-${entry.id}-${Math.random().toString(36).slice(2, 6)}`,
      category: 'definitions' as const,
      categoryLabel: 'Term → Definition',
      targetPos: entry.pos,
      promptEn: 'Which explanation accurately defines this term?',
      promptHighlight: `${entry.word} (${entry.pos})`,
      promptAr: `المَعْنَى (${posAr}): ${entry.meaningAr}`,
      options,
      correctIndex,
      explanationEn: entry.explanationEn,
      explanationAr: `${entry.word} (${posAr}) — ${entry.meaningAr}: ${entry.explanationAr}`,
    };
  });

  return [...forward, ...reverse];
}

function buildVerbQuestions(unit: BacUnit): QuizQuestion[] {
  const allPasts = unit.verbs.map((v) => v.past);
  const allParts = unit.verbs.map((v) => v.participle);

  const pastQs = shuffle(unit.verbs).map((verb) => {
    const distractors = pickDistractors(verb.past, allPasts, 3);
    const { options, correctIndex } = makeOptions(verb.past, distractors);
    return {
      id: `verb-p-${verb.id}-${Math.random().toString(36).slice(2, 6)}`,
      category: 'verbs' as const,
      categoryLabel: 'Past Simple (V2)',
      targetPos: 'verb' as const,
      promptEn: `Choose the correct Past Simple form of "${verb.base}":`,
      promptHighlight: `to ${verb.base} → Past Simple`,
      promptAr: `المَعْنَى (فِعْلٌ): ${verb.meaningAr}`,
      options,
      correctIndex,
      explanationEn: `${verb.base} / ${verb.past} / ${verb.participle}${
        verb.regular ? ' (regular verb)' : ' (irregular verb)'
      }. Example: ${verb.exampleEn}`,
      explanationAr: `التَّصْرِيفُ الصَّحِيحُ لِلْفِعْلِ "${verb.base}" (فِعْلٌ — ${verb.meaningAr}) فِي المَاضِي البَسِيطِ هُوَ: ${verb.past}`,
    };
  });

  const ppQs = shuffle(unit.verbs)
    .filter((v) => !v.regular || v.base.length > 4)
    .slice(0, 20)
    .map((verb) => {
      const distractors = pickDistractors(verb.participle, allParts, 3);
      const { options, correctIndex } = makeOptions(verb.participle, distractors);
      return {
        id: `verb-pp-${verb.id}-${Math.random().toString(36).slice(2, 6)}`,
        category: 'verbs' as const,
        categoryLabel: 'Past Participle (V3)',
        targetPos: 'verb' as const,
        promptEn: `Choose the Past Participle (V3) of "${verb.base}":`,
        promptHighlight: `have / had + ${verb.base} (V3)`,
        promptAr: `المَعْنَى (فِعْلٌ): ${verb.meaningAr}`,
        options,
        correctIndex,
        explanationEn: `Principal parts: ${verb.base} — ${verb.past} — ${verb.participle}.`,
        explanationAr: `اِسْمُ المَفْعُولِ (V3) لِلْفِعْلِ "${verb.base}" (فِعْلٌ — ${verb.meaningAr}) هُوَ: ${verb.participle}`,
      };
    });

  return [...pastQs, ...ppQs];
}

const STRIPPABLE_SUFFIXES = [
  'ization',
  'isation',
  'ation',
  'ition',
  'ement',
  'iness',
  'ibility',
  'ability',
  'ment',
  'ness',
  'tion',
  'sion',
  'ance',
  'ence',
  'ancy',
  'ency',
  'able',
  'ible',
  'ious',
  'eous',
  'ical',
  'ify',
  'ize',
  'ise',
  'ate',
  'ity',
  'ism',
  'ist',
  'ery',
  'ary',
  'ory',
  'ive',
  'ous',
  'ful',
  'less',
  'ing',
  'ed',
  'er',
  'or',
  'al',
  'ic',
  'ly',
  'en',
  'y',
  'e',
];

const SUFFIX_POOL_BY_POS: Record<'noun' | 'verb' | 'adjective', string[]> = {
  noun: ['ment', 'ness', 'tion', 'ity', 'ance', 'ence', 'ism', 'ery', 'age', 'ure', 'al', 'ship'],
  verb: ['ize', 'ify', 'ate', 'en', 'ish', 'ed', 'ing', 'ment', 'tion'],
  adjective: ['ive', 'ous', 'ful', 'able', 'ible', 'al', 'ic', 'less', 'y', 'ary', 'ly'],
};

function extractWordRoot(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/[^a-z\s-]/g, '');
  if (!cleaned) return '';
  // If multi-word phrase, derive root from the primary final word
  const parts = cleaned.split(/\s+/);
  const target = parts[parts.length - 1];
  for (const suffix of STRIPPABLE_SUFFIXES) {
    if (target.endsWith(suffix) && target.length - suffix.length >= 3) {
      return target.slice(0, -suffix.length);
    }
  }
  return target;
}

function attachMorphSuffix(root: string, suffix: string): string {
  if (!root) return '';
  const startsWithVowel = /^[aeiou]/.test(suffix);
  let stem = root;

  if (startsWithVowel && stem.endsWith('e')) {
    stem = stem.slice(0, -1);
  }
  if (/[^aeiou]y$/.test(stem) && /^(ness|ment|ful|less|ly|ity|age|ship|ary|able|ous)$/.test(suffix)) {
    stem = `${stem.slice(0, -1)}i`;
  }
  if (stem.endsWith('t') && suffix === 'tion') {
    stem = stem.slice(0, -1);
  }
  if (stem.endsWith('s') && suffix === 'sion') {
    stem = stem.slice(0, -1);
  }
  if (stem.endsWith('i') && /^[iy]/.test(suffix)) {
    stem = stem.slice(0, -1);
  }
  if (stem.endsWith('a') && /^a/.test(suffix)) {
    stem = stem.slice(0, -1);
  }
  if (stem.endsWith('e') && /^e/.test(suffix)) {
    stem = stem.slice(0, -1);
  }
  if (stem.endsWith('ic') && suffix === 'ic') {
    return `${stem}al`;
  }
  return `${stem}${suffix}`;
}

export function buildSimilarWordFormDistractors(
  correct: string,
  slotLabel: 'noun' | 'verb' | 'adjective',
  family: { verb: string; noun: string; adjective: string; adverb?: string; concept: string },
  forbiddenForms: string[] = []
): string[] {
  const blocked = new Set(
    [
      correct,
      ...forbiddenForms,
      ...family.verb.split('/'),
      ...family.noun.split('/'),
      ...family.adjective.split('/'),
      ...(family.adverb ? family.adverb.split('/') : []),
    ]
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s && s !== '—')
  );

  // Only allow the active target's own alternate spellings to be blocked (never include them as distractors)
  const targetSlotRaw =
    slotLabel === 'noun'
      ? family.noun
      : slotLabel === 'verb'
      ? family.verb
      : family.adjective;
  const targetAlternates = new Set(
    targetSlotRaw
      .split('/')
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s && s !== '—')
  );

  const prefix = correct.includes(' ')
    ? `${correct.split(/\s+/).slice(0, -1).join(' ')} `
    : '';
  const root = extractWordRoot(correct) || extractWordRoot(family.concept);

  const forbiddenLower = new Set(
    forbiddenForms.map((s) => s.trim().toLowerCase()).filter(Boolean)
  );

  // 1. Real sibling forms from the SAME word family (different part of speech)
  const sameFamilySiblings = shuffle(
    Array.from(
      new Set(
        [
          ...family.verb.split('/'),
          ...family.noun.split('/'),
          ...family.adjective.split('/'),
          ...(family.adverb ? family.adverb.split('/') : []),
        ]
          .map((s) => s.trim())
          .filter(
            (s) =>
              s &&
              s !== '—' &&
              !targetAlternates.has(s.toLowerCase()) &&
              !forbiddenLower.has(s.toLowerCase()) &&
              s.toLowerCase() !== correct.toLowerCase()
          )
      )
    )
  );

  // 2. Plausible look-alike pseudo-forms built from the exact same root
  // (intentionally includes convincing non-standard English suffix combinations)
  const suffixCandidates = shuffle([
    ...SUFFIX_POOL_BY_POS[slotLabel],
    'ment',
    'ness',
    'ity',
    'ive',
    'ous',
    'ful',
    'ize',
    'ify',
    'ate',
    'ly',
    'al',
    'able',
  ]);

  const pseudoCandidates: string[] = [];
  const seen = new Set<string>([correct.toLowerCase(), ...Array.from(targetAlternates)]);

  // Also test raw root itself if it differs from the correct form
  if (root && root.length >= 3 && !seen.has(root) && !blocked.has(root)) {
    pseudoCandidates.push(`${prefix}${root}`);
    seen.add(root);
  }

  for (const suffix of suffixCandidates) {
    const built = `${prefix}${attachMorphSuffix(root, suffix)}`.trim();
    const low = built.toLowerCase();
    if (
      built.length < 4 ||
      seen.has(low) ||
      blocked.has(low) ||
      low === correct.toLowerCase()
    ) {
      continue;
    }
    pseudoCandidates.push(built);
    seen.add(low);
    if (pseudoCandidates.length >= 8) break;
  }

  // Mix: up to 1 real sibling from the same family + 2 look-alike pseudo-forms
  // (or fill all 3 from pseudoCandidates if siblings are absent/identical)
  const chosen: string[] = [];
  const chosenLower = new Set<string>([correct.toLowerCase(), ...Array.from(targetAlternates)]);

  for (const sib of sameFamilySiblings.slice(0, 1)) {
    const low = sib.toLowerCase();
    if (!chosenLower.has(low)) {
      chosen.push(sib);
      chosenLower.add(low);
    }
  }

  for (const fake of pseudoCandidates) {
    if (chosen.length >= 3) break;
    const low = fake.toLowerCase();
    if (!chosenLower.has(low)) {
      chosen.push(fake);
      chosenLower.add(low);
    }
  }

  // Absolute fallback if a very short word still needs more distractors
  const extraSuffixes = ['tion', 'ment', 'ity', 'ize', 'ive', 'ous', 'able', 'ly'];
  let idx = 0;
  while (chosen.length < 3 && idx < extraSuffixes.length) {
    const fallback = `${prefix}${root}${extraSuffixes[idx++]}`;
    const low = fallback.toLowerCase();
    if (!chosenLower.has(low)) {
      chosen.push(fallback);
      chosenLower.add(low);
    }
  }

  return shuffle(chosen).slice(0, 3);
}

export type WordFormTargetPos = 'noun' | 'verb' | 'adjective';
export type WordFormSourcePos = WordFormTargetPos | 'adverb';

export interface WordFormQuestionPair {
  sourcePos: WordFormSourcePos;
  sourceWord: string;
  targetPos: WordFormTargetPos;
  targetValue: string;
  targetAlternates: string[];
}

function splitWordForms(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split('/')
    .map((s) => s.trim())
    .filter((s) => s && s !== '—');
}

export function buildWordFormQuestionPairs(
  wf: WordFormEntry,
  randomizeSource = true
): WordFormQuestionPair[] {
  const byPos: Record<WordFormSourcePos, string[]> = {
    noun: splitWordForms(wf.noun),
    verb: splitWordForms(wf.verb),
    adjective: splitWordForms(wf.adjective),
    adverb: splitWordForms(wf.adverb),
  };

  const pairs: WordFormQuestionPair[] = [];
  const targetOrder: WordFormTargetPos[] = ['noun', 'verb', 'adjective'];

  for (const targetPos of targetOrder) {
    const targetForms = byPos[targetPos];
    if (targetForms.length === 0) continue;
    const targetValue = targetForms[0];
    const blockedLower = new Set(targetForms.map((s) => s.toLowerCase()));

    // Always pick a prompt word from a DIFFERENT part of speech whose spelling differs from the answer
    const candidates: { pos: WordFormSourcePos; word: string }[] = [];
    for (const candidatePos of ['verb', 'noun', 'adjective', 'adverb'] as WordFormSourcePos[]) {
      if (candidatePos === targetPos) continue;
      for (const word of byPos[candidatePos]) {
        if (!blockedLower.has(word.toLowerCase())) {
          candidates.push({ pos: candidatePos, word });
        }
      }
    }

    const coreCandidates = candidates.filter((c) => c.pos !== 'adverb');
    const pool = coreCandidates.length > 0 ? coreCandidates : candidates;
    if (pool.length === 0) continue;

    const picked = randomizeSource
      ? pool[Math.floor(Math.random() * pool.length)]
      : pool[0];

    pairs.push({
      sourcePos: picked.pos,
      sourceWord: picked.word,
      targetPos,
      targetValue,
      targetAlternates: targetForms,
    });
  }

  return pairs;
}

function buildWordFormQuestions(unit: BacUnit): QuizQuestion[] {
  const questions: QuizQuestion[] = [];

  for (const wf of shuffle(unit.wordForms)) {
    const pairs = buildWordFormQuestionPairs(wf, true);

    for (const pair of pairs) {
      const distractors = buildSimilarWordFormDistractors(
        pair.targetValue,
        pair.targetPos,
        wf,
        [pair.sourceWord]
      );
      if (distractors.length < 3) continue;
      const { options, correctIndex } = makeOptions(pair.targetValue, distractors);
      const targetPosAr = getArabicPosLabel(pair.targetPos);
      const sourcePosAr = getArabicPosLabel(pair.sourcePos);

      questions.push({
        id: `wf-${wf.id}-${pair.targetPos}-${Math.random().toString(36).slice(2, 6)}`,
        category: 'wordforms',
        categoryLabel: 'Word Formation',
        targetPos: pair.targetPos,
        promptEn: `Choose the correct ${pair.targetPos.toUpperCase()} form derived from the ${pair.sourcePos} "${pair.sourceWord}":`,
        promptHighlight: `${pair.sourceWord} (${pair.sourcePos}) → (${pair.targetPos})`,
        promptAr: `اِخْتَرِ الصِّيغَةَ الصَّحِيحَةَ (${targetPosAr}) المُشْتَقَّةَ مِنْ ${sourcePosAr} "${pair.sourceWord}" (${wf.meaningAr})`,
        options,
        correctIndex,
        acceptedAnswers: pair.targetAlternates,
        explanationEn: `"${pair.sourceWord}" (${pair.sourcePos}) → "${pair.targetValue}" (${pair.targetPos}). Full word family: Verb "${wf.verb}" · Noun "${wf.noun}" · Adjective "${wf.adjective}"${
          wf.adverb ? ` · Adverb "${wf.adverb}"` : ''
        }.`,
        explanationAr: `"${pair.sourceWord}" (${sourcePosAr}) ← "${pair.targetValue}" (${targetPosAr}). عَائِلَةُ الكَلِمَةِ (${wf.meaningAr}): فِعْلٌ (${wf.verb})، اِسْمٌ (${wf.noun})، صِفَةٌ (${wf.adjective})${
          wf.adverb ? `، ظَرْفٌ (${wf.adverb})` : ''
        }.`,
      });
    }
  }
  return questions;
}

function buildSynAntQuestions(unit: BacUnit): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  const allWords = unit.synAnts.flatMap((s) => [s.word, ...s.synonyms, ...s.opposites]);

  for (const item of shuffle(unit.synAnts)) {
    const posAr = getArabicPosLabel(item.pos);
    if (item.synonyms.length > 0) {
      const correct = item.synonyms[0];
      const distractors = pickDistractors(correct, allWords, 3, [item.word, ...item.synonyms]);
      const { options, correctIndex } = makeOptions(correct, distractors);
      questions.push({
        id: `syn-${item.id}-${Math.random().toString(36).slice(2, 6)}`,
        category: 'synant',
        categoryLabel: 'Synonym',
        targetPos: item.pos,
        promptEn: `Which word is closest in meaning (SYNONYM) to "${item.word}"?`,
        promptHighlight: `${item.word} (=)`,
        promptAr: `مُرَادِفُ كَلِمَةِ "${item.word}" (${posAr} — ${item.meaningAr})`,
        options,
        correctIndex,
        acceptedAnswers: [...item.synonyms],
        explanationEn: `Synonyms of "${item.word}": ${item.synonyms.join(', ')}.`,
        explanationAr: `"${item.word}" (${posAr} — ${item.meaningAr}) — المُرَادِفَاتُ: ${item.synonyms.join('، ')}.`,
      });
    }
    if (item.opposites.length > 0) {
      const correct = item.opposites[0];
      const distractors = pickDistractors(correct, allWords, 3, [...item.opposites]);
      const { options, correctIndex } = makeOptions(correct, distractors);
      questions.push({
        id: `ant-${item.id}-${Math.random().toString(36).slice(2, 6)}`,
        category: 'synant',
        categoryLabel: 'Opposite',
        targetPos: item.pos,
        promptEn: `Which word is the OPPOSITE (antonym) of "${item.word}"?`,
        promptHighlight: `${item.word} (≠)`,
        promptAr: `مُضَادُّ كَلِمَةِ "${item.word}" (${posAr} — ${item.meaningAr})`,
        options,
        correctIndex,
        acceptedAnswers: [...item.opposites],
        explanationEn: `Opposites of "${item.word}": ${item.opposites.join(', ')}.`,
        explanationAr: `"${item.word}" (${posAr} — ${item.meaningAr}) — المُضَادَّاتُ: ${item.opposites.join('، ')}.`,
      });
    }
  }
  return questions;
}

function buildTranslationQuestions(unit: BacUnit): QuizQuestion[] {
  const allArabic = unit.vocab.map((v) => v.meaningAr);
  const allEnglish = unit.vocab.map((v) => v.word);

  const enToAr = shuffle(unit.vocab).map((entry) => {
    const posAr = getArabicPosLabel(entry.pos);
    const distractors = pickDistractors(entry.meaningAr, allArabic, 3);
    const { options, correctIndex } = makeOptions(entry.meaningAr, distractors);
    const acceptedAr = Array.from(
      new Set([entry.meaningAr, ...(entry.synonymsAr ?? [])])
    );
    return {
      id: `tr-ea-${entry.id}-${Math.random().toString(36).slice(2, 6)}`,
      category: 'translation' as const,
      categoryLabel: 'EN → AR Translation',
      targetPos: entry.pos,
      promptEn: 'Choose the most accurate Arabic translation:',
      promptHighlight: `${entry.word} (${entry.pos})`,
      promptAr: `(${posAr}) ${entry.definitionEn}`,
      options,
      correctIndex,
      acceptedAnswers: acceptedAr,
      explanationEn: `"${entry.word}" means: ${entry.definitionEn}`,
      explanationAr: `${entry.word} (${posAr}) = ${entry.meaningAr}${
        entry.synonymsAr && entry.synonymsAr.length > 0
          ? ` — مُرَادِفَاتٌ مَقْبُولَةٌ: ${entry.synonymsAr.join('، ')}`
          : ''
      } — ${entry.explanationAr}`,
    };
  });

  const arToEn = shuffle(unit.vocab).map((entry) => {
    const posAr = getArabicPosLabel(entry.pos);
    const distractors = pickDistractors(entry.word, allEnglish, 3, entry.synonyms);
    const { options, correctIndex } = makeOptions(entry.word, distractors);
    return {
      id: `tr-ae-${entry.id}-${Math.random().toString(36).slice(2, 6)}`,
      category: 'translation' as const,
      categoryLabel: 'AR → EN Translation',
      targetPos: entry.pos,
      promptEn: 'Choose the English B2 term matching this Arabic meaning:',
      promptHighlight: entry.meaningAr,
      promptAr: `(${posAr}) ${entry.explanationAr}`,
      options,
      correctIndex,
      acceptedAnswers: [entry.word, ...entry.synonyms],
      explanationEn: `${entry.word}: ${entry.definitionEn}`,
      explanationAr: `${entry.meaningAr} (${posAr}) = ${entry.word}`,
    };
  });

  return [...enToAr, ...arToEn];
}

function buildContextQuestions(unit: BacUnit): QuizQuestion[] {
  const allWords = unit.vocab.map((v) => v.word);
  const questions: QuizQuestion[] = [];
  for (const entry of shuffle(unit.vocab)) {
    const posAr = getArabicPosLabel(entry.pos);
    const escaped = entry.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(entry.exampleEn)) {
      const blanked = entry.exampleEn.replace(regex, '__________');
      const distractors = pickDistractors(entry.word, allWords, 3, entry.synonyms);
      const { options, correctIndex } = makeOptions(entry.word, distractors);
      questions.push({
        id: `ctx-${entry.id}-${Math.random().toString(36).slice(2, 6)}`,
        category: 'context',
        categoryLabel: 'Gap Fill',
        targetPos: entry.pos,
        promptEn: 'Complete the sentence with the most fitting B2 word:',
        promptHighlight: blanked,
        promptAr: `(${posAr}) ${entry.exampleAr}`,
        options,
        correctIndex,
        acceptedAnswers: [entry.word, ...entry.synonyms],
        explanationEn: `Complete sentence: "${entry.exampleEn}"`,
        explanationAr: `${entry.word} (${posAr} — ${entry.meaningAr}) — ${entry.exampleAr}`,
      });
    }
  }
  return questions;
}

export function getMaxQuizCount(unit: BacUnit, category: QuizCategory): number {
  const total = generatePool(unit, category).length;
  return total;
}

function generatePool(unit: BacUnit, category: QuizCategory): QuizQuestion[] {
  if (category === 'definitions') return buildDefinitionQuestions(unit);
  if (category === 'verbs') return buildVerbQuestions(unit);
  if (category === 'wordforms') return buildWordFormQuestions(unit);
  if (category === 'synant') return buildSynAntQuestions(unit);
  if (category === 'translation') return buildTranslationQuestions(unit);
  if (category === 'context') return buildContextQuestions(unit);

  return [
    ...buildDefinitionQuestions(unit),
    ...buildVerbQuestions(unit),
    ...buildWordFormQuestions(unit),
    ...buildSynAntQuestions(unit),
    ...buildTranslationQuestions(unit),
    ...buildContextQuestions(unit),
  ];
}

export function generateRandomizedQuiz(
  unit: BacUnit,
  category: QuizCategory,
  count: number
): QuizQuestion[] {
  const pool = shuffle(generatePool(unit, category));
  if (pool.length === 0) return [];
  if (pool.length >= count) {
    return pool.slice(0, count);
  }
  // Never truncate below requested count if student requests 100Q on a smaller unit
  return pool;
}
