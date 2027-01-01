import { UNIT_PREFIX_OPPOSITES } from '../data/affixesData';
import { BAC_UNITS } from '../data';
import { SOUND_TOPICS } from '../data/soundLabData';
import { ExplanationMode, QuizQuestion, UnitId } from '../types';
import { buildGrammarLesson } from './grammarTasksGenerator';
import { generateRandomizedQuiz } from './quizGenerator';

export type ExamSectionId =
  | 'grammar'
  | 'definitions'
  | 'verbs'
  | 'wordforms'
  | 'synant'
  | 'translation'
  | 'context'
  | 'affixes'
  | 'sounds';

export interface ExamQuestion {
  id: string;
  section: ExamSectionId;
  sectionLabel: string;
  unitId: UnitId | 'sounds';
  unitTitle: string;
  promptEn: string;
  promptHighlight?: string;
  promptAr?: string;
  options: string[];
  correctIndex: number;
  explanationEn: string;
  explanationAr: string;
}

export interface ExamSectionMeta {
  id: ExamSectionId;
  label: string;
  labelAr: string;
  adviceEn: string;
  adviceAr: string;
}

export const EXAM_SECTIONS: Record<ExamSectionId, ExamSectionMeta> = {
  grammar: {
    id: 'grammar',
    label: 'Grammar',
    labelAr: 'القواعد',
    adviceEn: 'Review the Unit Summary grammar rules and practice their 50-task sets (wishes, conditions, tense harmony, passive, reported speech).',
    adviceAr: 'راجع دروس القواعد في ملخص الوحدة وحل تمارين الـ 50 سؤال (التمني، الشرط، الأزمنة، المبني للمجهول...).',
  },
  definitions: {
    id: 'definitions',
    label: 'Definitions',
    labelAr: 'التعريفات',
    adviceEn: 'Revisit the Glossary and play the Definition Game to link each B2 word to its core meaning.',
    adviceAr: 'راجع قائمة التعريفات والعب لعبة كتابة التعريفات لترسيخ معنى كل كلمة.',
  },
  verbs: {
    id: 'verbs',
    label: 'Past Tense Verbs',
    labelAr: 'تصريف الأفعال',
    adviceEn: 'Focus on irregular V2/V3 forms and regular spelling changes in each unit’s Past Tense tab.',
    adviceAr: 'ركز على الأفعال الشاذة (V2/V3) وتصريفات الماضي في قسم الأفعال.',
  },
  wordforms: {
    id: 'wordforms',
    label: 'Word Forms',
    labelAr: 'عائلة الكلمة',
    adviceEn: 'Study noun/verb/adjective suffixes carefully so look-alike distractors do not trick you.',
    adviceAr: 'انتبه للّواحق (الاسم/الفعل/الصفة) حتى لا تخدعك الخيارات المتشابهة.',
  },
  synant: {
    id: 'synant',
    label: 'Synonyms & Opposites',
    labelAr: 'المرادفات والأضداد',
    adviceEn: 'Practice pairing each key word with both its synonym (=) and opposite (≠).',
    adviceAr: 'تدرب على حفظ المرادفات (=) والأضداد (≠) لكل كلمة أساسية.',
  },
  translation: {
    id: 'translation',
    label: 'Translation (EN ↔ AR)',
    labelAr: 'الترجمة',
    adviceEn: 'Review the Translation tab and flashcards in both directions (EN→AR and AR→EN).',
    adviceAr: 'راجع قسم الترجمة والبطاقات في الاتجاهين (إنجليزي ↔ عربي).',
  },
  context: {
    id: 'context',
    label: 'Gap Fill (Context)',
    labelAr: 'ملء الفراغات',
    adviceEn: 'Read the full sentence clues before choosing which unit term fits grammatically and logically.',
    adviceAr: 'اقرأ الجملة كاملة لفهم السياق قبل اختيار الكلمة المناسبة.',
  },
  affixes: {
    id: 'affixes',
    label: 'Prefix & Suffix',
    labelAr: 'السابقة واللاحقة',
    adviceEn: 'Memorize negative prefix rules (un-, in-, im-, il-, ir-, dis-, mis-, non-) in the Prefix & Suffix tab.',
    adviceAr: 'راجع قواعد البادئات السالبة (un-, in-, im-, il-, ir-, dis-...) في قسم Prefix & Suffix.',
  },
  sounds: {
    id: 'sounds',
    label: 'Sound Rules',
    labelAr: 'قواعد النطق',
    adviceEn: 'Spend time in the Sound Lab revising Final -ed, Final -s, Word Stress, Silent Letters, and Intonation.',
    adviceAr: 'راجع قواعد النطق في مختبر الأصوات (Final -ed / Final -s / التشديد / الحروف الصامتة).',
  },
};

export const EXAM_DURATION_OPTIONS = [
  { id: '30m', label: '30 min', subtitle: 'Fast Exam Pace', seconds: 30 * 60 },
  { id: '60m', label: '1 hour', subtitle: 'Balanced Pace', seconds: 60 * 60 },
  { id: '90m', label: '1h 30 min', subtitle: 'Full Exam Pace', seconds: 90 * 60 },
] as const;

export const FULL_EXAM_TOTAL = 200;

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildPrefixExamQuestions(): ExamQuestion[] {
  const pool: ExamQuestion[] = [];
  const commonPrefixes = ['un-', 'in-', 'im-', 'il-', 'ir-', 'dis-', 'mis-', 'non-'];

  for (const unit of BAC_UNITS) {
    const list = UNIT_PREFIX_OPPOSITES[unit.id] ?? [];
    for (const item of list) {
      const cleanRoot = item.word.trim();
      const distractorPrefixes = shuffle(
        commonPrefixes.filter((p) => p !== item.prefix)
      ).slice(0, 3);
      const distractors = distractorPrefixes.map((p) => `${p.replace(/-$/, '')}${cleanRoot}`);
      const options = shuffle([item.opposite, ...distractors]);
      pool.push({
        id: `exam-affix-${unit.id}-${item.id}`,
        section: 'affixes',
        sectionLabel: 'Prefix & Suffix',
        unitId: unit.id,
        unitTitle: unit.title,
        promptEn: `Choose the correct OPPOSITE of "${item.word}" keeping the same root:`,
        promptHighlight: `${item.word} → Opposite (prefix)`,
        promptAr: `اختر ضد كلمة "${item.word}" (${item.meaningAr}) بنفس الجذر:`,
        options,
        correctIndex: options.indexOf(item.opposite),
        explanationEn: `${item.word} → ${item.opposite} (prefix "${item.prefix}"). ${item.ruleHintEn}`,
        explanationAr: `${item.word} (${item.meaningAr}) ≠ ${item.opposite} (${item.oppositeMeaningAr}). ${item.ruleHintAr}`,
      });
    }
  }
  return shuffle(pool);
}

function buildSoundExamQuestions(): ExamQuestion[] {
  const pool: ExamQuestion[] = [];
  for (const topic of SOUND_TOPICS) {
    for (const q of topic.questions) {
      pool.push({
        id: `exam-sound-${topic.id}-${q.id}`,
        section: 'sounds',
        sectionLabel: 'Sound Rules',
        unitId: 'sounds',
        unitTitle: 'Sound Lab',
        promptEn: q.prompt,
        promptHighlight: q.target,
        promptAr: topic.titleAr,
        options: q.options,
        correctIndex: q.correctIndex,
        explanationEn: q.explanationEn,
        explanationAr: q.explanationAr,
      });
    }
  }
  return shuffle(pool);
}

function buildGrammarExamQuestions(): ExamQuestion[] {
  const pool: ExamQuestion[] = [];
  for (const unit of BAC_UNITS) {
    for (const rule of unit.summary.grammarRules) {
      const lesson = buildGrammarLesson(rule, unit);
      // Sample up to 6 unique tasks per grammar rule so all rules across all units are represented
      const picked = shuffle(lesson.tasks).slice(0, 6);
      for (const task of picked) {
        pool.push({
          id: `exam-gram-${unit.id}-${task.id}`,
          section: 'grammar',
          sectionLabel: 'Grammar',
          unitId: unit.id,
          unitTitle: unit.title,
          promptEn: `${rule.title} — ${task.promptEn}`,
          promptHighlight: task.sentence,
          promptAr: rule.pattern,
          options: task.options,
          correctIndex: task.correctIndex,
          explanationEn: task.explanationEn,
          explanationAr: task.explanationAr,
        });
      }
    }
  }
  return shuffle(pool);
}

function mapQuizQuestions(
  section: Exclude<ExamSectionId, 'grammar' | 'affixes' | 'sounds'>,
  perUnitMax: number
): ExamQuestion[] {
  const pool: ExamQuestion[] = [];
  for (const unit of BAC_UNITS) {
    const generated: QuizQuestion[] = generateRandomizedQuiz(unit, section, perUnitMax);
    for (const q of generated) {
      pool.push({
        id: `exam-${section}-${unit.id}-${q.id}`,
        section,
        sectionLabel: EXAM_SECTIONS[section].label,
        unitId: unit.id,
        unitTitle: unit.title,
        promptEn: q.promptEn,
        promptHighlight: q.promptHighlight,
        promptAr: q.promptAr,
        options: q.options,
        correctIndex: q.correctIndex,
        explanationEn: q.explanationEn,
        explanationAr: q.explanationAr,
      });
    }
  }
  return shuffle(pool);
}

export function generateFullExam(): ExamQuestion[] {
  // Balanced quotas across EVERY module, grammar, affixes, and sound lab = 200 questions
  const buckets: { quota: number; items: ExamQuestion[] }[] = [
    { quota: 44, items: buildGrammarExamQuestions() },
    { quota: 28, items: mapQuizQuestions('definitions', 12) },
    { quota: 24, items: mapQuizQuestions('verbs', 10) },
    { quota: 24, items: mapQuizQuestions('wordforms', 10) },
    { quota: 20, items: mapQuizQuestions('synant', 9) },
    { quota: 20, items: mapQuizQuestions('translation', 9) },
    { quota: 16, items: mapQuizQuestions('context', 8) },
    { quota: 12, items: buildPrefixExamQuestions() },
    { quota: 12, items: buildSoundExamQuestions() },
  ];

  const chosen: ExamQuestion[] = [];
  const usedKeys = new Set<string>();
  const overflow: ExamQuestion[] = [];

  for (const bucket of buckets) {
    let added = 0;
    for (const item of bucket.items) {
      const dedupeKey = `${item.section}|${item.promptHighlight ?? item.promptEn}|${item.options[item.correctIndex] ?? ''}`;
      if (usedKeys.has(dedupeKey)) continue;
      if (added < bucket.quota) {
        chosen.push(item);
        usedKeys.add(dedupeKey);
        added += 1;
      } else {
        overflow.push(item);
      }
    }
  }

  // Top up cleanly to exactly 200 if any bucket came up short
  for (const extra of shuffle(overflow)) {
    if (chosen.length >= FULL_EXAM_TOTAL) break;
    const dedupeKey = `${extra.section}|${extra.promptHighlight ?? extra.promptEn}|${extra.options[extra.correctIndex] ?? ''}`;
    if (usedKeys.has(dedupeKey)) continue;
    chosen.push(extra);
    usedKeys.add(dedupeKey);
  }

  return shuffle(chosen).slice(0, FULL_EXAM_TOTAL);
}

export interface SectionResult {
  id: ExamSectionId;
  label: string;
  labelAr: string;
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  percentage: number;
  adviceEn: string;
  adviceAr: string;
}

export interface UnitResult {
  unitId: UnitId | 'sounds';
  title: string;
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  percentage: number;
}

export interface ExamReport {
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  percentage: number;
  markOutOf20: number;
  gradeLabel: string;
  gradeLabelAr: string;
  elapsedSeconds: number;
  durationSeconds: number;
  timedOut: boolean;
  sections: SectionResult[];
  units: UnitResult[];
  weakSections: SectionResult[];
  weakUnits: UnitResult[];
}

export function computeExamReport(
  questions: ExamQuestion[],
  answers: Record<string, number>,
  durationSeconds: number,
  elapsedSeconds: number,
  timedOut: boolean
): ExamReport {
  const secMap = new Map<ExamSectionId, SectionResult>();
  const unitMap = new Map<UnitId | 'sounds', UnitResult>();

  let correct = 0;
  let wrong = 0;
  let unanswered = 0;

  for (const q of questions) {
    const picked = answers[q.id];
    const isAnswered = picked !== undefined;
    const isCorrect = isAnswered && picked === q.correctIndex;

    if (!isAnswered) unanswered += 1;
    else if (isCorrect) correct += 1;
    else wrong += 1;

    let sec = secMap.get(q.section);
    if (!sec) {
      const meta = EXAM_SECTIONS[q.section];
      sec = {
        id: q.section,
        label: meta.label,
        labelAr: meta.labelAr,
        total: 0,
        correct: 0,
        wrong: 0,
        unanswered: 0,
        percentage: 0,
        adviceEn: meta.adviceEn,
        adviceAr: meta.adviceAr,
      };
      secMap.set(q.section, sec);
    }
    sec.total += 1;
    if (!isAnswered) sec.unanswered += 1;
    else if (isCorrect) sec.correct += 1;
    else sec.wrong += 1;

    let unit = unitMap.get(q.unitId);
    if (!unit) {
      unit = {
        unitId: q.unitId,
        title: q.unitTitle,
        total: 0,
        correct: 0,
        wrong: 0,
        unanswered: 0,
        percentage: 0,
      };
      unitMap.set(q.unitId, unit);
    }
    unit.total += 1;
    if (!isAnswered) unit.unanswered += 1;
    else if (isCorrect) unit.correct += 1;
    else unit.wrong += 1;
  }

  const sections = Array.from(secMap.values())
    .map((s) => ({
      ...s,
      percentage: Math.round((s.correct / Math.max(s.total, 1)) * 100),
    }))
    .sort((a, b) => a.percentage - b.percentage);

  const units = Array.from(unitMap.values())
    .map((u) => ({
      ...u,
      percentage: Math.round((u.correct / Math.max(u.total, 1)) * 100),
    }))
    .sort((a, b) => a.percentage - b.percentage);

  const total = questions.length;
  const percentage = Math.round((correct / Math.max(total, 1)) * 100);
  const markOutOf20 = Number(((correct / Math.max(total, 1)) * 20).toFixed(2));

  let gradeLabel = 'Needs Improvement';
  let gradeLabelAr = 'يحتاج إلى مراجعة أكثر';
  if (markOutOf20 >= 16) {
    gradeLabel = 'Excellent (BAC Ready)';
    gradeLabelAr = 'ممتاز — جاهز للبكالوريا';
  } else if (markOutOf20 >= 14) {
    gradeLabel = 'Very Good';
    gradeLabelAr = 'جيد جداً';
  } else if (markOutOf20 >= 12) {
    gradeLabel = 'Good';
    gradeLabelAr = 'جيد';
  } else if (markOutOf20 >= 10) {
    gradeLabel = 'Fair (Pass)';
    gradeLabelAr = 'مقبول (ناجح)';
  }

  return {
    total,
    correct,
    wrong,
    unanswered,
    percentage,
    markOutOf20,
    gradeLabel,
    gradeLabelAr,
    elapsedSeconds: Math.min(elapsedSeconds, durationSeconds),
    durationSeconds,
    timedOut,
    sections,
    units,
    weakSections: sections.filter((s) => s.percentage < 65),
    weakUnits: units.filter((u) => u.percentage < 65),
  };
}

export function formatExamTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function showExamArabic(mode: ExplanationMode): boolean {
  return mode === 'ar' || mode === 'both';
}

export function showExamEnglish(mode: ExplanationMode): boolean {
  return mode === 'en' || mode === 'both';
}
