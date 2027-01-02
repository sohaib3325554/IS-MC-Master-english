import { UNIT_PREFIX_OPPOSITES } from '../data/affixesData';
import { BacUnit, ExplanationMode, QuizQuestion, UnitId } from '../types';
import { buildGrammarLesson } from './grammarTasksGenerator';
import { generateRandomizedQuiz } from './quizGenerator';
import { getArabicPosLabel } from './arabicPos';

export type ExamSectionId =
  | 'grammar'
  | 'definitions'
  | 'verbs'
  | 'wordforms'
  | 'synant'
  | 'translation'
  | 'context'
  | 'affixes';

export interface ExamQuestion {
  id: string;
  section: ExamSectionId;
  sectionLabel: string;
  unitId: UnitId;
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
    adviceEn:
      'Review this unit’s grammar rules in the Unit Summary tab and practice their 50-task sets.',
    adviceAr: 'راجع دروس القواعد في تبويب ملخص الوحدة وحل تمارين الـ 50 سؤال لكل قاعدة.',
  },
  definitions: {
    id: 'definitions',
    label: 'Definitions',
    labelAr: 'التعريفات',
    adviceEn:
      'Revisit this unit’s Definitions tab and play the Definition Game to lock in each B2 term.',
    adviceAr: 'راجع تبويب التعريفات لهذه الوحدة والعب لعبة كتابة التعريفات لترسيخ كل كلمة.',
  },
  verbs: {
    id: 'verbs',
    label: 'Past Tense Verbs',
    labelAr: 'تصريف الأفعال',
    adviceEn:
      'Focus on irregular V2/V3 forms and regular spelling changes in this unit’s Past Tense tab.',
    adviceAr: 'ركز على الأفعال الشاذة (V2/V3) وتصريفات الماضي في تبويب الأفعال لهذه الوحدة.',
  },
  wordforms: {
    id: 'wordforms',
    label: 'Word Forms',
    labelAr: 'عائلة الكلمة',
    adviceEn:
      'Study noun/verb/adjective suffixes carefully in this unit’s Word Forms tab so distractors do not trick you.',
    adviceAr: 'انتبه للّواحق (الاسم/الفعل/الصفة) في تبويب عائلة الكلمة حتى لا تخدعك الخيارات المتشابهة.',
  },
  synant: {
    id: 'synant',
    label: 'Synonyms & Opposites',
    labelAr: 'المرادفات والأضداد',
    adviceEn:
      'Practice pairing each key word in this unit with both its synonym (=) and opposite (≠).',
    adviceAr: 'تدرب على حفظ المرادفات (=) والأضداد (≠) لكل كلمة أساسية في هذه الوحدة.',
  },
  translation: {
    id: 'translation',
    label: 'Translation (EN ↔ AR)',
    labelAr: 'الترجمة',
    adviceEn:
      'Review this unit’s Translation tab and flashcards in both directions (EN→AR and AR→EN).',
    adviceAr: 'راجع تبويب الترجمة والبطاقات في الاتجاهين (إنجليزي ↔ عربي) لهذه الوحدة.',
  },
  context: {
    id: 'context',
    label: 'Gap Fill (Context)',
    labelAr: 'ملء الفراغات',
    adviceEn:
      'Read the full sentence clues before choosing which word from this unit fits grammatically and logically.',
    adviceAr: 'اقرأ الجملة كاملة لفهم السياق قبل اختيار الكلمة المناسبة من مفردات الوحدة.',
  },
  affixes: {
    id: 'affixes',
    label: 'Prefix & Suffix',
    labelAr: 'السابقة واللاحقة',
    adviceEn:
      'Memorize the negative prefix rules (un-, in-, im-, il-, ir-, dis-, mis-, non-) in this unit’s Prefix & Suffix tab.',
    adviceAr: 'راجع قواعد البادئات السالبة (un-, in-, im-, il-, ir-, dis-...) في تبويب Prefix & Suffix.',
  },
};

export const EXAM_DURATION_OPTIONS = [
  { id: '30m', label: '30 min', subtitle: 'Fast Exam Pace', seconds: 30 * 60 },
  { id: '60m', label: '1 hour', subtitle: 'Balanced Pace', seconds: 60 * 60 },
  { id: '90m', label: '1h 30 min', subtitle: 'Full Exam Pace', seconds: 90 * 60 },
] as const;

export const UNIT_EXAM_TOTAL = 200;

const BASE_QUOTAS: Record<ExamSectionId, number> = {
  grammar: 56,
  definitions: 28,
  verbs: 26,
  wordforms: 26,
  synant: 16,
  translation: 24,
  context: 12,
  affixes: 12,
};

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildUnitPrefixQuestions(unit: BacUnit): ExamQuestion[] {
  const pool: ExamQuestion[] = [];
  const commonPrefixes = ['un-', 'in-', 'im-', 'il-', 'ir-', 'dis-', 'mis-', 'non-'];
  const list = UNIT_PREFIX_OPPOSITES[unit.id] ?? [];

  for (const item of list) {
    const cleanRoot = item.word.trim();
    const posAr = getArabicPosLabel(item.pos);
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
      promptAr: `اِخْتَرْ ضِدَّ كَلِمَةِ "${item.word}" (${posAr ? `${posAr} — ` : ''}${item.meaningAr}) بِنَفْسِ الجَذْرِ:`,
      options,
      correctIndex: options.indexOf(item.opposite),
      explanationEn: `${item.word} → ${item.opposite} (prefix "${item.prefix}"). ${item.ruleHintEn}`,
      explanationAr: `${item.word} (${posAr ? `${posAr} — ` : ''}${item.meaningAr}) ≠ ${item.opposite} (${item.oppositeMeaningAr}). ${item.ruleHintAr}`,
    });
  }
  return shuffle(pool);
}

function buildUnitGrammarQuestions(unit: BacUnit): ExamQuestion[] {
  const pool: ExamQuestion[] = [];
  for (const rule of unit.summary.grammarRules) {
    const lesson = buildGrammarLesson(rule, unit);
    // Keep all generated tasks in the unit pool so smaller units can draw plenty of unique grammar items
    const picked = shuffle(lesson.tasks);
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
  // Interleave rules evenly by shuffling final pool
  return shuffle(pool);
}

function mapUnitQuizQuestions(
  unit: BacUnit,
  section: Exclude<ExamSectionId, 'grammar' | 'affixes'>,
  maxCount: number
): ExamQuestion[] {
  const generated: QuizQuestion[] = generateRandomizedQuiz(unit, section, maxCount);
  return shuffle(
    generated.map((q) => ({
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
    }))
  );
}

function assembleUnitExam(unit: BacUnit): ExamQuestion[] {
  const sectionOrder: ExamSectionId[] = [
    'grammar',
    'definitions',
    'verbs',
    'wordforms',
    'synant',
    'translation',
    'context',
    'affixes',
  ];

  const buckets: { section: ExamSectionId; quota: number; items: ExamQuestion[] }[] = [
    { section: 'grammar', quota: BASE_QUOTAS.grammar, items: buildUnitGrammarQuestions(unit) },
    { section: 'definitions', quota: BASE_QUOTAS.definitions, items: mapUnitQuizQuestions(unit, 'definitions', 200) },
    { section: 'verbs', quota: BASE_QUOTAS.verbs, items: mapUnitQuizQuestions(unit, 'verbs', 200) },
    { section: 'wordforms', quota: BASE_QUOTAS.wordforms, items: mapUnitQuizQuestions(unit, 'wordforms', 200) },
    { section: 'synant', quota: BASE_QUOTAS.synant, items: mapUnitQuizQuestions(unit, 'synant', 200) },
    { section: 'translation', quota: BASE_QUOTAS.translation, items: mapUnitQuizQuestions(unit, 'translation', 200) },
    { section: 'context', quota: BASE_QUOTAS.context, items: mapUnitQuizQuestions(unit, 'context', 200) },
    { section: 'affixes', quota: BASE_QUOTAS.affixes, items: buildUnitPrefixQuestions(unit) },
  ];

  const chosen: ExamQuestion[] = [];
  const usedKeys = new Set<string>();
  const overflowBySection = new Map<ExamSectionId, ExamQuestion[]>();

  for (const bucket of buckets) {
    let added = 0;
    const extra: ExamQuestion[] = [];
    for (const item of bucket.items) {
      const dedupeKey = `${item.section}|${item.promptHighlight ?? item.promptEn}|${item.options[item.correctIndex] ?? ''}`;
      if (usedKeys.has(dedupeKey)) continue;
      if (added < bucket.quota) {
        chosen.push(item);
        usedKeys.add(dedupeKey);
        added += 1;
      } else {
        extra.push(item);
      }
    }
    overflowBySection.set(bucket.section, extra);
  }

  // Round-robin overflow top-up across sections inside this SAME unit so smaller units hit exactly 200 uniquely
  const cursors = new Map<ExamSectionId, number>(sectionOrder.map((s) => [s, 0]));
  let progressed = true;
  while (chosen.length < UNIT_EXAM_TOTAL && progressed) {
    progressed = false;
    for (const section of sectionOrder) {
      if (chosen.length >= UNIT_EXAM_TOTAL) break;
      const list = overflowBySection.get(section) ?? [];
      let idx = cursors.get(section) ?? 0;
      while (idx < list.length) {
        const candidate = list[idx++];
        const dedupeKey = `${candidate.section}|${candidate.promptHighlight ?? candidate.promptEn}|${candidate.options[candidate.correctIndex] ?? ''}`;
        if (!usedKeys.has(dedupeKey)) {
          chosen.push(candidate);
          usedKeys.add(dedupeKey);
          progressed = true;
          break;
        }
      }
      cursors.set(section, idx);
    }
  }

  return shuffle(chosen).slice(0, UNIT_EXAM_TOTAL);
}

export function generateUnitExam(unit: BacUnit): ExamQuestion[] {
  return assembleUnitExam(unit);
}

export function getUnitExamBlueprint(
  unit: BacUnit
): { id: ExamSectionId; label: string; count: number }[] {
  // Deterministic preview reflecting the unit's actual available section capacities summing to 200
  const caps: Record<ExamSectionId, number> = {
    grammar: unit.summary.grammarRules.reduce(
      (sum, rule) => sum + buildGrammarLesson(rule, unit).tasks.length,
      0
    ),
    definitions: unit.vocab.length * 2,
    verbs:
      unit.verbs.length +
      unit.verbs.filter((v) => !v.regular || v.base.length > 4).slice(0, 20).length,
    wordforms: unit.wordForms.reduce((sum, wf) => {
      let c = 0;
      if (wf.noun.split('/')[0].trim() && wf.noun.split('/')[0].trim() !== '—') c++;
      if (wf.verb.split('/')[0].trim() && wf.verb.split('/')[0].trim() !== '—') c++;
      if (wf.adjective.split('/')[0].trim() && wf.adjective.split('/')[0].trim() !== '—') c++;
      return sum + c;
    }, 0),
    synant: unit.synAnts.reduce(
      (sum, s) => sum + (s.synonyms.length > 0 ? 1 : 0) + (s.opposites.length > 0 ? 1 : 0),
      0
    ),
    translation: unit.vocab.length * 2,
    context: unit.vocab.filter((v) => {
      const escaped = v.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i').test(v.exampleEn);
    }).length,
    affixes: (UNIT_PREFIX_OPPOSITES[unit.id] ?? []).length,
  };

  const order: ExamSectionId[] = [
    'grammar',
    'definitions',
    'verbs',
    'wordforms',
    'synant',
    'translation',
    'context',
    'affixes',
  ];

  const counts = new Map<ExamSectionId, number>();
  let total = 0;
  for (const id of order) {
    const take = Math.min(BASE_QUOTAS[id], caps[id]);
    counts.set(id, take);
    total += take;
  }

  let progressed = true;
  while (total < UNIT_EXAM_TOTAL && progressed) {
    progressed = false;
    for (const id of order) {
      if (total >= UNIT_EXAM_TOTAL) break;
      const current = counts.get(id) ?? 0;
      if (current < caps[id]) {
        counts.set(id, current + 1);
        total += 1;
        progressed = true;
      }
    }
  }

  return order.map((id) => ({
    id,
    label: EXAM_SECTIONS[id].label,
    count: counts.get(id) ?? 0,
  }));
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

export interface ExamReport {
  unitId: UnitId;
  unitTitle: string;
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
  weakSections: SectionResult[];
}

export function computeExamReport(
  unit: BacUnit,
  questions: ExamQuestion[],
  answers: Record<string, number>,
  durationSeconds: number,
  elapsedSeconds: number,
  timedOut: boolean
): ExamReport {
  const secMap = new Map<ExamSectionId, SectionResult>();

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
  }

  const sections = Array.from(secMap.values())
    .map((s) => ({
      ...s,
      percentage: Math.round((s.correct / Math.max(s.total, 1)) * 100),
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
    unitId: unit.id,
    unitTitle: unit.title,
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
    weakSections: sections.filter((s) => s.percentage < 65),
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
