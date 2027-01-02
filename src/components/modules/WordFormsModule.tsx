import { useMemo, useState } from 'react';
import { CheckCircle2, Search, Shuffle, XCircle } from 'lucide-react';
import { BacUnit, ExplanationMode } from '../../types';
import {
  buildSimilarWordFormDistractors,
  buildWordFormQuestionPairs,
  WordFormSourcePos,
} from '../../utils/quizGenerator';
import { getArabicPosLabel, matchesBilingualSearch } from '../../utils/arabicPos';

interface WordFormsModuleProps {
  unit: BacUnit;
  explanationMode: ExplanationMode;
}

type WordFormMode = 'table' | 'mcq' | 'classify';

export function WordFormsModule({ unit, explanationMode }: WordFormsModuleProps) {
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState<WordFormMode>('table');
  const [quizIdx, setQuizIdx] = useState(0);
  const [mcqSeed, setMcqSeed] = useState(1);
  const [picked, setPicked] = useState<'verb' | 'noun' | 'adjective' | null>(null);
  const [pickedOption, setPickedOption] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim();
    if (!q) return unit.wordForms;
    return unit.wordForms.filter(
      (wf) =>
        matchesBilingualSearch(wf.concept, q) ||
        matchesBilingualSearch(wf.verb, q) ||
        matchesBilingualSearch(wf.noun, q) ||
        matchesBilingualSearch(wf.adjective, q) ||
        matchesBilingualSearch(wf.meaningAr, q)
    );
  }, [unit.wordForms, search]);

  const practicePool = useMemo(() => {
    const items: { word: string; pos: 'verb' | 'noun' | 'adjective'; concept: string; meaningAr: string }[] = [];
    for (const wf of unit.wordForms) {
      if (wf.verb && wf.verb !== '—') {
        items.push({ word: wf.verb.split('/')[0].trim(), pos: 'verb', concept: wf.concept, meaningAr: wf.meaningAr });
      }
      if (wf.noun && wf.noun !== '—') {
        items.push({ word: wf.noun.split('/')[0].trim(), pos: 'noun', concept: wf.concept, meaningAr: wf.meaningAr });
      }
      if (wf.adjective && wf.adjective !== '—') {
        items.push({ word: wf.adjective.split('/')[0].trim(), pos: 'adjective', concept: wf.concept, meaningAr: wf.meaningAr });
      }
    }
    return items.sort(() => Math.random() - 0.5);
  }, [unit.wordForms]);

  const mcqPool = useMemo(() => {
    const qs: {
      id: string;
      sourceWord: string;
      sourcePos: WordFormSourcePos;
      meaningAr: string;
      pos: 'verb' | 'noun' | 'adjective';
      correct: string;
      options: string[];
      correctIndex: number;
      familySummary: string;
    }[] = [];

    for (const wf of unit.wordForms) {
      const pairs = buildWordFormQuestionPairs(wf, true);

      for (const pair of pairs) {
        const distractors = buildSimilarWordFormDistractors(
          pair.targetValue,
          pair.targetPos,
          wf,
          [pair.sourceWord]
        );
        const options = [pair.targetValue, ...distractors].sort(() => Math.random() - 0.5);
        qs.push({
          id: `${wf.id}-${pair.targetPos}`,
          sourceWord: pair.sourceWord,
          sourcePos: pair.sourcePos,
          meaningAr: wf.meaningAr,
          pos: pair.targetPos,
          correct: pair.targetValue,
          options,
          correctIndex: options.indexOf(pair.targetValue),
          familySummary: `Verb: ${wf.verb} · Noun: ${wf.noun} · Adjective: ${wf.adjective}${
            wf.adverb ? ` · Adverb: ${wf.adverb}` : ''
          }`,
        });
      }
    }
    return qs.sort(() => Math.random() - 0.5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit.wordForms, mcqSeed]);

  const activeItem = practicePool[quizIdx % Math.max(practicePool.length, 1)];
  const activeMcq = mcqPool[quizIdx % Math.max(mcqPool.length, 1)];
  const showAr = explanationMode === 'ar' || explanationMode === 'both';

  const switchMode = (next: WordFormMode) => {
    setMode(next);
    setQuizIdx(0);
    setPicked(null);
    setPickedOption(null);
    if (next === 'mcq') setMcqSeed((s) => s + 1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Nouns, Verbs, Adjectives &amp; Adverbs
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Complete BAC word-formation matrix with look-alike same-root MCQ practice.
            </p>
          </div>
          <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => switchMode('table')}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'table'
                  ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Full Table
            </button>
            <button
              type="button"
              onClick={() => switchMode('mcq')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'mcq'
                  ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Choose Form MCQ</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode('classify')}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'classify'
                  ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Classify POS
            </button>
          </div>
        </div>

        {/* Suffix reference bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs text-slate-600 dark:text-slate-400">
          <div>
            <strong className="text-slate-900 dark:text-slate-100">Noun suffixes:</strong>{' '}
            -tion, -sion, -ment, -ity, -ness, -ance, -ence, -cy
          </div>
          <div>
            <strong className="text-slate-900 dark:text-slate-100">Verb suffixes:</strong>{' '}
            -ize, -ify, -ate, -en
          </div>
          <div>
            <strong className="text-slate-900 dark:text-slate-100">Adjective suffixes:</strong>{' '}
            -al, -ic, -ive, -able, -ible, -ous, -ful, -less
          </div>
        </div>
      </div>

      {mode === 'mcq' && activeMcq ? (
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 space-y-6">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            <span>
              Same-Root MCQ · {(quizIdx % mcqPool.length) + 1} / {mcqPool.length}
            </span>
            <button
              type="button"
              onClick={() => {
                setMcqSeed((s) => s + 1);
                setQuizIdx(0);
                setPickedOption(null);
              }}
              className="inline-flex items-center gap-1 text-[var(--unit-accent-text)] font-sans font-semibold cursor-pointer hover:underline"
            >
              <Shuffle className="h-3 w-3" />
              <span>Reshuffle</span>
            </button>
          </div>

          <div className="text-center space-y-2">
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Choose the correct <strong className="uppercase text-slate-900 dark:text-slate-100">{activeMcq.pos}</strong> form derived from the{' '}
              <strong className="lowercase text-slate-900 dark:text-slate-100">{activeMcq.sourcePos}</strong>:
            </p>
            <p className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50 break-words">
              {activeMcq.sourceWord}{' '}
              <span className="text-base sm:text-lg font-medium text-slate-400 dark:text-slate-500">
                ({activeMcq.sourcePos})
              </span>
            </p>
            {showAr && (
              <p className="font-arabic text-base text-[var(--unit-accent-text)]" dir="rtl">
                {activeMcq.meaningAr}{' '}
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  (مِنْ {getArabicPosLabel(activeMcq.sourcePos)} ← المَطْلُوبُ: {getArabicPosLabel(activeMcq.pos)})
                </span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeMcq.options.map((opt, idx) => {
              const isSelected = pickedOption === idx;
              const isRight = idx === activeMcq.correctIndex;
              let style =
                'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:border-[var(--unit-accent)]';
              if (pickedOption !== null && isRight) {
                style =
                  'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-100';
              } else if (pickedOption !== null && isSelected && !isRight) {
                style =
                  'border-rose-600 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-100';
              }
              return (
                <button
                  key={`${opt}-${idx}`}
                  type="button"
                  disabled={pickedOption !== null}
                  onClick={() => setPickedOption(idx)}
                  className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors cursor-pointer ${style}`}
                >
                  <span className="break-words">{opt}</span>
                  {pickedOption !== null && isRight && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  )}
                  {pickedOption !== null && isSelected && !isRight && (
                    <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {pickedOption !== null && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-3 text-sm">
              <p className="text-slate-800 dark:text-slate-200">
                Correct {activeMcq.pos}: <strong>{activeMcq.correct}</strong>
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {activeMcq.familySummary}. The other choices are look-alike distractors built from the same root.
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setQuizIdx((i) => i + 1);
                    setPickedOption(null);
                  }}
                  className="min-h-[40px] rounded-lg bg-[var(--unit-accent)] px-5 py-2 text-xs font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] cursor-pointer"
                >
                  Next Question
                </button>
              </div>
            </div>
          )}
        </div>
      ) : mode === 'classify' && activeItem ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Identify the part of speech · Item {quizIdx + 1} of {practicePool.length}
          </p>
          <div>
            <p className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50 break-words">
              {activeItem.word}
            </p>
            {showAr && (
              <p className="mt-2 font-arabic text-base text-[var(--unit-accent-text)]">
                {activeItem.meaningAr}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
            {(['noun', 'verb', 'adjective'] as const).map((pos) => {
              const isSelected = picked === pos;
              const isRight = activeItem.pos === pos;
              let style =
                'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:border-[var(--unit-accent)]';
              if (picked !== null && isRight) {
                style =
                  'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-100';
              } else if (picked !== null && isSelected && !isRight) {
                style =
                  'border-rose-600 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-100';
              }
              return (
                <button
                  key={pos}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => setPicked(pos)}
                  className={`min-h-[44px] rounded-xl border px-3 py-3 text-sm font-semibold capitalize transition-colors cursor-pointer ${style}`}
                >
                  <span>{pos}</span>
                  {showAr && (
                    <span className="block font-arabic text-xs opacity-80 mt-0.5" dir="rtl">
                      {getArabicPosLabel(pos)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-sm font-semibold">
                {picked === activeItem.pos ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-800 dark:text-emerald-300">
                      Exact match — "{activeItem.word}" is a {activeItem.pos}
                      {showAr ? ` (${getArabicPosLabel(activeItem.pos)})` : ''}.
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    <span className="text-rose-800 dark:text-rose-300">
                      It is a {activeItem.pos}
                      {showAr ? ` (${getArabicPosLabel(activeItem.pos)})` : ''} (family: {activeItem.concept}).
                    </span>
                  </>
                )}
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setQuizIdx((i) => i + 1);
                    setPicked(null);
                  }}
                  className="min-h-[40px] rounded-lg bg-[var(--unit-accent)] px-5 py-2 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] cursor-pointer"
                >
                  Next Word
                </button>
              </div>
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
              placeholder="Search word family..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[var(--unit-accent)] focus:outline-none"
            />
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">
                    Verb
                    {showAr && <span className="ml-1.5 font-arabic font-medium text-[var(--unit-accent-text)]">({getArabicPosLabel('verb')})</span>}
                  </th>
                  <th className="px-4 py-3">
                    Noun
                    {showAr && <span className="ml-1.5 font-arabic font-medium text-[var(--unit-accent-text)]">({getArabicPosLabel('noun')})</span>}
                  </th>
                  <th className="px-4 py-3">
                    Adjective
                    {showAr && <span className="ml-1.5 font-arabic font-medium text-[var(--unit-accent-text)]">({getArabicPosLabel('adjective')})</span>}
                  </th>
                  <th className="px-4 py-3">
                    Adverb
                    {showAr && <span className="ml-1.5 font-arabic font-medium text-[var(--unit-accent-text)]">({getArabicPosLabel('adverb')})</span>}
                  </th>
                  {showAr && <th className="px-4 py-3 text-right font-arabic" dir="rtl">المَعْنَى</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filtered.map((wf) => (
                  <tr key={wf.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                      {wf.verb}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[var(--unit-accent-text)]">
                      {wf.noun}
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {wf.adjective}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {wf.adverb ?? '—'}
                    </td>
                    {showAr && (
                      <td className="px-4 py-3 text-right font-arabic text-sm text-slate-800 dark:text-slate-200">
                        {wf.meaningAr}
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
