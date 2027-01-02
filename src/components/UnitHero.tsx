import { useState } from 'react';
import { BookOpen, ClipboardCheck, Shuffle } from 'lucide-react';
import { BacUnit, ExplanationMode } from '../types';
import { UnitLexicalStats } from '../data';

interface UnitHeroProps {
  unit: BacUnit;
  stats: UnitLexicalStats;
  explanationMode: ExplanationMode;
  onChangeExplanationMode: (mode: ExplanationMode) => void;
  onStartQuiz: () => void;
  onStartExam: () => void;
  onOpenSummary: () => void;
  masteredCount: number;
}

export function UnitHero({
  unit,
  stats,
  explanationMode,
  onChangeExplanationMode,
  onStartQuiz,
  onStartExam,
  onOpenSummary,
  masteredCount,
}: UnitHeroProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      aria-label={`${unit.title} overview`}
      className="mx-auto max-w-6xl xl:max-w-7xl px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6"
    >
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-white">
        {/* Background generated photo with resilient fallback gradient */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(135deg, var(--unit-gradient-from) 0%, var(--unit-gradient-to) 100%)',
          }}
        >
          {!imgFailed && (
            <img
              key={unit.heroImage}
              src={unit.heroImage}
              alt={`${unit.title} visual illustration`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover object-center opacity-55"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-slate-950/35" />
        </div>

        {/* Hero Foreground */}
        <div className="relative z-10 flex flex-col justify-between gap-5 sm:gap-6 p-5 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-200">
              <span>Unit {unit.order} of 4</span>
              <span aria-hidden="true">·</span>
              <span>{unit.streams}</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">{unit.themeLabel} Theme</span>
            </div>

            {/* Explanation Language Segmented Control */}
            <div
              role="group"
              aria-label="Explanation language"
              className="inline-flex w-full sm:w-auto items-center gap-1 rounded-lg bg-slate-950/65 p-1 backdrop-blur-sm border border-white/15"
            >
              {([
                { id: 'en', label: 'English' },
                { id: 'both', label: 'EN + AR' },
                { id: 'ar', label: 'Arabic' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeExplanationMode(opt.id)}
                  className={`flex-1 sm:flex-none min-h-[34px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    explanationMode === opt.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-w-3xl space-y-2 sm:space-y-2.5">
            <h1 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-tight tracking-tight text-white">
              {unit.title}
            </h1>
            <p className="font-arabic text-base sm:text-xl font-medium text-slate-100/95" dir="rtl">
              {unit.titleAr}
            </p>
            <p className="text-xs sm:text-base text-slate-200/90 max-w-2xl leading-relaxed">
              {unit.subtitle}. Randomized B2 drills refreshed on every session with English explanations and optional Arabic translation.
            </p>
          </div>

          <div className="flex flex-col gap-4 sm:gap-5 md:flex-row md:items-end md:justify-between border-t border-white/15 pt-4 sm:pt-5">
            {/* Real computed lexical metrics */}
            <dl className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-200">
              <div>
                <dt className="sr-only">Total study words</dt>
                <dd className="tabular-nums">
                  <strong className="font-mono text-sm text-white">{stats.totalStudyWords.toLocaleString()}</strong>{' '}
                  <span className="text-slate-300">context words</span>
                </dd>
              </div>
              <div>
                <dt className="sr-only">Key entries</dt>
                <dd className="tabular-nums">
                  <strong className="font-mono text-sm text-white">{stats.headwords}</strong>{' '}
                  <span className="text-slate-300">B2 definitions</span>
                </dd>
              </div>
              <div>
                <dt className="sr-only">Verbs</dt>
                <dd className="tabular-nums">
                  <strong className="font-mono text-sm text-white">{stats.verbs}</strong>{' '}
                  <span className="text-slate-300">verbs</span>
                </dd>
              </div>
              <div>
                <dt className="sr-only">Mastered</dt>
                <dd className="tabular-nums">
                  <strong className="font-mono text-sm text-white">{masteredCount}/{stats.headwords}</strong>{' '}
                  <span className="text-slate-300">mastered</span>
                </dd>
              </div>
            </dl>

            {/* Primary CTA + Secondary Actions */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={onStartQuiz}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--unit-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Shuffle className="h-4 w-4" />
                <span>Start Quiz</span>
              </button>
              <button
                type="button"
                onClick={onStartExam}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--unit-accent-border)] bg-[var(--unit-accent-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--unit-accent-text)] hover:brightness-95 dark:border-slate-600/80 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-700/90 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white backdrop-blur-sm"
              >
                <ClipboardCheck className="h-4 w-4 text-[var(--unit-accent-text)]" />
                <span>Unit Test (200Q)</span>
              </button>
              <button
                type="button"
                onClick={onOpenSummary}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <BookOpen className="h-4 w-4" />
                <span>Unit Summary</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
