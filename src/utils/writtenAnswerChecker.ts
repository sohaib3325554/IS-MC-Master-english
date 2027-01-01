export interface WrittenCheckResult {
  isCorrect: boolean;
  status: 'correct' | 'close' | 'wrong';
  accuracy: number;
  feedbackEn: string;
  feedbackAr: string;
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

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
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

export function checkWrittenAnswer(userInput: string, expected: string): WrittenCheckResult {
  const userNorm = normalizeText(userInput);
  if (!userNorm) {
    return {
      isCorrect: false,
      status: 'wrong',
      accuracy: 0,
      feedbackEn: 'Type your answer before checking.',
      feedbackAr: 'اكتب إجابتك أولاً قبل التحقق.',
    };
  }

  const candidates = expected
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean);

  let bestAccuracy = 0;
  let exactHit = false;
  const isLongAnswer = candidates.some((c) => normalizeText(c).split(' ').length >= 4);

  for (const cand of candidates) {
    const targetNorm = normalizeText(cand);
    if (!targetNorm) continue;

    if (userNorm === targetNorm) {
      exactHit = true;
      bestAccuracy = 100;
      break;
    }

    // Handle multi-word Arabic or English definitions flexibly via keyword overlap
    if (isLongAnswer && targetNorm.split(' ').length >= 4) {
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
        break;
      }
    }

    const maxLen = Math.max(userNorm.length, targetNorm.length);
    const dist = levenshtein(userNorm, targetNorm);
    const sim = Math.max(0, Math.round(((maxLen - dist) / maxLen) * 100));
    if (sim > bestAccuracy) bestAccuracy = sim;
  }

  if (exactHit || (isLongAnswer && bestAccuracy >= 55)) {
    return {
      isCorrect: true,
      status: 'correct',
      accuracy: exactHit ? 100 : bestAccuracy,
      feedbackEn: exactHit
        ? 'Exact match! Great spelling and recall.'
        : `Accepted (${bestAccuracy}% match) — your explanation captures the core meaning.`,
      feedbackAr: exactHit
        ? 'إجابة صحيحة تماماً! أحسنت الكتابة والتذكر.'
        : `إجابة مقبولة (${bestAccuracy}%) — شرحك يغطي المعنى الأساسي.`,
    };
  }

  if (bestAccuracy >= 75) {
    return {
      isCorrect: false,
      status: 'close',
      accuracy: bestAccuracy,
      feedbackEn: `Very close (${bestAccuracy}%)! Check the exact spelling below.`,
      feedbackAr: `قريب جداً (${bestAccuracy}%)! راجع الإملاء الدقيق أدناه.`,
    };
  }

  return {
    isCorrect: false,
    status: 'wrong',
    accuracy: bestAccuracy,
    feedbackEn: `Not quite (${bestAccuracy}%). Review the correct answer and explanation below.`,
    feedbackAr: `إجابة غير صحيحة (${bestAccuracy}%). راجع الإجابة الصحيحة والشرح أدناه.`,
  };
}
