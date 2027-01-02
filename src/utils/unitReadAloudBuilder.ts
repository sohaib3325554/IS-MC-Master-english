import { ReadAloudItem } from '../data/readAloudData';
import { BacUnit, VocabEntry } from '../types';
import { getArabicPosLabel } from './arabicPos';

function inferStressHint(word: string, pos: string): string {
  const clean = word.trim();
  if (clean.includes(' ')) {
    return 'Speak the phrase smoothly with clear stress on the main content word.';
  }
  const lower = clean.toLowerCase();
  if (/(tion|sion|ic|ics|ity|ical)$/.test(lower)) {
    return 'Stress the syllable right before the suffix (-tion, -ity, -ic).';
  }
  if (/(ate|ize|ise|ify|cy|gy|phy)$/.test(lower)) {
    return 'Usually stressed on the third syllable from the end.';
  }
  if (clean.length <= 5) {
    return 'Short word: pronounce the single stressed vowel clearly.';
  }
  if (pos === 'verb') {
    return 'Two-syllable verbs are often stressed on the second syllable.';
  }
  if (pos === 'noun' || pos === 'adjective') {
    return 'Two-syllable nouns/adjectives are often stressed on the first syllable.';
  }
  return 'Keep vowel sounds clear and do not skip the final consonant.';
}

function buildWordItem(entry: VocabEntry, unitId: string): ReadAloudItem {
  const stressHint = inferStressHint(entry.word, entry.pos);
  const posAr = getArabicPosLabel(entry.pos);
  return {
    id: `${unitId}-ra-w-${entry.id}`,
    kind: 'word',
    text: entry.word,
    phoneticHint: entry.phonetic ? entry.phonetic : `/${entry.word.toLowerCase()}/`,
    stressHint,
    tipEn: `${entry.definitionEn}. ${stressHint}`,
    tipAr: `${entry.meaningAr} (${posAr}) — ${entry.explanationAr}`,
    meaningAr: `${entry.meaningAr} (${posAr})`,
    focusTag: `${entry.pos} · ${entry.category}`,
  };
}

export function buildUnitReadAloudData(unit: BacUnit): {
  words: ReadAloudItem[];
  sentences: ReadAloudItem[];
} {
  const words: ReadAloudItem[] = unit.vocab.map((entry) =>
    buildWordItem(entry, unit.id)
  );

  const vocabSentences: ReadAloudItem[] = unit.vocab
    .filter((entry) => entry.exampleEn && entry.exampleEn.trim().length > 0)
    .map((entry) => {
      const posAr = getArabicPosLabel(entry.pos);
      return {
        id: `${unit.id}-ra-s-${entry.id}`,
        kind: 'sentence' as const,
        text: entry.exampleEn,
        phoneticHint: `Focus word: ${entry.word}${entry.phonetic ? ` (${entry.phonetic})` : ''}`,
        stressHint: 'Pause slightly at commas and keep steady sentence rhythm.',
        tipEn: `Key term “${entry.word}”: ${entry.definitionEn}. Read at a calm pace.`,
        tipAr: `الكَلِمَةُ المِفْتَاحِيَّةُ «${entry.word}» (${posAr}) تَعْنِي: ${entry.meaningAr}. اِقْرَأِ الجُمْلَةَ بِهُدُوءٍ وَوُضُوحٍ.`,
        meaningAr: entry.exampleAr || `${entry.meaningAr} (${posAr})`,
        focusTag: entry.category,
      };
    });

  const phraseSentences: ReadAloudItem[] = unit.phrases.map((phrase) => ({
    id: `${unit.id}-ra-p-${phrase.id}`,
    kind: 'sentence',
    text: phrase.en,
    phoneticHint: `Key phrase · ${phrase.context}`,
    stressHint: 'Connect words smoothly and fall slightly at the end of a statement.',
    tipEn: phrase.usageNote || `Practice reading this ${unit.title} expression aloud clearly.`,
    tipAr: phrase.ar,
    meaningAr: phrase.ar,
    focusTag: phrase.context,
  }));

  // Deduplicate sentences by normalized text
  const seen = new Set<string>();
  const sentences: ReadAloudItem[] = [];
  for (const item of [...phraseSentences, ...vocabSentences]) {
    const key = item.text.toLowerCase().trim();
    if (!seen.has(key)) {
      seen.add(key);
      sentences.push(item);
    }
  }

  return { words, sentences };
}
