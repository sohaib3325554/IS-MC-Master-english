export type ReadingTier = 'succeed' | 'work_more' | 'try_again';

export interface WordComparison {
  target: string;
  spoken: string | null;
  status: 'matched' | 'close' | 'missed';
  similarity: number;
}

export interface ReadingEvaluation {
  accuracy: number;
  tier: ReadingTier;
  tierLabel: string;
  tierMessageEn: string;
  tierMessageAr: string;
  words: WordComparison[];
  allowNextRecommended: boolean;
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const matrix: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array(b.length + 1).fill(0)
  );
  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

function wordSimilarity(target: string, spoken: string): number {
  if (!target || !spoken) return 0;
  if (target === spoken) return 1;
  const maxLen = Math.max(target.length, spoken.length);
  const dist = levenshtein(target, spoken);
  return Math.max(0, 1 - dist / maxLen);
}

export function evaluateReading(targetText: string, spokenText: string): ReadingEvaluation {
  const normTarget = normalizeText(targetText);
  const normSpoken = normalizeText(spokenText);

  const targetWords = normTarget.split(' ').filter(Boolean);
  const spokenWords = normSpoken.split(' ').filter(Boolean);

  if (spokenWords.length === 0) {
    return {
      accuracy: 0,
      tier: 'try_again',
      tierLabel: 'Do It Again',
      tierMessageEn: 'We did not catch any speech. Read the text aloud clearly near your microphone using the hints below.',
      tierMessageAr: 'لم يتم التقاط صوت واضح. اقرأ بصوت واضح قرب الميكروفون واستعن بالتلميحات أدناه.',
      words: targetWords.map((w) => ({
        target: w,
        spoken: null,
        status: 'missed',
        similarity: 0,
      })),
      allowNextRecommended: false,
    };
  }

  // Align each target word with the closest available spoken word (preferring nearby index)
  const usedSpoken = new Set<number>();
  const comparisons: WordComparison[] = [];

  for (let i = 0; i < targetWords.length; i++) {
    const tWord = targetWords[i];
    let bestIdx = -1;
    let bestSim = 0;

    for (let j = 0; j < spokenWords.length; j++) {
      if (usedSpoken.has(j)) continue;
      const sim = wordSimilarity(tWord, spokenWords[j]);
      // Slight tie-breaker favoring words closer in order
      const positionBonus = Math.abs(i - j) <= 2 ? 0.03 : 0;
      if (sim + positionBonus > bestSim) {
        bestSim = sim + positionBonus;
        bestIdx = j;
      }
    }

    const rawSim = bestIdx >= 0 ? wordSimilarity(tWord, spokenWords[bestIdx]) : 0;
    if (bestIdx >= 0 && rawSim >= 0.45) {
      usedSpoken.add(bestIdx);
      comparisons.push({
        target: tWord,
        spoken: spokenWords[bestIdx],
        status: rawSim >= 0.85 ? 'matched' : 'close',
        similarity: rawSim,
      });
    } else {
      comparisons.push({
        target: tWord,
        spoken: null,
        status: 'missed',
        similarity: 0,
      });
    }
  }

  const totalScore = comparisons.reduce((sum, item) => sum + item.similarity, 0);
  const rawPct = Math.round((totalScore / Math.max(targetWords.length, 1)) * 100);

  // Small extra penalty if student read far more extra unrelated words
  const extraCount = Math.max(0, spokenWords.length - targetWords.length - 1);
  const accuracy = Math.max(0, Math.min(100, rawPct - extraCount * 5));

  if (accuracy > 75) {
    return {
      accuracy,
      tier: 'succeed',
      tierLabel: 'Succeed',
      tierMessageEn: 'Succeed! Your pronunciation is accurate and clear. You are ready for the next item.',
      tierMessageAr: 'نجاح! نطقك دقيق وواضح. يمكنك الانتقال إلى الكلمة أو الجملة التالية.',
      words: comparisons,
      allowNextRecommended: true,
    };
  }

  if (accuracy >= 40) {
    return {
      accuracy,
      tier: 'work_more',
      tierLabel: 'Good — Work More',
      tierMessageEn: 'Good effort, but you have to work more. Focus on the amber/red words, listen to the model once, and try again.',
      tierMessageAr: 'محاولة جيدة، لكن عليك التدرب أكثر. ركّز على الكلمات غير المطابقة واستمع للنطق الصحيح.',
      words: comparisons,
      allowNextRecommended: true,
    };
  }

  return {
    accuracy,
    tier: 'try_again',
    tierLabel: 'Do It Again',
    tierMessageEn: 'Below 40% — please do it again. Follow the phonetic hints and slow audio guide before retrying.',
    tierMessageAr: 'أقل من 40% — أعد المحاولة من فضلك. اتبع تلميحات النطق واستمع للنسخة البطيئة.',
    words: comparisons,
    allowNextRecommended: false,
  };
}
