import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lightbulb,
  PenLine,
  RotateCcw,
  Search,
  Shuffle,
  XCircle,
} from 'lucide-react';
import {
  AffixBreakdownEntry,
  BacUnit,
  ExplanationMode,
  PrefixOppositeEntry,
} from '../../types';
import {
  PREFIX_RULES_GUIDE,
  UNIT_AFFIX_BREAKDOWNS,
  UNIT_PREFIX_OPPOSITES,
} from '../../data/affixesData';
import { playAnswerSound } from '../../utils/feedbackEffects';
import { getArabicPosLabel, matchesBilingualSearch } from '../../utils/arabicPos';

interface AffixesModuleProps {
  unit: BacUnit;
  explanationMode: ExplanationMode;
}

type AffixView = 'opposites' | 'breakdown' | 'practice';
type PracticeType = 'opposite' | 'split';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cleanPart(val: string): string {
  const trimmed = val.trim().toLowerCase();
  if (trimmed === '-' || trimmed === '—' || trimmed === '/' || trimmed === 'none') {
    return '';
  }
  return trimmed.replace(/^-+|-+$/g, '').replace(/\s+/g, '');
}

export function AffixesModule({ unit, explanationMode }: AffixesModuleProps) {
  const oppositesList = UNIT_PREFIX_OPPOSITES[unit.id] ?? [];
  const breakdownList = UNIT_AFFIX_BREAKDOWNS[unit.id] ?? [];

  const showEn = explanationMode === 'en' || explanationMode === 'both';
  const showAr = explanationMode === 'ar' || explanationMode === 'both';

  const [view, setView] = useState<AffixView>('opposites');
  const [search, setSearch] = useState('');
  const [prefixFilter, setPrefixFilter] = useState<string>('all');
  const [showGuide, setShowGuide] = useState(true);
  const [hideBreakdownAnswers, setHideBreakdownAnswers] = useState(false);
  const [revealedRows, setRevealedRows] = useState<string[]>([]);

  // Practice state
  const [practiceType, setPracticeType] = useState<PracticeType>('opposite');
  const [practiceSeed, setPracticeSeed] = useState(1);
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [oppInput, setOppInput] = useState('');
  const [prefixInput, setPrefixInput] = useState('');
  const [rootInput, setRootInput] = useState('');
  const [suffixInput, setSuffixInput] = useState('');
  const [checked, setChecked] = useState<{ isCorrect: boolean; revealed?: boolean } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [score, setScore] = useState(0);
  const [attempted, setAttempted] = useState(0);

  const availablePrefixes = useMemo(() => {
    const set = new Set<string>(oppositesList.map((item) => item.prefix));
    return Array.from(set).sort();
  }, [oppositesList]);

  const filteredOpposites = useMemo(() => {
    const q = search.trim();
    return oppositesList.filter((item) => {
      if (prefixFilter !== 'all' && item.prefix !== prefixFilter) return false;
      if (!q) return true;
      return (
        matchesBilingualSearch(item.word, q) ||
        matchesBilingualSearch(item.opposite, q) ||
        matchesBilingualSearch(item.prefix, q) ||
        matchesBilingualSearch(item.meaningAr, q) ||
        matchesBilingualSearch(item.oppositeMeaningAr, q)
      );
    });
  }, [oppositesList, prefixFilter, search]);

  const filteredBreakdowns = useMemo(() => {
    const q = search.trim();
    if (!q) return breakdownList;
    return breakdownList.filter(
      (item) =>
        matchesBilingualSearch(item.word, q) ||
        matchesBilingualSearch(item.prefix, q) ||
        matchesBilingualSearch(item.root, q) ||
        matchesBilingualSearch(item.suffix, q) ||
        matchesBilingualSearch(item.meaningAr, q)
    );
  }, [breakdownList, search]);

  const oppDeck = useMemo<PrefixOppositeEntry[]>(() => {
    return shuffle(oppositesList);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit.id, practiceSeed, oppositesList]);

  const splitDeck = useMemo<AffixBreakdownEntry[]>(() => {
    return shuffle(breakdownList);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit.id, practiceSeed, breakdownList]);

  const currentOpp = oppDeck[practiceIdx % Math.max(oppDeck.length, 1)];
  const currentSplit = splitDeck[practiceIdx % Math.max(splitDeck.length, 1)];

  const resetPracticeInputs = () => {
    setOppInput('');
    setPrefixInput('');
    setRootInput('');
    setSuffixInput('');
    setChecked(null);
    setShowHint(false);
  };

  const handleResetPractice = (nextType = practiceType) => {
    setPracticeType(nextType);
    setPracticeSeed((s) => s + 1);
    setPracticeIdx(0);
    setScore(0);
    setAttempted(0);
    resetPracticeInputs();
  };

  const handleCheckOpposite = (e: FormEvent) => {
    e.preventDefault();
    if (checked || !currentOpp) return;
    if (!oppInput.trim()) return;
    const isCorrect =
      oppInput.trim().toLowerCase().replace(/\s+/g, ' ') ===
      currentOpp.opposite.trim().toLowerCase();
    playAnswerSound(isCorrect);
    setChecked({ isCorrect });
    setAttempted((a) => a + 1);
    if (isCorrect) setScore((s) => s + 1);
  };

  const handleCheckSplit = (e: FormEvent) => {
    e.preventDefault();
    if (checked || !currentSplit) return;
    if (!prefixInput.trim() && !rootInput.trim() && !suffixInput.trim()) return;
    const pOk = cleanPart(prefixInput) === cleanPart(currentSplit.prefix);
    const rOk = cleanPart(rootInput) === cleanPart(currentSplit.root);
    const sOk = cleanPart(suffixInput) === cleanPart(currentSplit.suffix);
    const isCorrect = pOk && rOk && sOk;
    playAnswerSound(isCorrect);
    setChecked({ isCorrect });
    setAttempted((a) => a + 1);
    if (isCorrect) setScore((s) => s + 1);
  };

  const handleRetryCurrent = () => {
    if (!checked || checked.isCorrect) return;
    setAttempted((a) => Math.max(0, a - 1));
    resetPracticeInputs();
  };

  const handleReveal = () => {
    if (checked) return;
    setChecked({ isCorrect: false, revealed: true });
    setAttempted((a) => a + 1);
  };

  const handleNextPractice = () => {
    setPracticeIdx((i) => i + 1);
    resetPracticeInputs();
  };

  const toggleRowReveal = (id: string) => {
    setRevealedRows((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Prefixes, Opposites &amp; Word Structure
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Form opposites keeping the same root using negative prefixes, and divide words into Prefix · Root · Suffix.
            </p>
            {showAr && (
              <p className="mt-1 font-arabic text-sm text-slate-600 dark:text-slate-400" dir="rtl">
                تعلّم عكس الكلمات مع الاحتفاظ بنفس الجذر (prefixes)، وتقسيم الكلمة إلى سابقة وجذر ولاحقة كما في البكالوريا.
              </p>
            )}
          </div>

          <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
            {(
              [
                { id: 'opposites', label: 'Opposites (Prefixes)' },
                { id: 'breakdown', label: 'Prefix · Root · Suffix' },
                { id: 'practice', label: 'Write & Practice' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setView(tab.id);
                  setSearch('');
                }}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  view === tab.id
                    ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mode 1: Opposites keeping the same root (Prefixes) */}
      {view === 'opposites' && (
        <div className="space-y-6">
          {/* Quick Prefix Rules Guide */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowGuide((g) => !g)}
              className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Negative Prefix Rules Cheat Sheet
                </p>
                {showAr && (
                  <p className="font-arabic text-xs text-slate-500 dark:text-slate-400" dir="rtl">
                    قواعد سهلة لاختيار البادئة الصحيحة (un-, in-, im-, il-, ir-, dis-, mis-, non-)
                  </p>
                )}
              </div>
              <span className="text-xs font-semibold text-[var(--unit-accent-text)] whitespace-nowrap">
                {showGuide ? 'Hide Rules' : 'Show Rules'}
              </span>
            </button>

            {showGuide && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 border-t border-slate-200 dark:border-slate-800 p-4 sm:p-5 bg-[var(--unit-surface-tint)]">
                {PREFIX_RULES_GUIDE.map((rule) => (
                  <div
                    key={rule.prefix}
                    className="rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-3.5 space-y-1.5"
                  >
                    <span className="font-mono text-sm font-bold text-[var(--unit-accent-text)]">
                      {rule.prefix}
                    </span>
                    {showEn && (
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
                        {rule.usedBefore}
                      </p>
                    )}
                    {showAr && (
                      <p
                        className="font-arabic text-xs text-slate-600 dark:text-slate-400 leading-snug"
                        dir="rtl"
                      >
                        {rule.ruleAr}
                      </p>
                    )}
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                      {rule.examples.join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Search & Prefix Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search word or opposite..."
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[var(--unit-accent)] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => setPrefixFilter('all')}
                className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-mono font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  prefixFilter === 'all'
                    ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                All ({oppositesList.length})
              </button>
              {availablePrefixes.map((pref) => (
                <button
                  key={pref}
                  type="button"
                  onClick={() => setPrefixFilter(pref)}
                  className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-mono font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    prefixFilter === pref
                      ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {pref}
                </button>
              ))}
            </div>
          </div>

          {/* Opposites Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Word</th>
                  <th className="px-4 py-3">Prefix</th>
                  <th className="px-4 py-3">Opposite (Same Root)</th>
                  <th className="px-4 py-3">Rule / Tip</th>
                  <th className="px-4 py-3 text-right" dir="rtl">
                    المعنى
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredOpposites.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-[var(--unit-surface-tint)] transition-colors"
                  >
                    <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-slate-100">
                      {item.word}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-[var(--unit-accent-text)]">
                      {item.prefix}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-slate-100">
                      <span className="text-[var(--unit-accent-text)]">
                        {item.opposite.slice(0, item.prefix.replace('-', '').length)}
                      </span>
                      <span>
                        {item.opposite.slice(item.prefix.replace('-', '').length)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                      {showEn && <p>{item.ruleHintEn}</p>}
                      {showAr && (
                        <p className="font-arabic text-slate-700 dark:text-slate-300" dir="rtl">
                          {item.ruleHintAr}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-arabic text-xs text-slate-700 dark:text-slate-300" dir="rtl">
                      <span className="text-slate-500 dark:text-slate-400">{item.meaningAr}</span>
                      <span className="mx-1.5 text-slate-400">≠</span>
                      <strong className="text-slate-900 dark:text-slate-100">
                        {item.oppositeMeaningAr}
                      </strong>
                      {item.pos && (
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {getArabicPosLabel(item.pos)}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredOpposites.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                      No matching words found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Mode 2: Prefix · Root · Suffix Table */}
      {view === 'breakdown' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search word, root, prefix, or suffix..."
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[var(--unit-accent)] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setHideBreakdownAnswers((h) => !h);
                setRevealedRows([]);
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[var(--unit-accent)] cursor-pointer whitespace-nowrap"
            >
              {hideBreakdownAnswers ? (
                <>
                  <Eye className="h-3.5 w-3.5" /> Show All Answers
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" /> Hide Answers (Self-Test)
                </>
              )}
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Word</th>
                  <th className="px-4 py-3">Prefix</th>
                  <th className="px-4 py-3">Root</th>
                  <th className="px-4 py-3">Suffix</th>
                  <th className="px-4 py-3 text-right" dir="rtl">
                    المعنى
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredBreakdowns.map((item) => {
                  const isHidden = hideBreakdownAnswers && !revealedRows.includes(item.id);
                  return (
                    <tr
                      key={item.id}
                      onClick={() => hideBreakdownAnswers && toggleRowReveal(item.id)}
                      className={`transition-colors ${
                        hideBreakdownAnswers ? 'cursor-pointer' : ''
                      } hover:bg-[var(--unit-surface-tint)]`}
                    >
                      <td className="px-4 py-3.5">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {item.word}
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-slate-400">
                          {item.pos}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-[var(--unit-accent-text)]">
                        {isHidden ? '•••' : item.prefix || '—'}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {isHidden ? '•••' : item.root}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
                        {isHidden ? '•••' : item.suffix || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-arabic text-xs text-slate-700 dark:text-slate-300" dir="rtl">
                        <div>{item.meaningAr}</div>
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {getArabicPosLabel(item.pos)}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredBreakdowns.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                      No matching words found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {hideBreakdownAnswers && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tip: Click any row to reveal its Prefix, Root, and Suffix.
            </p>
          )}
        </div>
      )}

      {/* Mode 3: Interactive Write & Practice (strictly Right / Wrong!) */}
      {view === 'practice' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
              <button
                type="button"
                onClick={() => handleResetPractice('opposite')}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  practiceType === 'opposite'
                    ? 'bg-[var(--unit-accent-soft)] text-[var(--unit-accent-text)]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Write Opposite (Prefix)
              </button>
              <button
                type="button"
                onClick={() => handleResetPractice('split')}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  practiceType === 'split'
                    ? 'bg-[var(--unit-accent-soft)] text-[var(--unit-accent-text)]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Split Prefix · Root · Suffix
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
              <span>
                Score: <strong>{score}</strong> / {attempted}
              </span>
              <button
                type="button"
                onClick={() => handleResetPractice(practiceType)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-sans text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[var(--unit-accent)] cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Shuffle</span>
              </button>
            </div>
          </div>

          {practiceType === 'opposite' && currentOpp && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--unit-accent-text)]">
                  <PenLine className="h-3.5 w-3.5" />
                  Give the opposite keeping the same root
                </span>
                <span className="font-mono tabular-nums">
                  Card {(practiceIdx % oppDeck.length) + 1} / {oppDeck.length}
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50">
                  {currentOpp.word}
                </h3>
                {showAr && (
                  <p className="font-arabic text-base text-[var(--unit-accent-text)]" dir="rtl">
                    {currentOpp.meaningAr}
                    {currentOpp.pos && (
                      <span className="mr-2 text-xs text-slate-500 dark:text-slate-400">
                        ({getArabicPosLabel(currentOpp.pos)})
                      </span>
                    )}
                  </p>
                )}
              </div>

              <form onSubmit={handleCheckOpposite} className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={oppInput}
                    disabled={checked !== null}
                    onChange={(e) => setOppInput(e.target.value)}
                    autoComplete="off"
                    placeholder="Type the opposite word (e.g., illegal)..."
                    className="flex-1 min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-4 py-3 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[var(--unit-accent)] focus:outline-none disabled:opacity-75"
                  />
                  {!checked && (
                    <button
                      type="submit"
                      className="min-h-[48px] rounded-xl bg-[var(--unit-accent)] px-6 py-3 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Check
                    </button>
                  )}
                </div>

                {!checked && (
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setShowHint((h) => !h)}
                      className="inline-flex items-center gap-1.5 font-semibold text-[var(--unit-accent-text)] hover:underline cursor-pointer"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      <span>{showHint ? 'Hide Hint' : 'Show Hint'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleReveal}
                      className="inline-flex items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Reveal Answer</span>
                    </button>
                    {showHint && (
                      <span className="text-slate-600 dark:text-slate-300">
                        {showAr && !showEn ? (
                          <span className="font-arabic" dir="rtl">{currentOpp.ruleHintAr}</span>
                        ) : (
                          currentOpp.ruleHintEn
                        )}
                      </span>
                    )}
                  </div>
                )}
              </form>

              {checked && (
                <div
                  className={`rounded-xl border border-slate-200 dark:border-slate-700 bg-[var(--unit-surface-tint)] p-4 sm:p-5 space-y-2.5 ${
                    checked.isCorrect ? 'fx-correct' : 'fx-wrong'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    {checked.isCorrect ? (
                      <>
                        <CheckCircle2 className="fx-icon-pop h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-800 dark:text-emerald-300">
                          {showAr && !showEn ? 'صحيح!' : 'Right!'}
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="fx-icon-pop h-4 w-4 text-rose-600 dark:text-rose-400" />
                        <span className="text-rose-800 dark:text-rose-300">
                          {showAr && !showEn ? 'خطأ' : 'Wrong'}
                        </span>
                      </>
                    )}
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-200">
                    Correct answer:{' '}
                    <strong className="text-slate-900 dark:text-slate-50">
                      <span className="text-[var(--unit-accent-text)]">{currentOpp.prefix}</span>{' '}
                      → {currentOpp.opposite}
                    </strong>
                    {showAr && (
                      <span className="ml-2 font-arabic text-slate-600 dark:text-slate-300">
                        ({currentOpp.oppositeMeaningAr})
                      </span>
                    )}
                  </p>
                  {showEn && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {currentOpp.ruleHintEn}
                    </p>
                  )}
                  {showAr && (
                    <p className="font-arabic text-xs text-slate-700 dark:text-slate-300" dir="rtl">
                      {currentOpp.ruleHintAr}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                    {!checked.isCorrect && (
                      <button
                        type="button"
                        onClick={handleRetryCurrent}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <RotateCcw className="h-4 w-4" />
                        <span>Retry</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleNextPractice}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--unit-accent)] px-4 py-2 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] cursor-pointer"
                    >
                      <span>Next Word</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {practiceType === 'split' && currentSplit && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--unit-accent-text)]">
                  <PenLine className="h-3.5 w-3.5" />
                  Divide this word into Prefix · Root · Suffix (leave blank if none)
                </span>
                <span className="font-mono tabular-nums">
                  Word {(practiceIdx % splitDeck.length) + 1} / {splitDeck.length}
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50">
                  {currentSplit.word}
                </h3>
                {showAr && (
                  <p className="font-arabic text-base text-[var(--unit-accent-text)]" dir="rtl">
                    {currentSplit.meaningAr}
                    <span className="mr-2 text-xs text-slate-500 dark:text-slate-400">
                      ({getArabicPosLabel(currentSplit.pos)})
                    </span>
                  </p>
                )}
              </div>

              <form onSubmit={handleCheckSplit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                      Prefix
                    </label>
                    <input
                      type="text"
                      value={prefixInput}
                      disabled={checked !== null}
                      onChange={(e) => setPrefixInput(e.target.value)}
                      autoComplete="off"
                      placeholder="e.g. un- (or leave empty)"
                      className="w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 font-mono text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[var(--unit-accent)] focus:outline-none disabled:opacity-75"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                      Root
                    </label>
                    <input
                      type="text"
                      value={rootInput}
                      disabled={checked !== null}
                      onChange={(e) => setRootInput(e.target.value)}
                      autoComplete="off"
                      placeholder="e.g. ethic"
                      className="w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 font-mono text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[var(--unit-accent)] focus:outline-none disabled:opacity-75"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                      Suffix
                    </label>
                    <input
                      type="text"
                      value={suffixInput}
                      disabled={checked !== null}
                      onChange={(e) => setSuffixInput(e.target.value)}
                      autoComplete="off"
                      placeholder="e.g. -al (or leave empty)"
                      className="w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 font-mono text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[var(--unit-accent)] focus:outline-none disabled:opacity-75"
                    />
                  </div>
                </div>

                {!checked && (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleReveal}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Reveal Answer</span>
                    </button>
                    <button
                      type="submit"
                      className="min-h-[44px] rounded-xl bg-[var(--unit-accent)] px-6 py-2.5 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] transition-colors cursor-pointer"
                    >
                      Check Split
                    </button>
                  </div>
                )}
              </form>

              {checked && (
                <div
                  className={`rounded-xl border border-slate-200 dark:border-slate-700 bg-[var(--unit-surface-tint)] p-4 sm:p-5 space-y-3 ${
                    checked.isCorrect ? 'fx-correct' : 'fx-wrong'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    {checked.isCorrect ? (
                      <>
                        <CheckCircle2 className="fx-icon-pop h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-800 dark:text-emerald-300">
                          {showAr && !showEn ? 'صحيح!' : 'Right!'}
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="fx-icon-pop h-4 w-4 text-rose-600 dark:text-rose-400" />
                        <span className="text-rose-800 dark:text-rose-300">
                          {showAr && !showEn ? 'خطأ' : 'Wrong'}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs sm:text-sm">
                    <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5">
                      <span className="block text-[10px] font-sans uppercase tracking-wider text-slate-400 mb-0.5">
                        Prefix
                      </span>
                      <strong className="text-[var(--unit-accent-text)]">
                        {currentSplit.prefix || '—'}
                      </strong>
                    </div>
                    <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5">
                      <span className="block text-[10px] font-sans uppercase tracking-wider text-slate-400 mb-0.5">
                        Root
                      </span>
                      <strong className="text-slate-900 dark:text-slate-100">
                        {currentSplit.root}
                      </strong>
                    </div>
                    <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5">
                      <span className="block text-[10px] font-sans uppercase tracking-wider text-slate-400 mb-0.5">
                        Suffix
                      </span>
                      <strong className="text-slate-700 dark:text-slate-200">
                        {currentSplit.suffix || '—'}
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                    {!checked.isCorrect && (
                      <button
                        type="button"
                        onClick={handleRetryCurrent}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <RotateCcw className="h-4 w-4" />
                        <span>Retry</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleNextPractice}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--unit-accent)] px-4 py-2 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] cursor-pointer"
                    >
                      <span>Next Word</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {attempted > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleResetPractice(practiceType)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Score
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
