import { PartOfSpeech } from '../types';

/**
 * Vocalized Arabic labels for each English part of speech
 * so learners immediately distinguish verbs, nouns, adjectives, etc.
 */
export const ARABIC_POS_LABELS: Record<PartOfSpeech, string> = {
  noun: 'اِسْمٌ',
  verb: 'فِعْلٌ',
  adjective: 'صِفَةٌ',
  adverb: 'ظَرْفٌ',
  phrase: 'عِبَارَةٌ',
};

export function getArabicPosLabel(pos?: PartOfSpeech | null): string {
  if (!pos) return '';
  return ARABIC_POS_LABELS[pos] ?? '';
}

/**
 * Strips Arabic diacritics (tashkeel) and tatweel, and normalizes
 * Alef variants, Ta Marbuta, and Alif Maqsura for reliable search and grading.
 */
export function stripArabicDiacritics(raw: string): string {
  return raw.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
}

export function normalizeArabicText(raw: string): string {
  return stripArabicDiacritics(raw)
    .trim()
    .toLowerCase()
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[.,!?;:"'()«»—–،؛؟/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Case-insensitive, diacritic-insensitive substring match for search inputs
 * supporting both English and Arabic queries.
 */
export function matchesBilingualSearch(haystack: string, query: string): boolean {
  if (!query) return true;
  return normalizeArabicText(haystack).includes(normalizeArabicText(query));
}
