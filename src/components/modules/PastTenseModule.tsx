import { useMemo, useState } from 'react';
import { CheckCircle2, Search, Shuffle, Volume2, XCircle } from 'lucide-react';
import { BacUnit, ExplanationMode } from '../../types';
import { matchesBilingualSearch } from '../../utils/arabicPos';

interface PastTenseModuleProps {
  unit: BacUnit;
  explanationMode: ExplanationMode;
  onOpenSoundLab: () => void;
}

type VerbFilter = 'all' | 'irregular' | 'regular';

export function PastTenseModule({
  unit,
  explanationMode,
  onOpenSoundLab,
}: PastTenseModuleProps) {
  const [filter, setFilter] = useState<VerbFilter>('all');
  const [search, setSearch] = useState('');
  const [drillMode, setDrillMode] = useState(false);
  const [drillIndex, setDrillIndex] = useState(0);
  const [typedPast, setTypedPast] = useState('');
  const [checked, setChecked] = useState<'correct' | 'wrong' | null>(null);
  const [drillOrder, setDrillOrder] = useState<number[]>(() =>
    unit.verbs.map((_, i) => i).sort(() => Math.random() - 0.5)
  );

  const filteredVerbs = useMemo(() => {
    const q = search.trim();
    return unit.verbs.filter((v) => {
      if (filter === 'irregular' && v.regular) return false;
      if (filter === 'regular' && !v.regular) return false;
      if (!q) return true;
      return (
        matchesBilingualSearch(v.base, q) ||
        matchesBilingualSearch(v.past, q) ||
        matchesBilingualSearch(v.participle, q) ||
        matchesBilingualSearch(v.meaningAr, q) ||
        (v.synonymsAr?.some((s) => matchesBilingualSearch(s, q)) ?? false)
      );
    });
  }, [unit.verbs, filter, search]);

  const currentDrillVerb = unit.verbs[drillOrder[drillIndex % drillOrder.length]];
  const showAr = explanationMode === 'ar' || explanationMode === 'both';

  const startNewDrill = () => {
    setDrillOrder(unit.verbs.map((_, i) => i).sort(() => Math.random() - 0.5));
    setDrillIndex(0);
    setTypedPast('');
    setChecked(null);
    setDrillMode(true);
  };

  const checkTypedAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentDrillVerb) return;
    const validAnswers = currentDrillVerb.past
      .toLowerCase()
      .split('/')
      .map((s) => s.trim());
    const user = typedPast.trim().toLowerCase();
    setChecked(validAnswers.includes(user) ? 'correct' : 'wrong');
  };

  const irregularCount = unit.verbs.filter((v) => !v.regular).length;
  const regularCount = unit.verbs.length - irregularCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Past Tense of Verbs ({unit.verbs.length} verbs)
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {regularCount} regular · {irregularCount} irregular verbs with V1, V2, V3 forms and context sentences.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenSoundLab}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[var(--unit-accent)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Final -ed in Sound Lab</span>
            </button>
            <button
              type="button"
              onClick={() => (drillMode ? setDrillMode(false) : startNewDrill())}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--unit-accent)] px-4 py-2 text-xs font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>{drillMode ? 'Back to Verb Table' : 'Practice Typing Drill'}</span>
            </button>
          </div>
        </div>
      </div>

      {drillMode && currentDrillVerb ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
            Verb {drillIndex + 1} of {unit.verbs.length} ·{' '}
            {currentDrillVerb.regular ? 'Regular verb' : 'Irregular verb'}
          </p>
          <div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Type the Past Simple (V2) form of:
            </p>
            <p className="mt-1 font-display text-3xl font-semibold text-slate-900 dark:text-slate-50">
              to {currentDrillVerb.base}
            </p>
            {showAr && (
              <p className="mt-1 font-arabic text-base text-[var(--unit-accent-text)]" dir="rtl">
                {currentDrillVerb.meaningAr}{' '}
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  ({currentDrillVerb.regular ? 'فِعْلٌ مُنْتَظَمٌ' : 'فِعْلٌ شَاذٌّ'})
                </span>
              </p>
            )}
          </div>

          <form onSubmit={checkTypedAnswer} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={typedPast}
              onChange={(e) => setTypedPast(e.target.value)}
              disabled={checked !== null}
              placeholder="Write past simple form..."
              className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-[var(--unit-accent)] focus:outline-none"
            />
            {checked === null ? (
              <button
                type="submit"
                className="rounded-lg bg-[var(--unit-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] cursor-pointer"
              >
                Check
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDrillIndex((i) => (i + 1) % drillOrder.length);
                  setTypedPast('');
                  setChecked(null);
                }}
                className="rounded-lg bg-[var(--unit-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] cursor-pointer"
              >
                Next Verb
              </button>
            )}
          </form>

          {checked !== null && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[var(--unit-surface-tint)] p-4 space-y-1.5 text-sm">
              <div className="flex items-center gap-2 font-semibold">
                {checked === 'correct' ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-800 dark:text-emerald-300">Correct!</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    <span className="text-rose-800 dark:text-rose-300">
                      Answer: {currentDrillVerb.past}
                    </span>
                  </>
                )}
              </div>
              <p className="font-mono text-xs text-slate-600 dark:text-slate-300">
                {currentDrillVerb.base} / {currentDrillVerb.past} / {currentDrillVerb.participle}
              </p>
              <p className="text-xs italic text-slate-600 dark:text-slate-400">
                “{currentDrillVerb.exampleEn}”
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter verbs..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[var(--unit-accent)] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${unit.verbs.length})` },
                  { id: 'irregular', label: `Irregular (${irregularCount})` },
                  { id: 'regular', label: `Regular (${regularCount})` },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    filter === item.id
                      ? 'bg-[var(--unit-accent-soft)] text-[var(--unit-accent-text)]'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Base (V1)</th>
                  <th className="px-4 py-3">Past Simple (V2)</th>
                  <th className="px-4 py-3">Past Participle (V3)</th>
                  <th className="px-4 py-3">Type</th>
                  {showAr && <th className="px-4 py-3 text-right">Arabic</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredVerbs.map((verb) => (
                  <tr key={verb.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                      {verb.base}
                      <p className="mt-0.5 text-xs font-normal text-slate-500 dark:text-slate-400 max-w-xs">
                        {verb.exampleEn}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm font-medium text-[var(--unit-accent-text)]">
                      {verb.past}
                    </td>
                    <td className="px-4 py-3 font-mono text-sm text-slate-700 dark:text-slate-300">
                      {verb.participle}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {verb.regular ? 'Regular' : 'Irregular'}
                    </td>
                    {showAr && (
                      <td className="px-4 py-3 text-right font-arabic text-sm text-slate-800 dark:text-slate-200" dir="rtl">
                        <div>{verb.meaningAr}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {verb.regular ? 'فِعْلٌ مُنْتَظَمٌ' : 'فِعْلٌ شَاذٌّ'}
                        </div>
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
