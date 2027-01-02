import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FlipHorizontal2,
  Loader2,
  PenLine,
  Search,
  Shuffle,
  XCircle,
} from 'lucide-react';
import { BacUnit, DefinitionScoreEntry, ExplanationMode, ProgressState } from '../../types';
import { evaluateMeaningWithAI, MeaningEvaluationResult } from '../../utils/aiMeaningEvaluator';
import { playAnswerSound } from '../../utils/feedbackEffects';
import { getArabicPosLabel, matchesBilingualSearch } from '../../utils/arabicPos';

interface DefinitionsModuleProps {
  unit: BacUnit;
  explanationMode: ExplanationMode;
  masteredIds: string[];
  progress: ProgressState;
  onToggleMastered: (wordId: string) => void;
  onRecordDefinitionScore: (wordId: string, word: string, accuracy: number) => void;
}

export function DefinitionsModule({
  unit,
  explanationMode,
  masteredIds,
  progress,
  onToggleMastered,
  onRecordDefinitionScore,
}: DefinitionsModuleProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [mode, setMode] = useState<'list' | 'flashcards' | 'game'>('list');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Definition Game State
  const [gameOrder, setGameOrder] = useState<number[]>(() =>
    unit.vocab.map((_, i) => i).sort(() => Math.random() - 0.5)
  );
  const [gameIndex, setGameIndex] = useState(0);
  const [userDefinition, setUserDefinition] = useState('');
  const [evaluation, setEvaluation] = useState<MeaningEvaluationResult | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [showHintAr, setShowHintAr] = useState(false);
  const requestSeqRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      requestSeqRef.current += 1;
    };
  }, []);

  const unitDefScores: Record<string, DefinitionScoreEntry> =
    progress.definitionScores[unit.id] ?? {};

  const categories = useMemo(() => {
    const unique = Array.from(new Set(unit.vocab.map((v) => v.category)));
    return ['All', ...unique];
  }, [unit.vocab]);

  const filtered = useMemo(() => {
    const q = search.trim();
    return unit.vocab.filter((v) => {
      const catMatch = category === 'All' || v.category === category;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        matchesBilingualSearch(v.word, q) ||
        matchesBilingualSearch(v.definitionEn, q) ||
        matchesBilingualSearch(v.meaningAr, q) ||
        (v.synonymsAr?.some((s) => matchesBilingualSearch(s, q)) ?? false) ||
        v.synonyms.some((s) => matchesBilingualSearch(s, q))
      );
    });
  }, [unit.vocab, search, category]);

  // Unit Mastery Dashboard Metrics
  const masteryStats = useMemo(() => {
    const wordsLearnedPct = Math.round(
      (masteredIds.length / Math.max(unit.vocab.length, 1)) * 100
    );
    const scoredEntries = Object.values(unitDefScores);
    const defGameAvgPct =
      scoredEntries.length > 0
        ? Math.round(
            scoredEntries.reduce((s, e) => s + e.bestAccuracy, 0) / scoredEntries.length
          )
        : 0;
    const unitQuizAttempts = progress.attempts.filter((a) => a.unitId === unit.id);
    const bestQuizPct =
      unitQuizAttempts.length > 0
        ? Math.max(...unitQuizAttempts.map((a) => a.percentage))
        : 0;
    const grammarMap = progress.grammarProgress[unit.id] ?? {};
    const totalGrammarPossible = Math.max(unit.summary.grammarRules.length * 50, 1);
    const grammarCompleted = Object.values(grammarMap).reduce((s, g) => s + g.completed, 0);
    const grammarPct = Math.min(100, Math.round((grammarCompleted / totalGrammarPossible) * 100));

    const overallMasteryPct = Math.round(
      wordsLearnedPct * 0.3 + defGameAvgPct * 0.25 + bestQuizPct * 0.25 + grammarPct * 0.2
    );

    return {
      wordsLearnedPct,
      defGameAvgPct,
      defWordsTried: scoredEntries.length,
      bestQuizPct,
      grammarPct,
      grammarCompleted,
      totalGrammarPossible,
      overallMasteryPct,
    };
  }, [masteredIds.length, progress.attempts, progress.grammarProgress, unit, unitDefScores]);

  const safeCardIndex = Math.min(cardIndex, Math.max(filtered.length - 1, 0));
  const activeCard = filtered[safeCardIndex];
  const gameWord = unit.vocab[gameOrder[gameIndex % gameOrder.length]];
  const showEn = explanationMode === 'en' || explanationMode === 'both';
  const showAr = explanationMode === 'ar' || explanationMode === 'both';

  const handleCheckDefinition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameWord || isEvaluating) return;
    const trimmed = userDefinition.trim();
    if (!trimmed) {
      setEvalError('Please write an explanation of what this word means first.');
      return;
    }
    const targetWord = gameWord;
    const reqId = ++requestSeqRef.current;
    setIsEvaluating(true);
    setEvalError(null);
    try {
      const result = await evaluateMeaningWithAI({
        mode: 'definition',
        term: targetWord.word,
        userAnswer: trimmed,
        expectedAnswer: targetWord.definitionEn,
        acceptedSynonyms: targetWord.synonyms,
      });
      if (reqId !== requestSeqRef.current) return;
      playAnswerSound(result.isCorrect);
      setEvaluation(result);
      onRecordDefinitionScore(targetWord.id, targetWord.word, result.accuracy);
    } catch (err) {
      if (reqId !== requestSeqRef.current) return;
      setEvalError(
        err instanceof Error ? err.message : 'Could not evaluate your answer right now.'
      );
    } finally {
      if (reqId === requestSeqRef.current) {
        setIsEvaluating(false);
      }
    }
  };

  const handleNextGameWord = () => {
    requestSeqRef.current += 1;
    setIsEvaluating(false);
    setGameIndex((i) => i + 1);
    setUserDefinition('');
    setEvaluation(null);
    setEvalError(null);
    setShowHintAr(false);
  };

  const handleReshuffleGame = () => {
    requestSeqRef.current += 1;
    setIsEvaluating(false);
    setGameOrder(unit.vocab.map((_, i) => i).sort(() => Math.random() - 0.5));
    setGameIndex(0);
    setUserDefinition('');
    setEvaluation(null);
    setEvalError(null);
    setShowHintAr(false);
  };

  return (
    <div className="space-y-6">
      {/* Unit Mastery Dashboard */}
      <section
        aria-label="Unit Mastery Dashboard"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <p className="text-xs font-semibold text-[var(--unit-accent-text)]">
              Unit Mastery Dashboard
            </p>
            <h3 className="mt-0.5 font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
              {unit.title} — Overall Progress
            </h3>
          </div>
          <div className="text-left sm:text-right">
            <p className="font-mono text-3xl font-semibold tabular-nums text-[var(--unit-accent-text)]">
              {masteryStats.overallMasteryPct}%
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Overall Unit Mastery</p>
          </div>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full bg-[var(--unit-accent)] transition-all duration-300"
            style={{ width: `${masteryStats.overallMasteryPct}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <p className="text-slate-500 dark:text-slate-400">Definitions Marked</p>
            <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {masteryStats.wordsLearnedPct}%
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {masteredIds.length}/{unit.vocab.length} terms
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Definition Game Avg</p>
            <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {masteryStats.defGameAvgPct}%
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {masteryStats.defWordsTried}/{unit.vocab.length} tried
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Best Quiz Score</p>
            <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {masteryStats.bestQuizPct}%
            </p>
            <p className="text-[11px] text-slate-500">MCQ &amp; mixed drills</p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Grammar 50-Task Sets</p>
            <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {masteryStats.grammarPct}%
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {masteryStats.grammarCompleted}/{masteryStats.totalGrammarPossible} tasks
            </p>
          </div>
        </div>
      </section>

      {/* Header & Mode Switch */}
      <div className="flex flex-col gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
              B2 Definitions &amp; Vocabulary
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Study the glossary, flip flashcards, or play the Definition Writing Game scored by accuracy %.
            </p>
          </div>
          <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setMode('list')}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'list'
                  ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Glossary List
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('flashcards');
                setFlipped(false);
              }}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'flashcards'
                  ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Flashcards
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('game');
                setEvaluation(null);
                setEvalError(null);
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'game'
                  ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>Definition Game</span>
            </button>
          </div>
        </div>

        {mode !== 'game' && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCardIndex(0);
                }}
                placeholder="Search English word, synonym, or Arabic..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[var(--unit-accent)] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setCardIndex(0);
                    setFlipped(false);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    category === cat
                      ? 'bg-[var(--unit-accent-soft)] text-[var(--unit-accent-text)]'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mode 3: Write-the-Definition Accuracy Game */}
      {mode === 'game' && gameWord ? (
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums">
              Word {(gameIndex % unit.vocab.length) + 1} / {unit.vocab.length} · {gameWord.pos} · {gameWord.level}
            </span>
            <div className="flex items-center gap-3">
              {unitDefScores[gameWord.id] && (
                <span className="font-mono font-semibold text-[var(--unit-accent-text)] tabular-nums">
                  Best: {unitDefScores[gameWord.id].bestAccuracy}%
                </span>
              )}
              <button
                type="button"
                onClick={handleReshuffleGame}
                className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300 hover:text-[var(--unit-accent-text)] cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Shuffle</span>
              </button>
            </div>
          </div>

          <div className="space-y-2 text-center py-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Write the definition of this B2 term in English:
            </p>
            <p className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50 break-words">
              {gameWord.word}
            </p>
            {gameWord.phonetic && (
              <p className="font-mono text-xs text-slate-400">{gameWord.phonetic}</p>
            )}
            <button
              type="button"
              onClick={() => setShowHintAr((h) => !h)}
              className="mt-1 text-xs font-semibold text-[var(--unit-accent-text)] hover:underline cursor-pointer"
            >
              {showHintAr
                ? `Hint: ${gameWord.meaningAr} (${getArabicPosLabel(gameWord.pos)})`
                : 'Show Arabic hint'}
            </button>
          </div>

          <form onSubmit={handleCheckDefinition} className="space-y-4">
            <textarea
              rows={3}
              value={userDefinition}
              onChange={(e) => {
                setUserDefinition(e.target.value);
                if (evalError) setEvalError(null);
              }}
              disabled={evaluation !== null || isEvaluating}
              placeholder="Explain what this word means in your own words — different phrasing with the same meaning counts as right..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[var(--unit-accent)] focus:outline-none resize-none disabled:opacity-75"
            />
            {evalError && (
              <p className="rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-200">
                {evalError}
              </p>
            )}
            {evaluation === null ? (
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isEvaluating}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--unit-accent)] px-6 py-2.5 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] transition-colors cursor-pointer disabled:opacity-70"
                >
                  {isEvaluating && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{isEvaluating ? 'Checking meaning...' : 'Check Meaning & Accuracy'}</span>
                </button>
              </div>
            ) : (
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    requestSeqRef.current += 1;
                    setEvaluation(null);
                    setEvalError(null);
                    setUserDefinition('');
                  }}
                  className={`rounded-lg border px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                    evaluation.isCorrect
                      ? 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      : 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60'
                  }`}
                >
                  {evaluation.isCorrect ? 'Try Again' : 'Retry'}
                </button>
                <button
                  type="button"
                  onClick={handleNextGameWord}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--unit-accent)] px-5 py-2 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] cursor-pointer"
                >
                  <span>Next Word</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </form>

          {evaluation && (
            <div
              className={`rounded-xl border border-slate-200 dark:border-slate-700 bg-[var(--unit-surface-tint)] p-5 space-y-4 ${
                evaluation.isCorrect ? 'fx-correct' : 'fx-wrong'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Meaning Check Result
                  </p>
                  <p
                    className={`inline-flex items-center gap-2 font-display text-2xl font-semibold ${
                      evaluation.isCorrect
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {evaluation.isCorrect ? (
                      <CheckCircle2 className="fx-icon-pop h-6 w-6 shrink-0" />
                    ) : (
                      <XCircle className="fx-icon-pop h-6 w-6 shrink-0" />
                    )}
                    <span>
                      {evaluation.isCorrect
                        ? 'Right — Same Meaning'
                        : evaluation.gradeLabel === 'Close'
                        ? 'Not Quite — Close'
                        : 'Wrong'}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`font-mono text-3xl font-semibold tabular-nums ${
                      evaluation.isCorrect
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : evaluation.accuracy >= 45
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {evaluation.accuracy}%
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Meaning Accuracy</p>
                </div>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className={`h-full transition-all duration-300 ${
                    evaluation.isCorrect
                      ? 'bg-emerald-600'
                      : evaluation.accuracy >= 45
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${evaluation.accuracy}%` }}
                />
              </div>

              {showEn && (
                <p className="text-sm text-slate-700 dark:text-slate-200">
                  {evaluation.feedbackEn}
                </p>
              )}
              {showAr && (
                <p className="font-arabic text-sm text-slate-700 dark:text-slate-200" dir="rtl">
                  {evaluation.feedbackAr}
                </p>
              )}

              <div className="space-y-1.5 text-xs">
                <p className="text-slate-700 dark:text-slate-300">
                  <strong className="text-emerald-700 dark:text-emerald-400">Matched ideas:</strong>{' '}
                  {evaluation.matchedIdeas.length > 0
                    ? evaluation.matchedIdeas.join(', ')
                    : 'None yet'}
                </p>
                {evaluation.missedIdeas.length > 0 && (
                  <p className="text-slate-700 dark:text-slate-300">
                    <strong className="text-rose-700 dark:text-rose-400">Ideas to add:</strong>{' '}
                    {evaluation.missedIdeas.join(', ')}
                  </p>
                )}
              </div>

              <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-1.5 text-sm">
                <p className="text-xs font-semibold text-[var(--unit-accent-text)]">
                  Model Definition
                </p>
                <p className="text-slate-900 dark:text-slate-100">{gameWord.definitionEn}</p>
                {showAr && (
                  <p className="font-arabic text-sm text-slate-700 dark:text-slate-300" dir="rtl">
                    {gameWord.meaningAr} ({getArabicPosLabel(gameWord.pos)}) — {gameWord.explanationAr}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      ) : mode === 'flashcards' ? (
        activeCard ? (
          <div className="mx-auto max-w-2xl space-y-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                Card {safeCardIndex + 1} of {filtered.length}
              </span>
              <span>{activeCard.category}</span>
            </div>

            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="w-full min-h-[280px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-left transition-colors hover:border-[var(--unit-accent)] cursor-pointer flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {activeCard.pos} · {activeCard.level}
                  {activeCard.phonetic ? ` · ${activeCard.phonetic}` : ''}
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--unit-accent-text)] font-medium">
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                  {flipped ? 'Show term' : 'Tap to reveal'}
                </span>
              </div>

              {!flipped ? (
                <div className="my-auto py-8 text-center">
                  <p className="font-display text-4xl font-semibold text-slate-900 dark:text-slate-50">
                    {activeCard.word}
                  </p>
                  {explanationMode === 'ar' && (
                    <p className="mt-3 font-arabic text-xl text-[var(--unit-accent-text)]" dir="rtl">
                      {activeCard.meaningAr}
                      <span className="mr-2 text-sm text-slate-500 dark:text-slate-400">
                        ({getArabicPosLabel(activeCard.pos)})
                      </span>
                    </p>
                  )}
                </div>
              ) : (
                <div className="my-auto space-y-4 py-4">
                  <p className="text-xl font-semibold text-slate-900 dark:text-slate-50">
                    {activeCard.word}
                    {showAr && (
                      <span className="font-arabic ml-3 text-lg text-[var(--unit-accent-text)]">
                        {activeCard.meaningAr}{' '}
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          ({getArabicPosLabel(activeCard.pos)})
                        </span>
                      </span>
                    )}
                  </p>
                  {showEn && (
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {activeCard.explanationEn}
                    </p>
                  )}
                  {showAr && (
                    <p
                      className="font-arabic text-sm text-slate-700 dark:text-slate-200 leading-relaxed"
                      dir="rtl"
                    >
                      {activeCard.explanationAr}
                    </p>
                  )}
                  <p className="text-xs italic text-slate-500 dark:text-slate-400">
                    “{activeCard.exampleEn}”
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Synonyms: {activeCard.synonyms.slice(0, 3).join(', ')}</span>
                <span>
                  {masteredIds.includes(activeCard.id) ? 'Marked mastered' : 'Still studying'}
                </span>
              </div>
            </button>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setCardIndex((i) => (i - 1 + filtered.length) % filtered.length);
                  setFlipped(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>

              <button
                type="button"
                onClick={() => onToggleMastered(activeCard.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  masteredIds.includes(activeCard.id)
                    ? 'bg-[var(--unit-accent-soft)] text-[var(--unit-accent-text)]'
                    : 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)]'
                }`}
              >
                <Check className="h-4 w-4" />
                {masteredIds.includes(activeCard.id) ? 'Mastered' : 'Mark Mastered'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setCardIndex((i) => (i + 1) % filtered.length);
                  setFlipped(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-slate-500">No terms match your search.</p>
        )
      ) : (
        /* Glossary List Mode */
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {filtered.map((entry) => {
            const mastered = masteredIds.includes(entry.id);
            const scoreEntry = unitDefScores[entry.id];
            return (
              <article key={entry.id} className="p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
                        {entry.word}
                      </h3>
                      {showAr && (
                        <span className="font-arabic text-base font-semibold text-[var(--unit-accent-text)]" dir="rtl">
                          {entry.meaningAr}
                          <span className="mr-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                            ({getArabicPosLabel(entry.pos)})
                          </span>
                        </span>
                      )}
                      {scoreEntry && (
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          Game best: {scoreEntry.bestAccuracy}%
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {entry.pos}
                      {entry.phonetic && (
                        <>
                          <span className="mx-1.5">·</span>
                          <span className="font-mono">{entry.phonetic}</span>
                        </>
                      )}
                      <span className="mx-1.5">·</span>
                      <span>{entry.level}</span>
                      <span className="mx-1.5">·</span>
                      <span>{entry.category}</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleMastered(entry.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mastered
                        ? 'bg-[var(--unit-accent-soft)] text-[var(--unit-accent-text)]'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[var(--unit-accent)]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{mastered ? 'Mastered' : 'Mark Learned'}</span>
                  </button>
                </div>

                {showEn && (
                  <div className="space-y-1 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    <p className="font-medium">{entry.definitionEn}</p>
                    <p className="text-slate-600 dark:text-slate-400">{entry.explanationEn}</p>
                  </div>
                )}

                {showAr && (
                  <p
                    className="font-arabic text-sm leading-relaxed text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/50 rounded-lg px-3.5 py-2.5"
                    dir="rtl"
                  >
                    {entry.explanationAr}
                  </p>
                )}

                <div className="space-y-1.5 pt-1 text-xs text-slate-600 dark:text-slate-400">
                  <p className="italic text-slate-700 dark:text-slate-300">
                    Example: “{entry.exampleEn}”
                  </p>
                  {showAr && (
                    <p className="font-arabic text-slate-600 dark:text-slate-400" dir="rtl">
                      {entry.exampleAr}
                    </p>
                  )}
                  <p className="pt-1">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Synonyms:</span>{' '}
                    {entry.synonyms.join(', ')}
                    <span className="mx-2 text-slate-300 dark:text-slate-700">|</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Opposites:</span>{' '}
                    {entry.opposites.join(', ')}
                  </p>
                  {showAr && entry.synonymsAr && entry.synonymsAr.length > 0 && (
                    <p className="font-arabic text-slate-700 dark:text-slate-300" dir="rtl">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">مُرَادِفَاتٌ عَرَبِيَّةٌ مَقْبُولَةٌ:</span>{' '}
                      {entry.synonymsAr.join('، ')}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
          {filtered.length === 0 && (
            <p className="p-10 text-center text-sm text-slate-500">
              No definitions match your search. Try another keyword.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
