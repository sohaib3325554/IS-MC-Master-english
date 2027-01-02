export type UnitId =
  | 'ethics'
  | 'civilizations'
  | 'education'
  | 'astronomy'
  | 'advertising'
  | 'feelings';

export type ExplanationMode = 'en' | 'both' | 'ar';

export type ModuleTab =
  | 'quiz'
  | 'definitions'
  | 'readaloud'
  | 'verbs'
  | 'wordforms'
  | 'affixes'
  | 'synant'
  | 'translation'
  | 'summary'
  | 'exam';

export type PartOfSpeech = 'noun' | 'verb' | 'adjective' | 'adverb' | 'phrase';

export type EdPronunciation = '/t/' | '/d/' | '/ɪd/';

export interface VocabEntry {
  id: string;
  word: string;
  pos: PartOfSpeech;
  phonetic?: string;
  level: 'B2' | 'B2+' | 'C1';
  category: string;
  definitionEn: string;
  explanationEn: string;
  meaningAr: string;
  explanationAr: string;
  exampleEn: string;
  exampleAr: string;
  synonyms: string[];
  synonymsAr?: string[];
  opposites: string[];
  family?: {
    noun?: string;
    verb?: string;
    adjective?: string;
    adverb?: string;
  };
}

export interface VerbEntry {
  id: string;
  base: string;
  past: string;
  participle: string;
  regular: boolean;
  edSound?: EdPronunciation;
  meaningAr: string;
  synonymsAr?: string[];
  definitionEn: string;
  exampleEn: string;
}

export interface WordFormEntry {
  id: string;
  concept: string;
  meaningAr: string;
  verb: string;
  noun: string;
  adjective: string;
  adverb?: string;
  note?: string;
}

export interface SynAntEntry {
  id: string;
  word: string;
  pos: PartOfSpeech;
  meaningAr: string;
  synonymsAr?: string[];
  synonyms: string[];
  opposites: string[];
  exampleEn: string;
}

export interface PhraseEntry {
  id: string;
  en: string;
  ar: string;
  context: string;
  usageNote: string;
}

export interface ParagraphEntry {
  id: string;
  title: string;
  topic: string;
  en: string;
  ar: string;
  keyTerms: { en: string; ar: string }[];
}

export interface GrammarRule {
  title: string;
  pattern: string;
  explanationEn: string;
  explanationAr: string;
  examples: { en: string; ar: string }[];
  videoUrl?: string;
  videoTitle?: string;
}

export interface PrefixOppositeEntry {
  id: string;
  word: string;
  prefix: string;
  opposite: string;
  ruleHintEn: string;
  ruleHintAr: string;
  meaningAr: string;
  oppositeMeaningAr: string;
  pos?: PartOfSpeech;
}

export interface AffixBreakdownEntry {
  id: string;
  word: string;
  prefix: string;
  root: string;
  suffix: string;
  pos: PartOfSpeech;
  meaningAr: string;
}

export interface UnitSummaryData {
  overviewEn: string;
  overviewAr: string;
  keyThemes: { title: string; detail: string; detailAr: string }[];
  grammarRules: GrammarRule[];
  essayBlueprint: {
    prompt: string;
    introduction: string;
    bodyOne: string;
    bodyTwo: string;
    conclusion: string;
  };
  connectors: { function: string; words: string[] }[];
  examTips: string[];
}

export interface BacUnit {
  id: UnitId;
  order: number;
  title: string;
  subtitle: string;
  titleAr: string;
  streams: string;
  themeLabel: string;
  heroImage: string;
  featured?: boolean;
  vocab: VocabEntry[];
  verbs: VerbEntry[];
  wordForms: WordFormEntry[];
  synAnts: SynAntEntry[];
  phrases: PhraseEntry[];
  paragraphs: ParagraphEntry[];
  summary: UnitSummaryData;
}

export type QuizCategory =
  | 'mixed'
  | 'definitions'
  | 'verbs'
  | 'wordforms'
  | 'synant'
  | 'translation'
  | 'context';

export interface GrammarTask {
  id: string;
  type: 'mcq' | 'fill';
  promptEn: string;
  sentence: string;
  options: string[];
  correctIndex: number;
  explanationEn: string;
  explanationAr: string;
}

export interface QuizQuestion {
  id: string;
  category: Exclude<QuizCategory, 'mixed'>;
  categoryLabel: string;
  promptEn: string;
  promptAr?: string;
  promptHighlight?: string;
  targetPos?: PartOfSpeech;
  options: string[];
  correctIndex: number;
  acceptedAnswers?: string[];
  explanationEn: string;
  explanationAr: string;
}

export interface QuizAttempt {
  id: string;
  unitId: UnitId;
  category: QuizCategory;
  score: number;
  total: number;
  percentage: number;
  date: string;
}

export interface DefinitionScoreEntry {
  wordId: string;
  word: string;
  bestAccuracy: number;
  lastAccuracy: number;
  attempts: number;
}

export interface GrammarRuleProgress {
  completed: number;
  correct: number;
  bestPercentage: number;
}

export interface SoundQuizScore {
  topicId: string;
  bestPercentage: number;
  attempts: number;
}

export interface ProgressState {
  masteredWords: Record<string, string[]>;
  attempts: QuizAttempt[];
  definitionScores: Record<string, Record<string, DefinitionScoreEntry>>;
  grammarProgress: Record<string, Record<string, GrammarRuleProgress>>;
  soundScores: Record<string, SoundQuizScore>;
}
