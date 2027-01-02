import { normalizeArabicText, stripArabicDiacritics } from './arabicPos';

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
  'في', 'من', 'على', 'الى', 'عن', 'مع', 'او', 'و', 'ان', 'التي', 'الذي',
  'هو', 'هي', 'ما', 'لا', 'كل', 'بشكل',
]);

function normalizeText(raw: string): string {
  return normalizeArabicText(raw);
}

/**
 * Produces an Arabic-aware stem key for short gloss comparison:
 * strips leading definite article "ال" or verb prefix "أن " so
 * "فساد" matches "الفَسَادُ" and "يقنع" matches "أَنْ يُقْنِعَ".
 */
function canonicalArabicGloss(norm: string): string {
  if (!isArabicText(norm)) return norm;
  const cleaned = norm
    .replace(/^ان\s+/, '')
    .split(' ')
    .filter(Boolean)
    .map((tok) => (tok.length >= 4 && tok.startsWith('ال') ? tok.slice(2) : tok))
    .join(' ');
  return cleaned || norm;
}

function keywordOverlapPct(userNorm: string, targetNorm: string): number {
  const targetTokens = targetNorm
    .split(' ')
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .map((w) => (isArabicText(w) && w.length >= 4 && w.startsWith('ال') ? w.slice(2) : w));
  const userTokens = userNorm
    .split(' ')
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .map((w) => (isArabicText(w) && w.length >= 4 && w.startsWith('ال') ? w.slice(2) : w));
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

function splitCandidateList(raw: string): string[] {
  const strippedParens = raw.replace(/\([^)]*\)/g, ' ');
  const parts = raw
    .split(/[\/،؛|]/)
    .map((part) => part.trim())
    .filter(Boolean);
  // Also include parenthetical glosses & slash-split base without parentheses
  const extraParts: string[] = [];
  const parenMatches = raw.match(/\(([^)]+)\)/g);
  if (parenMatches) {
    for (const m of parenMatches) {
      const inner = m.slice(1, -1).trim();
      if (inner && inner.length >= 2) {
        extraParts.push(...inner.split(/[\/،؛|,]/).map((p) => p.trim()).filter(Boolean));
      }
    }
    const outside = strippedParens.replace(/\s+/g, ' ').trim();
    if (outside) {
      extraParts.push(...outside.split(/[\/،؛|]/).map((p) => p.trim()).filter(Boolean));
    }
  }
  return Array.from(new Set([...parts, ...extraParts]));
}

export function buildWrittenHint(expected: string): string {
  const primary = expected.split('/')[0].trim();
  const words = primary.split(/\s+/).filter(Boolean);
  if (words.length >= 4) {
    const key = words.find((w) => w.length >= 4 && !STOP_WORDS.has(w.toLowerCase()));
    if (isArabicText(primary)) {
      const firstPlain = stripArabicDiacritics(words[0]);
      const keyPlain = key ? stripArabicDiacritics(key) : '';
      return keyPlain
        ? `تَبْدَأُ بـ "${words[0]}" · كَلِمَةٌ مِفْتَاحِيَّةٌ تَبْدَأُ بـ "${keyPlain[0]}..." (${words.length} كَلِمَاتٍ)`
        : `حَوَالَيْ ${words.length} كَلِمَاتٍ — تَبْدَأُ بـ "${firstPlain}"`;
    }
    return key
      ? `Starts with "${words[0]}" · key word begins with "${key[0]}..." (${words.length} words)`
      : `About ${words.length} words — starts with "${words[0]}"`;
  }
  return words
    .map((w) => {
      const clean = stripArabicDiacritics(w).replace(/[.,!?;:"'()،؛؟]/g, '');
      if (clean.length <= 1) return clean;
      if (isArabicText(clean)) {
        return `${clean[0]}… (${clean.length} حُرُوفٍ)`;
      }
      return `${clean[0]} ${'_ '.repeat(Math.min(clean.length - 1, 12)).trim()} (${clean.length} letters)`;
    })
    .join('   ');
}

const ARABIC_PARTIAL_MODIFIERS = new Set([
  'غير', 'عدم', 'بلا', 'دون', 'ضد', 'سوء', 'شبه', 'قابل',
  'ذو', 'ذات', 'تحت', 'فوق', 'بين', 'حول', 'عبر', 'عند',
  'بعد', 'قبل', 'ليست', 'ليس',
]);

export function checkWrittenAnswer(
  userInput: string,
  expected: string,
  acceptedAlternatives: string[] = []
): WrittenCheckResult {
  const userNorm = normalizeText(userInput);
  const userCanon = canonicalArabicGloss(userNorm);
  if (!userNorm) {
    return {
      isCorrect: false,
      status: 'wrong',
      feedbackEn: 'Wrong — please type your answer first.',
      feedbackAr: 'خَطَأٌ — اُكْتُبْ إِجَابَتَكَ أَوَّلًا.',
    };
  }

  const primaryCandidates = splitCandidateList(expected);
  const primarySet = new Set(primaryCandidates.map((c) => normalizeText(c)).filter(Boolean));
  const primaryCanonSet = new Set(
    Array.from(primarySet).map((c) => canonicalArabicGloss(c)).filter(Boolean)
  );

  // Track exact first primary display part vs full combined gloss vs alternate glosses
  const firstPrimaryNorm = normalizeText(expected.split('/')[0].trim());
  const firstPrimaryCanon = canonicalArabicGloss(firstPrimaryNorm);
  const fullExpectedNorm = normalizeText(expected);
  const fullExpectedCanon = canonicalArabicGloss(fullExpectedNorm);
  const fullExpectedNoParensNorm = normalizeText(expected.replace(/\([^)]*\)/g, ' '));
  const fullExpectedNoParensCanon = canonicalArabicGloss(fullExpectedNoParensNorm);

  const synonymCandidates = acceptedAlternatives
    .flatMap((alt) => splitCandidateList(alt))
    .filter((part) => {
      const norm = normalizeText(part);
      return norm && !primarySet.has(norm);
    });

  const allCandidates = [...primaryCandidates, ...synonymCandidates];

  let bestAccuracy = 0;
  let exactHit = false;
  let matchedSynonym = false;
  const isLongAnswer = primaryCandidates.some((c) => normalizeText(c).split(' ').length >= 4);

  // Check exact match against the full combined expected gloss (e.g. "مزيف / مقلد")
  if (
    userNorm === fullExpectedNorm ||
    (isArabicText(fullExpectedNorm) && userCanon === fullExpectedCanon) ||
    (fullExpectedNoParensNorm &&
      (userNorm === fullExpectedNoParensNorm ||
        (isArabicText(fullExpectedNoParensNorm) && userCanon === fullExpectedNoParensCanon)))
  ) {
    exactHit = true;
    matchedSynonym = false;
    bestAccuracy = 100;
  }

  // Check if user entered multiple slash/comma-separated parts that all match primary glosses
  if (!exactHit && /[\/،؛|]/.test(userInput)) {
    const userParts = splitCandidateList(userInput)
      .map((p) => normalizeText(p))
      .filter(Boolean);
    if (
      userParts.length >= 2 &&
      userParts.every((p) => {
        const pCanon = canonicalArabicGloss(p);
        return primarySet.has(p) || (isArabicText(p) && primaryCanonSet.has(pCanon));
      })
    ) {
      exactHit = true;
      matchedSynonym = false;
      bestAccuracy = 100;
    }
  }

  // Check full combined alternative strings before individual split parts
  if (!exactHit) {
    for (const alt of acceptedAlternatives) {
      const altNorm = normalizeText(alt);
      if (!altNorm) continue;
      const altCanon = canonicalArabicGloss(altNorm);
      if (userNorm === altNorm || (isArabicText(altNorm) && userCanon === altCanon)) {
        const isMain =
          altNorm === fullExpectedNorm ||
          altNorm === firstPrimaryNorm ||
          (isArabicText(altNorm) &&
            (altCanon === fullExpectedCanon || altCanon === firstPrimaryCanon));
        exactHit = true;
        matchedSynonym = !isMain;
        bestAccuracy = 100;
        break;
      }
    }
  }

  if (!exactHit) {
    for (const cand of allCandidates) {
      const targetNorm = normalizeText(cand);
      if (!targetNorm) continue;
      const targetCanon = canonicalArabicGloss(targetNorm);
      const isPrimary = primarySet.has(targetNorm) || primaryCanonSet.has(targetCanon);
      const isExactMain = targetNorm === firstPrimaryNorm || targetCanon === firstPrimaryCanon;

      if (userNorm === targetNorm || (isArabicText(targetNorm) && userCanon === targetCanon)) {
        exactHit = true;
        matchedSynonym = !isExactMain && (!isPrimary || primaryCandidates.length > 1);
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
      // Guard against bare negation/modifier words (e.g. "غير" alone for "غير شرعي")
      if (
        isArabicText(targetNorm) &&
        targetCanon.split(' ').length <= 3 &&
        userCanon.split(' ').length === 1 &&
        userCanon.length >= 3 &&
        !STOP_WORDS.has(userCanon) &&
        !ARABIC_PARTIAL_MODIFIERS.has(userCanon)
      ) {
        const targetWords = targetCanon.split(' ');
        if (targetWords.includes(userCanon)) {
          bestAccuracy = Math.max(bestAccuracy, 100);
          exactHit = true;
          matchedSynonym = !isPrimary || targetWords.length > 1;
          break;
        }
      }
    }
  }

  if (exactHit || (isLongAnswer && bestAccuracy >= 55)) {
    return {
      isCorrect: true,
      status: 'correct',
      accuracy: exactHit ? 100 : bestAccuracy,
      feedbackEn: matchedSynonym ? 'Right! (Accepted synonym)' : 'Right!',
      feedbackAr: matchedSynonym ? 'صَحِيحٌ! (مُرَادِفٌ مَقْبُولٌ)' : 'صَحِيحٌ!',
    };
  }

  return {
    isCorrect: false,
    status: 'wrong',
    feedbackEn: 'Wrong',
    feedbackAr: 'خَطَأٌ',
  };
}
