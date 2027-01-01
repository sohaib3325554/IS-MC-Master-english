import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Grid3X3,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import { ExplanationMode } from '../types';
import {
  computeExamReport,
  EXAM_DURATION_OPTIONS,
  ExamQuestion,
  ExamReport,
  formatExamTime,
  FULL_EXAM_TOTAL,
  generateFullExam,
  showExamArabic,
  showExamEnglish,
} from '../utils/fullExamGenerator';
import { isArabicText } from '../utils/writtenAnswerChecker';

interface FullExamViewProps {
  explanationMode: ExplanationMode;
  onBackToUnits: () => void;
}

type ExamPhase = 'setup' | 'active' | 'finished';
type ReviewFilter = 'wrong' | 'unanswered' | 'all';

export function FullExamView({ explanationMode, onBackToUnits }: FullExamViewProps) {
  const [phase, setPhase] = useState<ExamPhase>('setup');
  const [selectedDuration, setSelectedDuration] = useState<number>(60 * 60); // default 1 hour
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(60 * 60);
  const [showNavigator, setShowNavigator] = useState<boolean>(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState<boolean>(false);
  const [report, setReport] = useState<ExamReport | null>(null);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('wrong');
  const answersRef = useRef<Record<string, number>>({});
  const questionsRef = useRef<ExamQuestion[]>([]);
  const durationRef = useRef<number>(60 * 60);
  const startTimeRef = useRef<number>(0);
  const finishedOnceRef = useRef<boolean>(false);

  const showEn = showExamEnglish(explanationMode);
  const showAr = showExamArabic(explanationMode);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    questionsRef.current = questions;
  }, [questions]);

  const finishExam = (timedOut: boolean) => {
    if (finishedOnceRef.current) return;
    finishedOnceRef.current = true;
    const elapsed = Math.max(
      1,
      Math.round((Date.now() - startTimeRef.current) / 1000)
    );
    const computed = computeExamReport(
      questionsRef.current,
      answersRef.current,
      durationRef.current,
      timedOut ? durationRef.current : elapsed,
      timedOut
    );
    setReport(computed);
    setShowSubmitConfirm(false);
    setShowNavigator(false);
    setPhase('finished');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (phase !== 'active') return;
    const interval = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
      const nextRemaining = Math.max(0, durationRef.current - elapsed);
      setRemainingSeconds(nextRemaining);
      if (nextRemaining <= 0) {
        window.clearInterval(interval);
        finishExam(true);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase]);

  const handleStartExam = () => {
    const generated = generateFullExam();
    questionsRef.current = generated;
    answersRef.current = {};
    durationRef.current = selectedDuration;
    startTimeRef.current = Date.now();
    finishedOnceRef.current = false;

    setQuestions(generated);
    setAnswers({});
    setCurrentIndex(0);
    setRemainingSeconds(selectedDuration);
    setReport(null);
    setShowNavigator(false);
    setShowSubmitConfirm(false);
    setReviewFilter('wrong');
    setPhase('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    // Strictly neutral: no right/wrong check, no sound effect, no feedback until end of exam
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: optionIndex };
      answersRef.current = next;
      return next;
    });
  };

  const answeredCount = Object.keys(answers).length;
  const currentQuestion = questions[currentIndex];
  const isLowTime = remainingSeconds <= 5 * 60 && remainingSeconds > 60;
  const isCriticalTime = remainingSeconds <= 60;

  const filteredReviewItems = useMemo(() => {
    if (phase !== 'finished') return [];
    return questions
      .map((q, idx) => ({
        question: q,
        index: idx,
        picked: answers[q.id],
        isAnswered: answers[q.id] !== undefined,
        isCorrect: answers[q.id] === q.correctIndex,
      }))
      .filter((item) => {
        if (reviewFilter === 'wrong') return item.isAnswered && !item.isCorrect;
        if (reviewFilter === 'unanswered') return !item.isAnswered;
        return true;
      });
  }, [answers, phase, questions, reviewFilter]);

  // Phase 1: Exam Setup
  if (phase === 'setup') {
    return (
      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-20 space-y-8">
        <button
          type="button"
          onClick={onBackToUnits}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--unit-accent-text)] hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Units</span>
        </button>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 space-y-7">
          <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--unit-accent-text)]">
              Comprehensive Mock Exam · 3AS Scientific Stream
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50">
              200-Question Full Test
            </h1>
            {showEn && (
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                A complete timed exam covering all 4 scientific units, grammar lessons, definitions,
                past tense verbs, word forms, synonyms &amp; opposites, translation, gap fill,
                prefix &amp; suffix, and sound rules.
              </p>
            )}
            {showAr && (
              <p
                className="font-arabic text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed"
                dir="rtl"
              >
                امتحان شامل من 200 سؤال يجمع كل الوحدات العلمية والقواعد والمفردات والأفعال والسوابق واللواحق والنطق. لا تظهر الإجابات الصحيحة إلا في النهاية مع العلامة من 20 وتحليل نقاط الضعف.
              </p>
            )}
          </div>

          {/* Exam Blueprint */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            {[
              { label: 'Grammar', count: '44Q' },
              { label: 'Definitions', count: '28Q' },
              { label: 'Past Tense Verbs', count: '24Q' },
              { label: 'Word Forms', count: '24Q' },
              { label: 'Synonyms & Opposites', count: '20Q' },
              { label: 'Translation EN↔AR', count: '20Q' },
              { label: 'Gap Fill (Context)', count: '16Q' },
              { label: 'Prefix & Suffix', count: '12Q' },
              { label: 'Sound Rules', count: '12Q' },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5"
              >
                <span className="font-medium text-slate-700 dark:text-slate-200">{item.label}</span>
                <span className="font-mono font-semibold text-[var(--unit-accent-text)]">
                  {item.count}
                </span>
              </div>
            ))}
          </div>

          {/* Timer Selection */}
          <div className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Choose your exam timer
              </h2>
              {showAr && (
                <p className="font-arabic text-xs text-slate-500 dark:text-slate-400" dir="rtl">
                  اختر المدة الزمنية المناسبة لك قبل بدء الامتحان
                </p>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {EXAM_DURATION_OPTIONS.map((opt) => {
                const active = selectedDuration === opt.seconds;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedDuration(opt.seconds)}
                    className={`rounded-xl border px-4 py-4 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--unit-accent)] bg-[var(--unit-accent-tint)] text-slate-900 dark:text-slate-50'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-display text-xl font-semibold">
                      <Clock className="h-4 w-4 text-[var(--unit-accent-text)] shrink-0" />
                      <span>{opt.label}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {opt.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rules */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[var(--unit-surface-tint)] p-4 sm:p-5 space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            <p className="font-semibold text-slate-900 dark:text-slate-100">Exam Rules</p>
            <ul className="space-y-1 list-disc pl-5">
              <li>No right/wrong feedback is shown while taking the exam.</li>
              <li>No retry button — once submitted (or when time runs out), your final mark is locked.</li>
              <li>At the end, you get your mark out of 20, percentage, and a clear report showing where your weak areas are.</li>
            </ul>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={handleStartExam}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--unit-accent)] px-7 py-3 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] transition-colors cursor-pointer"
            >
              <span>Start {FULL_EXAM_TOTAL}-Question Exam</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </main>
    );
  }

  // Phase 2: Active Timed Exam (Strictly neutral — NO right/wrong, NO retry!)
  if (phase === 'active' && currentQuestion) {
    const unansweredCount = questions.length - answeredCount;
    return (
      <main className="mx-auto max-w-4xl px-3 sm:px-6 lg:px-8 py-5 sm:py-8 pb-20 space-y-5">
        {/* Sticky Timer & Progress Header */}
        <div className="sticky top-16 z-30 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-3 sm:px-5 sm:py-3.5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm">
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                Q {currentIndex + 1} / {questions.length}
              </span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Answered: {answeredCount}
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-semibold tabular-nums ${
                  isCriticalTime
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 animate-pulse'
                    : isLowTime
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                }`}
                aria-label="Time remaining"
              >
                <Clock className="h-4 w-4 shrink-0" />
                <span>{formatExamTime(remainingSeconds)}</span>
              </div>

              <button
                type="button"
                onClick={() => setShowNavigator((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-slate-300 cursor-pointer"
              >
                <Grid3X3 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Questions</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSubmitConfirm(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Submit</span>
              </button>
            </div>
          </div>

          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-[var(--unit-accent)] transition-all duration-200"
              style={{ width: `${(answeredCount / Math.max(questions.length, 1)) * 100}%` }}
            />
          </div>
        </div>

        {/* Question Navigator Grid (strictly Answered / Unanswered — no right/wrong) */}
        {showNavigator && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Jump to question ({answeredCount} answered · {unansweredCount} remaining)
              </p>
              <button
                type="button"
                onClick={() => setShowNavigator(false)}
                className="rounded-md p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                aria-label="Close navigator"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-10 sm:grid-cols-20 gap-1 max-h-60 overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isDone = answers[q.id] !== undefined;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setShowNavigator(false);
                    }}
                    className={`h-7 rounded text-[11px] font-mono font-semibold tabular-nums cursor-pointer transition-colors ${
                      isCurrent
                        ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                        : isDone
                        ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Question Card */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-[var(--unit-accent-text)]">
              {currentQuestion.sectionLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>{currentQuestion.unitTitle}</span>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {currentQuestion.promptEn}
            </p>
            {currentQuestion.promptHighlight && (
              <p className="font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-50 leading-snug break-words">
                {currentQuestion.promptHighlight}
              </p>
            )}
            {explanationMode === 'ar' && currentQuestion.promptAr && (
              <p className="font-arabic text-base text-[var(--unit-accent-text)]" dir="rtl">
                {currentQuestion.promptAr}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = answers[currentQuestion.id] === idx;
              const isArOpt = isArabicText(opt);
              return (
                <button
                  key={`${currentQuestion.id}-${idx}`}
                  type="button"
                  onClick={() => handleSelectOption(currentQuestion.id, idx)}
                  className={`flex min-h-[52px] items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--unit-accent)] bg-[var(--unit-accent-tint)] text-slate-900 dark:text-slate-50 ring-1 ring-[var(--unit-accent)]'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 hover:border-slate-400 dark:hover:border-slate-500'
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-xs shrink-0 ${
                      isSelected
                        ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)] font-semibold'
                        : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span
                    className={`break-words ${isArOpt ? 'font-arabic text-base' : ''}`}
                    dir={isArOpt ? 'rtl' : 'ltr'}
                  >
                    {opt}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            <span className="text-xs text-slate-500 dark:text-slate-400">
              {answers[currentQuestion.id] !== undefined ? 'Answer saved' : 'Select an answer'}
            </span>

            {currentIndex + 1 < questions.length ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--unit-accent)] px-5 py-2 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(true)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-5 py-2 text-sm font-semibold text-white dark:text-slate-900 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>Finish &amp; See Mark</span>
              </button>
            )}
          </div>
        </section>

        {/* Submit Confirmation Modal */}
        {showSubmitConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
                Submit Exam Now?
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                You answered <strong>{answeredCount}</strong> out of{' '}
                <strong>{questions.length}</strong> questions
                {unansweredCount > 0 ? ` (${unansweredCount} unanswered will count as wrong).` : '.'}
                {' '}Once submitted, your mark and weak-area report will be revealed. There is no retry.
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirm(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Keep Working
                </button>
                <button
                  type="button"
                  onClick={() => finishExam(false)}
                  className="rounded-lg bg-[var(--unit-accent)] px-5 py-2 text-xs font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] cursor-pointer"
                >
                  Submit &amp; Get Mark
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  // Phase 3: Final Mark & Issue Diagnostic Report (NO retry button!)
  if (phase === 'finished' && report) {
    const passed = report.markOutOf20 >= 10;
    const prioritySections =
      report.weakSections.length > 0 ? report.weakSections : report.sections.slice(0, 2);

    return (
      <main className="mx-auto max-w-5xl px-3 sm:px-6 lg:px-8 py-6 sm:py-10 pb-20 space-y-6 sm:space-y-8">
        {/* Final Mark Hero Card */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 border-b border-slate-200 dark:border-slate-800 pb-6">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--unit-accent-text)]">
                {report.timedOut ? 'Time Ended · Final Result' : 'Exam Complete · Final Result'}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50">
                {report.gradeLabel}
              </h1>
              {showAr && (
                <p className="font-arabic text-base text-slate-600 dark:text-slate-300" dir="rtl">
                  {report.gradeLabelAr}
                </p>
              )}
            </div>

            <div className="text-left sm:text-right">
              <p
                className={`font-mono text-4xl sm:text-5xl font-bold tabular-nums ${
                  passed
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {report.markOutOf20.toFixed(2)}
                <span className="text-xl text-slate-400 font-normal"> / 20</span>
              </p>
              <p className="mt-1 font-mono text-sm text-slate-600 dark:text-slate-400 tabular-nums">
                {report.correct} / {report.total} correct ({report.percentage}%)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 p-3.5">
              <p className="text-emerald-800 dark:text-emerald-300">Correct</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {report.correct}
              </p>
            </div>
            <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-800/50 p-3.5">
              <p className="text-rose-800 dark:text-rose-300">Wrong</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-rose-700 dark:text-rose-400">
                {report.wrong}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5">
              <p className="text-slate-600 dark:text-slate-400">Unanswered</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {report.unanswered}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5">
              <p className="text-slate-600 dark:text-slate-400">Time Used</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatExamTime(report.elapsedSeconds)}
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onBackToUnits}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--unit-accent)] px-5 py-2 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Study Hub</span>
            </button>
          </div>
        </section>

        {/* Where Your Issues Are (Diagnostic Panel) */}
        <section className="rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/20 p-5 sm:p-7 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
                {report.weakSections.length > 0
                  ? 'Where Your Issues Are — Priority Areas to Revise'
                  : 'Strong Performance — Smallest Margins to Improve'}
              </h2>
              {showAr && (
                <p className="font-arabic text-sm text-slate-700 dark:text-slate-300" dir="rtl">
                  {report.weakSections.length > 0
                    ? 'هذه هي المحاور التي أخطأت فيها أكثر وتحتاج إلى مراجعة قبل البكالوريا:'
                    : 'أداء ممتاز! هذه أقل محورين نتيجة ويمكنك تحسينهما للوصول إلى العلامة الكاملة:'}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {prioritySections.map((sec) => (
              <div
                key={sec.id}
                className="rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-white dark:bg-slate-900 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                    {sec.label}
                  </span>
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      sec.percentage < 50
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {sec.percentage}% ({sec.wrong + sec.unanswered} missed)
                  </span>
                </div>
                {showEn && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {sec.adviceEn}
                  </p>
                )}
                {showAr && (
                  <p
                    className="font-arabic text-xs text-slate-700 dark:text-slate-300 leading-relaxed"
                    dir="rtl"
                  >
                    {sec.adviceAr}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Breakdown by Topic & Unit */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Results by Topic (Weakest First)
            </h3>
            <div className="space-y-3">
              {report.sections.map((sec) => (
                <div key={sec.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {sec.label}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {sec.correct}/{sec.total} ({sec.percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full ${
                        sec.percentage >= 75
                          ? 'bg-emerald-600'
                          : sec.percentage >= 50
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${sec.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Results by Unit (Weakest First)
            </h3>
            <div className="space-y-3">
              {report.units.map((u) => (
                <div key={u.unitId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {u.title}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {u.correct}/{u.total} ({u.percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full ${
                        u.percentage >= 75
                          ? 'bg-emerald-600'
                          : u.percentage >= 50
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${u.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Full Answer Review (NO Retry button!) */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
              Answer Sheet Review
            </h3>
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-1">
              {(
                [
                  { id: 'wrong', label: `Wrong (${report.wrong})` },
                  { id: 'unanswered', label: `Blank (${report.unanswered})` },
                  { id: 'all', label: `All (${report.total})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReviewFilter(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    reviewFilter === tab.id
                      ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredReviewItems.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Nothing in this filter.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
              {filteredReviewItems.map((item) => {
                const q = item.question;
                const correctText = q.options[q.correctIndex];
                const userText = item.picked !== undefined ? q.options[item.picked] : '(unanswered)';
                return (
                  <div key={q.id} className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-words min-w-0">
                        <span className="font-mono text-xs text-slate-400 mr-2 tabular-nums">
                          {item.index + 1}.
                        </span>
                        {q.promptHighlight ?? q.promptEn}
                        <span className="ml-2 text-[11px] font-medium text-slate-400">
                          {q.sectionLabel} · {q.unitTitle}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                          item.isCorrect
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {item.isCorrect ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" /> Right
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4" /> {item.isAnswered ? 'Wrong' : 'Blank'}
                          </>
                        )}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Correct answer:{' '}
                      <strong className="text-slate-900 dark:text-slate-100">{correctText}</strong>
                      {!item.isCorrect && (
                        <>
                          {' · '}Your answer:{' '}
                          <span className="text-rose-700 dark:text-rose-400">{userText}</span>
                        </>
                      )}
                    </p>
                    {showEn && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">{q.explanationEn}</p>
                    )}
                    {showAr && (
                      <p className="font-arabic text-xs text-slate-700 dark:text-slate-300" dir="rtl">
                        {q.explanationAr}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    );
  }

  return null;
}
