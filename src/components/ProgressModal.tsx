import { RotateCcw, X } from 'lucide-react';
import { BAC_UNITS } from '../data';
import { SOUND_TOPICS } from '../data/soundLabData';
import { ProgressState, UnitId } from '../types';

interface ProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  progress: ProgressState;
  onResetProgress: () => void;
  onJumpToUnit: (unitId: UnitId) => void;
  onJumpToSoundLab: () => void;
}

export function ProgressModal({
  isOpen,
  onClose,
  progress,
  onResetProgress,
  onJumpToUnit,
  onJumpToSoundLab,
}: ProgressModalProps) {
  if (!isOpen) return null;

  const totalAttempts = progress.attempts.length;
  const averageScore =
    totalAttempts > 0
      ? Math.round(
          progress.attempts.reduce((sum, a) => sum + a.percentage, 0) / totalAttempts
        )
      : 0;
  const totalMastered = Object.values(progress.masteredWords).reduce(
    (sum, list) => sum + list.length,
    0
  );
  const totalWords = BAC_UNITS.reduce((sum, u) => sum + u.vocab.length, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="progress-dialog-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-8 text-slate-900 dark:text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h2 id="progress-dialog-title" className="font-display text-2xl font-semibold">
              Mastery Dashboard
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Combined progress across definitions, definition game %, quizzes, grammar 50-task sets, and Sound Lab.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close progress panel"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Summary KPIs */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Quizzes Taken</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{totalAttempts}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Quiz Average</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{averageScore}%</p>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Words Learned</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
              {totalMastered} / {totalWords}
            </p>
          </div>
        </div>

        {/* Per-Unit Mastery Breakdown */}
        <div className="mt-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Unit Mastery (%)
          </h3>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
            {BAC_UNITS.map((unit) => {
              const mastered = progress.masteredWords[unit.id]?.length ?? 0;
              const wordsPct = Math.round((mastered / Math.max(unit.vocab.length, 1)) * 100);
              const defEntries = Object.values(progress.definitionScores[unit.id] ?? {});
              const defAvg =
                defEntries.length > 0
                  ? Math.round(
                      defEntries.reduce((s, e) => s + e.bestAccuracy, 0) / defEntries.length
                    )
                  : 0;
              const unitAttempts = progress.attempts.filter((a) => a.unitId === unit.id);
              const bestQuiz =
                unitAttempts.length > 0
                  ? Math.max(...unitAttempts.map((a) => a.percentage))
                  : 0;
              const gramMap = progress.grammarProgress[unit.id] ?? {};
              const gramDone = Object.values(gramMap).reduce((s, g) => s + g.completed, 0);
              const gramTotal = Math.max(unit.summary.grammarRules.length * 50, 1);
              const gramPct = Math.min(100, Math.round((gramDone / gramTotal) * 100));
              const speakPct =
                progress.soundScores[`read_aloud_${unit.id}`]?.bestPercentage ?? 0;

              const overall = Math.round(
                wordsPct * 0.25 +
                  defAvg * 0.2 +
                  bestQuiz * 0.2 +
                  gramPct * 0.15 +
                  speakPct * 0.2
              );

              return (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => {
                    onJumpToUnit(unit.id);
                    onClose();
                  }}
                  className="flex flex-col sm:flex-row w-full sm:items-center justify-between gap-2.5 sm:gap-4 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{unit.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Words {wordsPct}% · Def {defAvg}% · Quiz {bestQuiz}% · Grammar {gramPct}% · Read Aloud {speakPct}%
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs font-semibold tabular-nums w-9">
                      {overall}%
                    </span>
                    <div className="flex-1 sm:flex-none sm:w-20">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className="h-full bg-[var(--unit-accent)] transition-all"
                          style={{ width: `${overall}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sound Lab Progress */}
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Sound Lab (Independent Phonetics)
            </h3>
            <button
              type="button"
              onClick={() => {
                onJumpToSoundLab();
                onClose();
              }}
              className="text-xs font-semibold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
            >
              Open Sound Lab
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs">
            {SOUND_TOPICS.map((t) => {
              const score = progress.soundScores[t.id]?.bestPercentage;
              return (
                <div
                  key={t.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center justify-between gap-2"
                >
                  <span className="truncate font-medium">{t.title.replace(' Pronunciation', '')}</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                    {score !== undefined ? `${score}%` : '—'}
                  </span>
                </div>
              );
            })}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center justify-between gap-2">
              <span className="truncate font-medium">Read Aloud Test</span>
              <span className="font-mono font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                {progress.soundScores['read_aloud']?.bestPercentage !== undefined
                  ? `${progress.soundScores['read_aloud'].bestPercentage}%`
                  : '—'}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-4">
          <button
            type="button"
            onClick={onResetProgress}
            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset saved progress</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[var(--unit-accent)] px-4 py-2 text-xs font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
