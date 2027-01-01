import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  PlayCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { BacUnit, ExplanationMode, GrammarRule, ProgressState } from '../../types';
import { playAnswerSound } from '../../utils/feedbackEffects';
import { buildGrammarLesson } from '../../utils/grammarTasksGenerator';

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0];
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      videoId = parsed.searchParams.get('v') ?? '';
      if (!videoId && parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/embed/')[1]?.split('/')[0] ?? '';
      }
    }
    if (!/^[A-Za-z0-9_-]{6,}$/.test(videoId)) return null;
    return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
  } catch {
    return null;
  }
}

interface SummaryModuleProps {
  unit: BacUnit;
  explanationMode: ExplanationMode;
  progress: ProgressState;
  onRecordGrammarProgress: (ruleTitle: string, completed: number, correct: number) => void;
}

export function SummaryModule({
  unit,
  explanationMode,
  progress,
  onRecordGrammarProgress,
}: SummaryModuleProps) {
  const { summary } = unit;
  const showEn = explanationMode === 'en' || explanationMode === 'both';
  const showAr = explanationMode === 'ar' || explanationMode === 'both';

  const [activeRule, setActiveRule] = useState<GrammarRule | null>(null);
  const [taskSeed, setTaskSeed] = useState(1);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [page, setPage] = useState(0); // 10 tasks per page × 5 pages = 50 tasks

  const lesson = useMemo(() => {
    if (!activeRule) return null;
    return buildGrammarLesson(activeRule, unit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRule, unit.id, taskSeed]);

  const openRule = (rule: GrammarRule) => {
    setActiveRule(rule);
    setAnswers({});
    setPage(0);
    setTaskSeed((s) => s + 1);
    window.scrollTo({ top: 320, behavior: 'smooth' });
  };

  const handleSelectTaskAnswer = (taskIdx: number, optionIdx: number) => {
    if (!lesson || !activeRule || answers[taskIdx] !== undefined) return;
    playAnswerSound(lesson.tasks[taskIdx]?.correctIndex === optionIdx);
    const nextAnswers = { ...answers, [taskIdx]: optionIdx };
    setAnswers(nextAnswers);
    const completed = Object.keys(nextAnswers).length;
    const correct = Object.entries(nextAnswers).reduce((sum, [idx, opt]) => {
      return sum + (lesson.tasks[Number(idx)]?.correctIndex === opt ? 1 : 0);
    }, 0);
    onRecordGrammarProgress(activeRule.title, completed, correct);
  };

  const handleRetryTask = (taskIdx: number) => {
    if (!lesson || !activeRule || answers[taskIdx] === undefined) return;
    const nextAnswers = { ...answers };
    delete nextAnswers[taskIdx];
    setAnswers(nextAnswers);
    const completed = Object.keys(nextAnswers).length;
    const correct = Object.entries(nextAnswers).reduce((sum, [idx, opt]) => {
      return sum + (lesson.tasks[Number(idx)]?.correctIndex === opt ? 1 : 0);
    }, 0);
    onRecordGrammarProgress(activeRule.title, completed, correct);
  };

  // Dedicated Full Grammar Lesson & 50 Tasks Workspace
  if (activeRule && lesson) {
    const completedCount = Object.keys(answers).length;
    const correctCount = Object.entries(answers).reduce((sum, [idx, opt]) => {
      return sum + (lesson.tasks[Number(idx)]?.correctIndex === opt ? 1 : 0);
    }, 0);
    const embedUrl = activeRule.videoUrl ? getYouTubeEmbedUrl(activeRule.videoUrl) : null;
    const accuracy =
      completedCount > 0 ? Math.round((correctCount / completedCount) * 100) : 0;

    const pageSize = 10;
    const totalPages = Math.ceil(lesson.tasks.length / pageSize);
    const startIdx = page * pageSize;
    const pageTasks = lesson.tasks.slice(startIdx, startIdx + pageSize);

    return (
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setActiveRule(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--unit-accent-text)] hover:underline cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to {unit.title} Summary</span>
            </button>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50">
              {activeRule.title}
            </h2>
            <p className="font-mono text-xs text-[var(--unit-accent-text)]">
              {activeRule.pattern}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAnswers({});
              setPage(0);
              setTaskSeed((s) => s + 1);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[var(--unit-accent)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset &amp; Reshuffle 50 Tasks</span>
          </button>
        </div>

        {/* YouTube Video Lesson (when provided) */}
        {activeRule.videoUrl && embedUrl && (
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <PlayCircle className="h-5 w-5 text-[var(--unit-accent-text)] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--unit-accent-text)]">
                    Video Explanation
                  </p>
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {activeRule.videoTitle ?? activeRule.title}
                  </h3>
                </div>
              </div>
              <a
                href={activeRule.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[var(--unit-accent)] hover:text-[var(--unit-accent-text)] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open on YouTube</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="aspect-video w-full bg-slate-950">
              <iframe
                src={embedUrl}
                title={activeRule.videoTitle ?? activeRule.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          </section>
        )}

        {/* Full Grammar Explanation + Traps + Worked Examples */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
          <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
            Full Explanation &amp; Worked Examples
          </h3>
          {showEn && (
            <p className="text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
              {lesson.deepExplanationEn}
            </p>
          )}
          {showAr && (
            <p
              className="font-arabic text-base leading-loose text-slate-800 dark:text-slate-200 rounded-xl bg-[var(--unit-surface-tint)] border border-slate-200/80 dark:border-slate-700/80 p-4"
              dir="rtl"
            >
              {lesson.deepExplanationAr}
            </p>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Common BAC Exam Traps
            </p>
            <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
              {lesson.traps.map((trap, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="font-mono text-xs text-[var(--unit-accent-text)] pt-0.5 shrink-0">
                    0{i + 1}.
                  </span>
                  <span>{trap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Worked Examples
            </p>
            {activeRule.examples.map((ex) => (
              <div
                key={ex.en}
                className="rounded-lg bg-slate-50 dark:bg-slate-800/60 px-4 py-3 text-sm space-y-1"
              >
                <p className="font-medium text-slate-900 dark:text-slate-100">{ex.en}</p>
                {showAr && (
                  <p className="font-arabic text-xs text-slate-600 dark:text-slate-400" dir="rtl">
                    {ex.ar}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Live 50-Task Progress Bar */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              50 Practice Tasks — Live Score
            </span>
            <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
              Completed: <strong>{completedCount}/50</strong> · Correct:{' '}
              <strong>{correctCount}</strong> · Accuracy: <strong>{accuracy}%</strong>
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-[var(--unit-accent)] transition-all duration-300"
              style={{ width: `${(completedCount / 50) * 100}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPage(idx)}
                className={`rounded-md px-3 py-1 text-xs font-mono font-semibold tabular-nums cursor-pointer transition-colors ${
                  page === idx
                    ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Tasks {idx * pageSize + 1}–{idx * pageSize + pageSize}
              </button>
            ))}
          </div>
        </section>

        {/* Tasks List */}
        <div className="space-y-4">
          {pageTasks.map((task, localIdx) => {
            const globalIdx = startIdx + localIdx;
            const chosen = answers[globalIdx];
            const answered = chosen !== undefined;
            return (
              <div
                key={task.id}
                className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 ${
                  answered ? (chosen === task.correctIndex ? 'fx-correct' : 'fx-wrong') : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-slate-400 tabular-nums">
                      Task {globalIdx + 1} of 50 · {task.promptEn}
                    </p>
                    <p className="text-[15px] font-medium text-slate-900 dark:text-slate-100">
                      {task.sentence}
                    </p>
                  </div>
                  {answered && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                        chosen === task.correctIndex
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {chosen === task.correctIndex ? (
                        <>
                          <CheckCircle2 className="fx-icon-pop h-4 w-4" /> Right
                        </>
                      ) : (
                        <>
                          <XCircle className="fx-icon-pop h-4 w-4" /> Check
                        </>
                      )}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {task.options.map((opt, optIdx) => {
                    const isSelected = chosen === optIdx;
                    const isRight = task.correctIndex === optIdx;
                    let cls =
                      'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 hover:border-[var(--unit-accent)]';
                    if (answered && isRight) {
                      cls =
                        'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100';
                    } else if (answered && isSelected && !isRight) {
                      cls =
                        'border-rose-600 bg-rose-50 dark:bg-rose-950/60 text-rose-950 dark:text-rose-100';
                    }
                    return (
                      <button
                        key={`${opt}-${optIdx}`}
                        type="button"
                        disabled={answered}
                        onClick={() => handleSelectTaskAnswer(globalIdx, optIdx)}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold text-left transition-colors ${
                          answered ? 'cursor-default' : 'cursor-pointer'
                        } ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {answered && (
                  <div className="flex flex-wrap items-start justify-between gap-3 pt-1">
                    <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1 min-w-0 flex-1">
                      {showEn && <p>{task.explanationEn}</p>}
                      {showAr && (
                        <p className="font-arabic text-slate-700 dark:text-slate-300" dir="rtl">
                          {task.explanationAr}
                        </p>
                      )}
                    </div>
                    {chosen !== task.correctIndex && (
                      <button
                        type="button"
                        onClick={() => handleRetryTask(globalIdx)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Pagination Controls */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => {
              setPage((p) => p - 1);
              window.scrollTo({ top: 480, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Previous 10 Tasks
          </button>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            Page {page + 1} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page + 1 >= totalPages}
            onClick={() => {
              setPage((p) => p + 1);
              window.scrollTo({ top: 480, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--unit-accent)] px-4 py-2 text-xs font-semibold text-[var(--unit-accent-contrast)] disabled:opacity-40 cursor-pointer"
          >
            Next 10 Tasks
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Unit Overview */}
      <section className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-8">
        <div>
          <p className="text-xs font-semibold text-[var(--unit-accent-text)]">
            Complete Unit Summary
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50">
            {unit.title} — Study Guide
          </h2>
        </div>

        {showEn && (
          <p className="max-w-3xl text-base leading-relaxed text-slate-700 dark:text-slate-200">
            {summary.overviewEn}
          </p>
        )}
        {showAr && (
          <p
            className="max-w-3xl font-arabic text-base leading-loose text-slate-800 dark:text-slate-200 rounded-xl bg-[var(--unit-surface-tint)] border border-slate-200/80 dark:border-slate-800 p-4"
            dir="rtl"
          >
            {summary.overviewAr}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-3">
          {summary.keyThemes.map((theme, idx) => (
            <div
              key={theme.title}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2"
            >
              <p className="font-mono text-xs text-[var(--unit-accent-text)]">0{idx + 1}.</p>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {theme.title}
              </h3>
              {showEn && (
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {theme.detail}
                </p>
              )}
              {showAr && (
                <p
                  className="font-arabic text-sm text-slate-700 dark:text-slate-300 leading-relaxed"
                  dir="rtl"
                >
                  {theme.detailAr}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Core Grammar Points with "Study & 50 Tasks" Action */}
      <section className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-50">
              Essential Grammar Lessons
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Open any grammar point to read the full explanation, exam traps, examples, and 50 practice tasks.
            </p>
          </div>
        </div>
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {summary.grammarRules.map((rule) => {
            const ruleProg = progress.grammarProgress[unit.id]?.[rule.title];
            return (
              <div key={rule.title} className="p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {rule.title}
                    </h4>
                    <p className="font-mono text-xs text-[var(--unit-accent-text)]">
                      {rule.pattern}
                    </p>
                    {ruleProg && (
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        Progress: {ruleProg.completed}/50 tasks · Best accuracy {ruleProg.bestPercentage}%
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {rule.videoUrl && (
                      <button
                        type="button"
                        onClick={() => openRule(rule)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-[var(--unit-surface-tint)] px-3.5 py-2 text-xs font-semibold text-[var(--unit-accent-text)] hover:border-[var(--unit-accent)] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <PlayCircle className="h-3.5 w-3.5" />
                        <span>Video Lesson</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openRule(rule)}
                      className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[var(--unit-accent)] px-4 py-2 text-xs font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Study &amp; 50 Tasks</span>
                    </button>
                  </div>
                </div>
                {showEn && (
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {rule.explanationEn}
                  </p>
                )}
                {showAr && (
                  <p className="font-arabic text-sm text-slate-700 dark:text-slate-300" dir="rtl">
                    {rule.explanationAr}
                  </p>
                )}
                <div className="space-y-1.5 pt-1">
                  {rule.examples.map((ex) => (
                    <div
                      key={ex.en}
                      className="rounded-lg bg-slate-50 dark:bg-slate-800/60 px-4 py-2.5 text-sm space-y-1"
                    >
                      <p className="text-slate-900 dark:text-slate-100">{ex.en}</p>
                      {showAr && (
                        <p className="font-arabic text-xs text-slate-600 dark:text-slate-400" dir="rtl">
                          {ex.ar}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* BAC Essay Blueprint */}
      <section className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-8">
        <div>
          <p className="text-xs font-semibold text-[var(--unit-accent-text)]">
            Written Expression Blueprint
          </p>
          <h3 className="mt-1 font-display text-2xl font-semibold text-slate-900 dark:text-slate-50">
            Model Baccalaureate Essay
          </h3>
          <p className="mt-1 text-sm italic text-slate-600 dark:text-slate-400">
            Prompt: “{summary.essayBlueprint.prompt}”
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5 text-[15px] leading-relaxed text-slate-800 dark:text-slate-200">
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Introduction
            </p>
            <p>{summary.essayBlueprint.introduction}</p>
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Body Paragraph 1
            </p>
            <p>{summary.essayBlueprint.bodyOne}</p>
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Body Paragraph 2
            </p>
            <p>{summary.essayBlueprint.bodyTwo}</p>
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Conclusion
            </p>
            <p>{summary.essayBlueprint.conclusion}</p>
          </div>
        </div>
      </section>

      {/* Connectors & Exam Tips */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
            Useful Essay Connectors
          </h3>
          <dl className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            {summary.connectors.map((group) => (
              <div key={group.function} className="py-3 first:pt-0 last:pb-0">
                <dt className="text-xs font-semibold text-[var(--unit-accent-text)]">
                  {group.function}
                </dt>
                <dd className="mt-1 text-slate-700 dark:text-slate-300">
                  {group.words.join(' · ')}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
            BAC Exam Reminders
          </h3>
          <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {summary.examTips.map((tip, idx) => (
              <li key={idx} className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-[var(--unit-accent-text)] pt-0.5 shrink-0">
                  0{idx + 1}.
                </span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
