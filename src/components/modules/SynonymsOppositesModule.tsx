import { useMemo, useState } from 'react';
import { CheckCircle2, Search, Shuffle, XCircle } from 'lucide-react';
import { BacUnit, ExplanationMode } from '../../types';
import { getArabicPosLabel, matchesBilingualSearch } from '../../utils/arabicPos';

interface SynonymsOppositesModuleProps {
  unit: BacUnit;
  explanationMode: ExplanationMode;
}

export function SynonymsOppositesModule({
  unit,
  explanationMode,
}: SynonymsOppositesModuleProps) {
  const [search, setSearch] = useState('');
  const [drill, setDrill] = useState(false);
  const [pairIdx, setPairIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim();
    if (!q) return unit.synAnts;
    return unit.synAnts.filter(
      (item) =>
        matchesBilingualSearch(item.word, q) ||
        matchesBilingualSearch(item.meaningAr, q) ||
        (item.synonymsAr?.some((s) => matchesBilingualSearch(s, q)) ?? false) ||
        item.synonyms.some((s) => matchesBilingualSearch(s, q)) ||
        item.opposites.some((o) => matchesBilingualSearch(o, q))
    );
  }, [unit.synAnts, search]);

  const drillItems = useMemo(() => {
    const allChoices = unit.synAnts.flatMap((s) => [...s.synonyms, ...s.opposites]);
    return [...unit.synAnts]
      .sort(() => Math.random() - 0.5)
      .map((entry) => {
        const askOpposite = Math.random() > 0.5 && entry.opposites.length > 0;
        const correct = askOpposite ? entry.opposites[0] : entry.synonyms[0];
        const distractors = Array.from(
          new Set(allChoices.filter((w) => w.toLowerCase() !== correct.toLowerCase()))
        )
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);
        const options = [correct, ...distractors].sort(() => Math.random() - 0.5);
        return { entry, askOpposite, correct, options };
      });
  }, [unit.synAnts]);

  const active = drillItems[pairIdx % Math.max(drillItems.length, 1)];
  const showAr = explanationMode === 'ar' || explanationMode === 'both';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Synonyms &amp; Opposites
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Build flexible paraphrasing power for reading comprehension and BAC essays.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDrill((d) => !d);
            setPicked(null);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--unit-accent)] px-4 py-2 text-xs font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Shuffle className="h-3.5 w-3.5" />
          <span>{drill ? 'Back to Table' : 'Quick Match Drill'}</span>
        </button>
      </div>

      {drill && active ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Round {pairIdx + 1} of {drillItems.length} ·{' '}
            {active.askOpposite ? 'Find the Opposite' : 'Find the Synonym'}
          </p>
          <div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Choose the closest{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {active.askOpposite ? 'opposite (antonym)' : 'synonym'}
              </strong>{' '}
              for:
            </p>
            <p className="mt-2 font-display text-3xl font-semibold text-slate-900 dark:text-slate-50">
              {active.entry.word}
            </p>
            {showAr && (
              <p className="mt-1 font-arabic text-base text-[var(--unit-accent-text)]" dir="rtl">
                {active.entry.meaningAr}{' '}
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  ({getArabicPosLabel(active.entry.pos)})
                </span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {active.options.map((opt) => {
              const isSelected = picked === opt;
              const isCorrect = opt === active.correct;
              let style =
                'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:border-[var(--unit-accent)]';
              if (picked !== null && isCorrect) {
                style =
                  'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100';
              } else if (picked !== null && isSelected && !isCorrect) {
                style =
                  'border-rose-600 bg-rose-50 dark:bg-rose-950/60 text-rose-950 dark:text-rose-100';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => setPicked(opt)}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer ${style}`}
                >
                  <span>{opt}</span>
                  {picked !== null && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {picked !== null && isSelected && !isCorrect && (
                    <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                  )}
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div className="flex items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800 pt-4">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {active.askOpposite ? 'Opposites' : 'Synonyms'}:{' '}
                {(active.askOpposite ? active.entry.opposites : active.entry.synonyms).join(', ')}
              </p>
              <button
                type="button"
                onClick={() => {
                  setPairIdx((i) => i + 1);
                  setPicked(null);
                }}
                className="rounded-lg bg-[var(--unit-accent)] px-4 py-2 text-xs font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] cursor-pointer shrink-0"
              >
                Next Pair
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search synonym or opposite..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[var(--unit-accent)] focus:outline-none"
            />
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Key Term</th>
                  <th className="px-4 py-3">Synonyms (=)</th>
                  <th className="px-4 py-3">Opposites (≠)</th>
                  {showAr && <th className="px-4 py-3 text-right">Arabic</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {item.word}
                      </span>
                      <span className="ml-2 text-xs text-slate-400">{item.pos}</span>
                    </td>
                    <td className="px-4 py-3 text-emerald-800 dark:text-emerald-300">
                      {item.synonyms.join(', ')}
                    </td>
                    <td className="px-4 py-3 text-rose-800 dark:text-rose-300">
                      {item.opposites.join(', ')}
                    </td>
                    {showAr && (
                      <td className="px-4 py-3 text-right font-arabic text-sm text-slate-800 dark:text-slate-200" dir="rtl">
                        <div>
                          {item.meaningAr}{' '}
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            ({getArabicPosLabel(item.pos)})
                          </span>
                        </div>
                        {item.synonymsAr && item.synonymsAr.length > 0 && (
                          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            مُرَادِفَاتٌ: {item.synonymsAr.join('، ')}
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
