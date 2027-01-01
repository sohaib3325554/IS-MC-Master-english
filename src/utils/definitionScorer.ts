import { VocabEntry } from '../types';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'to', 'of', 'in', 'on', 'at', 'for', 'with', 'by', 'as', 'or', 'and',
  'that', 'which', 'who', 'whom', 'from', 'into', 'about', 'when', 'where',
  'it', 'its', 'this', 'these', 'those', 'their', 'his', 'her', 'one', 'someone',
  'something', 'person', 'people', 'thing', 'things', 'act', 'way', 'kind', 'type',
  'very', 'more', 'most', 'such', 'other', 'than', 'also', 'can', 'may', 'will',
  'would', 'not', 'no', 'has', 'have', 'had', 'do', 'does', 'did',
]);

function stem(word: string): string {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (clean.length <= 3) return clean;
  if (clean.endsWith('ies')) return clean.slice(0, -3) + 'y';
  if (clean.endsWith('ing') && clean.length > 5) return clean.slice(0, -3);
  if (clean.endsWith('tion') && clean.length > 6) return clean.slice(0, -4);
  if (clean.endsWith('ment') && clean.length > 6) return clean.slice(0, -4);
  if (clean.endsWith('ness') && clean.length > 6) return clean.slice(0, -4);
  if (clean.endsWith('ed') && clean.length > 4) return clean.slice(0, -2);
  if (clean.endsWith('es') && clean.length > 4) return clean.slice(0, -2);
  if (clean.endsWith('s') && !clean.endsWith('ss') && clean.length > 3) return clean.slice(0, -1);
  return clean;
}

function extractKeywords(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return Array.from(new Set(words));
}

export interface DefinitionEvaluation {
  accuracy: number;
  gradeLabel: 'Excellent' | 'Strong' | 'Partial' | 'Needs Review';
  matchedKeywords: string[];
  missedKeywords: string[];
  feedbackEn: string;
  feedbackAr: string;
}

export function evaluateUserDefinition(
  userInput: string,
  entry: VocabEntry
): DefinitionEvaluation {
  const trimmed = userInput.trim();
  const defKeywords = extractKeywords(entry.definitionEn);

  if (trimmed.length < 4) {
    return {
      accuracy: 0,
      gradeLabel: 'Needs Review',
      matchedKeywords: [],
      missedKeywords: defKeywords.slice(0, 6),
      feedbackEn: 'Write a short English sentence explaining what the word means.',
      feedbackAr: 'اكتب جملة قصيرة بالإنجليزية تشرح معنى الكلمة.',
    };
  }

  const userTokens = extractKeywords(trimmed);
  const userStems = new Set(userTokens.map(stem));

  // Build synonym & explanation bonus stems
  const bonusStems = new Set([
    ...entry.synonyms.flatMap((s) => extractKeywords(s).map(stem)),
    ...extractKeywords(entry.explanationEn).map(stem),
  ]);

  const matchedKeywords: string[] = [];
  const missedKeywords: string[] = [];

  for (const kw of defKeywords) {
    const kwStem = stem(kw);
    if (
      userStems.has(kwStem) ||
      Array.from(userStems).some(
        (u) => u.length >= 4 && kwStem.length >= 4 && (u.startsWith(kwStem) || kwStem.startsWith(u))
      )
    ) {
      matchedKeywords.push(kw);
    } else {
      missedKeywords.push(kw);
    }
  }

  // Also credit synonyms / core explanation matches
  let bonusHits = 0;
  for (const token of userTokens) {
    const st = stem(token);
    if (bonusStems.has(st) && !matchedKeywords.some((k) => stem(k) === st)) {
      bonusHits += 1;
      matchedKeywords.push(token);
    }
  }

  // Exact match boost if user typed the exact synonym directly
  const exactSynonymMatch = entry.synonyms.some(
    (s) => trimmed.toLowerCase().includes(s.toLowerCase()) && s.length >= 4
  );

  // Core coverage ratio
  const denominator = Math.max(Math.min(defKeywords.length, 6), 2);
  const directScore = matchedKeywords.length / denominator;
  const rawPct = Math.round(
    Math.min(
      1,
      directScore * 0.85 +
        Math.min(bonusHits * 0.12, 0.25) +
        (exactSynonymMatch ? 0.2 : 0) +
        (userTokens.length >= 4 ? 0.08 : 0)
    ) * 100
  );

  // Penalty if user merely repeated the target word without defining it
  const targetStem = stem(entry.word);
  const onlyRepeatedWord =
    userTokens.length <= 2 && userTokens.every((t) => stem(t) === targetStem);
  const accuracy = onlyRepeatedWord ? 10 : Math.min(100, Math.max(0, rawPct));

  let gradeLabel: DefinitionEvaluation['gradeLabel'] = 'Needs Review';
  let feedbackEn = 'Compare your answer with the model definition below and note the key words.';
  let feedbackAr = 'قارن إجابتك بالتعريف النموذجي أدناه وركز على الكلمات المفتاحية.';

  if (accuracy >= 80) {
    gradeLabel = 'Excellent';
    feedbackEn = 'Clear, accurate B2 definition capturing the core meaning.';
    feedbackAr = 'تعريف ممتاز ودقيق يغطي المعنى الأساسي للكلمة.';
  } else if (accuracy >= 55) {
    gradeLabel = 'Strong';
    feedbackEn = 'Good understanding! Adding one or two missing details will make it exam-perfect.';
    feedbackAr = 'فهم جيد! إضافة تفصيل أو اثنين سيجعل التعريف مثالياً للبكالوريا.';
  } else if (accuracy >= 30) {
    gradeLabel = 'Partial';
    feedbackEn = 'Partially right—you caught part of the idea. Review the missed key concepts.';
    feedbackAr = 'إجابة جزئية — أصبت جزءاً من الفكرة، راجع الكلمات المفتاحية المفقودة.';
  }

  return {
    accuracy,
    gradeLabel,
    matchedKeywords: Array.from(new Set(matchedKeywords)).slice(0, 6),
    missedKeywords: missedKeywords.slice(0, 5),
    feedbackEn,
    feedbackAr,
  };
}
