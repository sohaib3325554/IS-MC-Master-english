import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Lightbulb,
  Loader2,
  PenLine,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import { BacUnit, ExplanationMode, QuizAttempt, QuizCategory, QuizQuestion } from '../../types';
import { evaluateMeaningWithAI } from '../../utils/aiMeaningEvaluator';
import { playAnswerSound } from '../../utils/feedbackEffects';
import { generateRandomizedQuiz } from '../../utils/quizGenerator';
import {
  buildWrittenHint,
  checkWrittenAnswer,
  isArabicText,
  WrittenCheckResult,
} from '../../utils/writtenAnswerChecker';
import { getArabicPosLabel, normalizeArabicText } from '../../utils/arabicPos';

interface QuizModuleProps {
  unit: BacUnit;
  explanationMode: ExplanationMode;
  onRecordAttempt: (attempt: QuizAttempt) => void;
  sessionSeed: number;
  onTranslationLockChange?: (locked: boolean) => void;
}

type QuestionFormat = 'mcq' | 'mixed' | 'written';

const CATEGORIES: { id: QuizCategory; label: string }[] = [
  { id: 'mixed', label: 'Mixed Quiz' },
  { id: 'definitions', label: 'Definitions' },
  { id: 'verbs', label: 'Past Tense' },
  { id: 'wordforms', label: 'Word Forms' },
  { id: 'synant', label: 'Synonyms & Opposites' },
  { id: 'translation', label: 'EN ↔ AR' },
  { id: 'context', label: 'Gap Fill' },
];

export function QuizModule({
  unit,
  explanationMode,
  onRecordAttempt,
  sessionSeed,
  onTranslationLockChange,
}: QuizModuleProps) {
  const [category, setCategory] = useState<QuizCategory>('mixed');
  const [format, setFormat] = useState<QuestionFormat>('mixed');
  const [questionCount, setQuestionCount] = useState<number>(25);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [questionModes, setQuestionModes] = useState<('mcq' | 'written')[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [writtenInput, setWrittenInput] = useState<string>('');
  const [writtenResult, setWrittenResult] = useState<WrittenCheckResult | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [answersLog, setAnswersLog] = useState<
    {
      question: QuizQuestion;
      mode: 'mcq' | 'written';
      userAnswerText: string;
      correct: boolean;
      accuracy?: number;
    }[]
  >([]);
  const [finished, setFinished] = useState<boolean>(false);
  const requestSeqRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      requestSeqRef.current += 1;
    };
  }, []);

  const assignModes = (list: QuizQuestion[], nextFormat: QuestionFormat): ('mcq' | 'written')[] => {
    if (nextFormat === 'mcq') return list.map(() => 'mcq');
    if (nextFormat === 'written') return list.map(() => 'written');
    // Mixed: balanced 50/50 split of MCQ and written questions
    return list.map((_, idx) => ((idx + Math.round(Math.random())) % 2 === 0 ? 'mcq' : 'written'));
  };

  const startFreshQuiz = (
    nextCategory = category,
    nextCount = questionCount,
    nextFormat = format
  ) => {
    requestSeqRef.current += 1;
    const generated = generateRandomizedQuiz(unit, nextCategory, nextCount);
    setQuestions(generated);
    setQuestionModes(assignModes(generated, nextFormat));
    setCurrentIndex(0);
    setSelectedOption(null);
    setWrittenInput('');
    setWrittenResult(null);
    setIsEvaluating(false);
    setEvalError(null);
    setShowHint(false);
    setScore(0);
    setStreak(0);
    setAnswersLog([]);
    setFinished(false);
  };

  useEffect(() => {
    startFreshQuiz(category, questionCount, format);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit.id, sessionSeed]);

  const currentQuestion = questions[currentIndex];
  const currentMode: 'mcq' | 'written' = questionModes[currentIndex] ?? 'mcq';
  const expectedAnswer = currentQuestion
    ? currentQuestion.options[currentQuestion.correctIndex]
    : '';
  const isAnswered = selectedOption !== null || writtenResult !== null;
  const isTranslationQuestion = Boolean(
    !finished && currentQuestion && currentQuestion.category === 'translation'
  );

  useEffect(() => {
    onTranslationLockChange?.(isTranslationQuestion);
    return () => {
      onTranslationLockChange?.(false);
    };
  }, [isTranslationQuestion, onTranslationLockChange]);

  const handleSelectOption = (optionIndex: number) => {
    if (isAnswered || !currentQuestion) return;
    setSelectedOption(optionIndex);
    const isCorrect = optionIndex === currentQuestion.correctIndex;
    playAnswerSound(isCorrect);
    if (isCorrect) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
    setAnswersLog((prev) => [
      ...prev,
      {
        question: currentQuestion,
        mode: 'mcq',
        userAnswerText: currentQuestion.options[optionIndex],
        correct: isCorrect,
      },
    ]);
  };

  const commitWrittenResult = (res: WrittenCheckResult, rawText: string) => {
    if (!currentQuestion) return;
    playAnswerSound(res.isCorrect);
    setWrittenResult(res);
    setEvalError(null);
    if (res.isCorrect) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
    setAnswersLog((prev) => [
      ...prev,
      {
        question: currentQuestion,
        mode: 'written',
        userAnswerText: rawText || '(blank)',
        correct: res.isCorrect,
        accuracy: res.accuracy,
      },
    ]);
  };

  const handleCheckWritten = async (e: FormEvent) => {
    e.preventDefault();
    if (isAnswered || isEvaluating || !currentQuestion) return;
    const trimmed = writtenInput.trim();
    if (!trimmed) {
      setEvalError('Please type your answer before checking.');
      return;
    }

    const norm = (s: string) =>
      isArabicText(s) ? normalizeArabicText(s) : s.trim().toLowerCase();
    const extraSynonyms: string[] = [];
    const expectedNorm = norm(expectedAnswer);
    const isDefinitionExplanation = currentQuestion.categoryLabel === 'Term → Definition';
    const isMeaningCategory =
      currentQuestion.category === 'definitions' ||
      currentQuestion.category === 'synant' ||
      currentQuestion.category === 'translation' ||
      currentQuestion.category === 'context';

    if (isMeaningCategory) {
      const expectsArHere = isArabicText(expectedAnswer);
      if (currentQuestion.categoryLabel === 'Opposite') {
        for (const s of unit.synAnts) {
          if (s.opposites.some((opp) => norm(opp) === expectedNorm)) {
            extraSynonyms.push(...s.opposites);
          }
        }
      } else if (expectsArHere) {
        const splitGloss = (text: string) =>
          text
            .split(/[/،؛|]+/)
            .map((p) => p.trim())
            .filter(Boolean);

        for (const v of unit.vocab) {
          const allAr = [v.meaningAr, ...splitGloss(v.meaningAr), ...(v.synonymsAr ?? [])];
          if (allAr.some((ar) => norm(ar) === expectedNorm)) {
            extraSynonyms.push(...allAr);
          }
        }
        for (const verb of unit.verbs) {
          const allAr = [verb.meaningAr, ...splitGloss(verb.meaningAr), ...(verb.synonymsAr ?? [])];
          if (allAr.some((ar) => norm(ar) === expectedNorm)) {
            extraSynonyms.push(...allAr);
          }
        }
        for (const s of unit.synAnts) {
          const allAr = [s.meaningAr, ...splitGloss(s.meaningAr), ...(s.synonymsAr ?? [])];
          if (allAr.some((ar) => norm(ar) === expectedNorm)) {
            extraSynonyms.push(...allAr);
          }
        }
      } else {
        for (const v of unit.vocab) {
          if (
            norm(v.word) === expectedNorm ||
            v.synonyms.some((syn) => norm(syn) === expectedNorm)
          ) {
            extraSynonyms.push(v.word, ...v.synonyms);
          }
        }
        for (const s of unit.synAnts) {
          if (
            norm(s.word) === expectedNorm ||
            s.synonyms.some((syn) => norm(syn) === expectedNorm)
          ) {
            extraSynonyms.push(...s.synonyms);
          }
        }
      }
    }

    const mergedAccepted = Array.from(
      new Set([...(currentQuestion.acceptedAnswers ?? []), ...extraSynonyms])
    );
    const localRes = checkWrittenAnswer(trimmed, expectedAnswer, mergedAccepted);
    const exactNormalizedMatch =
      norm(trimmed).replace(/[.,!?;:"'()]/g, '').replace(/\s+/g, ' ') ===
      expectedNorm.replace(/[.,!?;:"'()]/g, '').replace(/\s+/g, ' ');

    // Fast path: exact definition match, exact/synonym match on non-definition items, or non-meaning categories (verbs/word forms)
    if (
      !isMeaningCategory ||
      (isDefinitionExplanation ? exactNormalizedMatch : localRes.isCorrect)
    ) {
      commitWrittenResult(
        isDefinitionExplanation && exactNormalizedMatch
          ? {
              isCorrect: true,
              status: 'correct',
              accuracy: 100,
              feedbackEn: 'Right! Exact match with the model definition.',
              feedbackAr: 'صَحِيحٌ! تَطَابُقٌ تَامٌّ مَعَ التَّعْرِيفِ النَّمُوذَجِيِّ.',
            }
          : localRes,
        trimmed
      );
      return;
    }

    // Semantic AI check for definitions & meaning-based answers explained in different words
    const reqId = ++requestSeqRef.current;
    setIsEvaluating(true);
    setEvalError(null);
    try {
      const aiRes = await evaluateMeaningWithAI({
        mode: isDefinitionExplanation ? 'definition' : 'quiz',
        categoryLabel: currentQuestion.categoryLabel,
        contextPrompt: currentQuestion.promptHighlight ?? currentQuestion.promptEn,
        term: isDefinitionExplanation ? currentQuestion.promptHighlight : undefined,
        userAnswer: trimmed,
        expectedAnswer,
        acceptedSynonyms: mergedAccepted,
      });
      if (reqId !== requestSeqRef.current) return;
      commitWrittenResult(
        {
          isCorrect: aiRes.isCorrect,
          status: aiRes.isCorrect ? 'correct' : 'wrong',
          accuracy: aiRes.accuracy,
          aiChecked: true,
          matchedIdeas: aiRes.matchedIdeas,
          missedIdeas: aiRes.missedIdeas,
          feedbackEn: aiRes.isCorrect
            ? `Right! ${aiRes.feedbackEn}`
            : `Wrong. ${aiRes.feedbackEn}`,
          feedbackAr: aiRes.isCorrect
            ? `صَحِيحٌ! ${aiRes.feedbackAr}`
            : `خَطَأٌ. ${aiRes.feedbackAr}`,
        },
        trimmed
      );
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

  const handleRevealWritten = () => {
    if (isAnswered || isEvaluating || !currentQuestion) return;
    requestSeqRef.current += 1;
    setWrittenResult({
      isCorrect: false,
      status: 'wrong',
      feedbackEn: 'Wrong — answer revealed',
      feedbackAr: 'خَطَأٌ — تَمَّ إِظْهَارُ الإِجَابَةِ',
    });
    setEvalError(null);
    setStreak(0);
    setAnswersLog((prev) => [
      ...prev,
      {
        question: currentQuestion,
        mode: 'written',
        userAnswerText: '(revealed)',
        correct: false,
      },
    ]);
  };

  const handleRetryCurrent = () => {
    if (!currentQuestion) return;
    requestSeqRef.current += 1;
    setSelectedOption(null);
    setWrittenInput('');
    setWrittenResult(null);
    setIsEvaluating(false);
    setEvalError(null);
    setShowHint(false);
    setAnswersLog((prev) => prev.filter((item) => item.question.id !== currentQuestion.id));
  };

  const handleNext = () => {
    requestSeqRef.current += 1;
    if (currentIndex + 1 >= questions.length) {
      setFinished(true);
      const finalScore = answersLog.filter((a) => a.correct).length;
      const pct = Math.round((finalScore / Math.max(questions.length, 1)) * 100);
      onRecordAttempt({
        id: `${unit.id}-${Date.now()}`,
        unitId: unit.id,
        category,
        score: finalScore,
        total: questions.length,
        percentage: pct,
        date: new Date().toISOString(),
      });
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setWrittenInput('');
      setWrittenResult(null);
      setIsEvaluating(false);
      setEvalError(null);
      setShowHint(false);
    }
  };

  const handleCategoryChange = (next: QuizCategory) => {
    setCategory(next);
    startFreshQuiz(next, questionCount, format);
  };

  const handleFormatChange = (next: QuestionFormat) => {
    setFormat(next);
    startFreshQuiz(category, questionCount, next);
  };

  const handleCountChange = (next: number) => {
    setQuestionCount(next);
    startFreshQuiz(category, next, format);
  };

  const showArabic = explanationMode === 'ar' || explanationMode === 'both';
  const showEnglish = explanationMode === 'en' || explanationMode === 'both';
  const expectsArabic = isArabicText(expectedAnswer);

  return (
    <div className="space-y-6">
      {/* Control Toolbar */}
      <div className="flex flex-col gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Randomized Practice Quiz (up to 100Q)
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {questions.length} unique questions · choose MCQ, Written, or a Mixed round of both.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Format Toggle: MCQ / Mixed / Written */}
            <div
              role="group"
              aria-label="Question format"
              className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1"
            >
              {(
                [
                  { id: 'mcq', label: 'MCQ' },
                  { id: 'mixed', label: 'Mixed' },
                  { id: 'written', label: 'Written' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleFormatChange(item.id)}
                  className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    format === item.id
                      ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
              {[10, 25, 50, 100].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => handleCountChange(cnt)}
                  className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-mono font-semibold tabular-nums transition-colors cursor-pointer ${
                    questionCount === cnt
                      ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cnt}Q
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => startFreshQuiz(category, questionCount, format)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>New Set</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--unit-accent-soft)] text-[var(--unit-accent-text)]'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Finished State */}
      {finished ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
            <div>
              <p className="text-xs font-medium text-[var(--unit-accent-text)]">
                Session Complete · {unit.title}
              </p>
              <h3 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                You scored {score} out of {questions.length} (
                {Math.round((score / Math.max(questions.length, 1)) * 100)}%)
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {score / Math.max(questions.length, 1) >= 0.8
                  ? 'Strong Baccalaureate readiness. Keep revising weaker units.'
                  : 'Good progress. Review the missed items below and play a freshly shuffled set.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => startFreshQuiz(category, questionCount, format)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--unit-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Play New Randomized Quiz</span>
            </button>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Answer Review
            </h4>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
              {answersLog.map((item, idx) => (
                <div key={item.question.id} className="p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-words min-w-0">
                      <span className="font-mono text-xs text-slate-400 mr-2 tabular-nums">
                        {idx + 1}.
                      </span>
                      {item.question.promptHighlight ?? item.question.promptEn}
                      <span className="ml-2 font-mono text-[11px] font-medium text-slate-400">
                        ({item.mode === 'written' ? 'written' : 'MCQ'})
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                        item.correct
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {item.correct ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" /> Correct
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" /> Review
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Correct answer:{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {item.question.options[item.question.correctIndex]}
                    </strong>
                    {item.correct && item.accuracy !== undefined && (
                      <span className="ml-2 font-mono text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {item.accuracy}% match
                      </span>
                    )}
                    {!item.correct && (
                      <>
                        {' · '}Your answer:{' '}
                        <span className="text-rose-700 dark:text-rose-400">
                          {item.userAnswerText}
                        </span>
                        {item.accuracy !== undefined && (
                          <span className="ml-1.5 font-mono text-xs text-slate-500 tabular-nums">
                            ({item.accuracy}%)
                          </span>
                        )}
                      </>
                    )}
                  </p>
                  {showEnglish && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {item.question.explanationEn}
                    </p>
                  )}
                  {showArabic && (
                    <p className="font-arabic text-xs text-slate-700 dark:text-slate-300" dir="rtl">
                      {item.question.explanationAr}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : currentQuestion ? (
        /* Active Quiz Card */
        <div
          data-no-translate={isTranslationQuestion ? 'true' : undefined}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-8 space-y-5 sm:space-y-6"
        >
          {/* Progress header */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                Question {currentIndex + 1} / {questions.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[var(--unit-accent-text)] font-semibold">
                {currentMode === 'written' ? (
                  <>
                    <PenLine className="h-3 w-3" /> Write Answer
                  </>
                ) : (
                  'Multiple Choice'
                )}
              </span>
              {isTranslationQuestion && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-400 dark:text-slate-500">
                    Translator unavailable
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-4 font-mono tabular-nums">
              <span>Score: {score}</span>
              <span>Streak: {streak}</span>
            </div>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-[var(--unit-accent)] transition-all duration-300"
              style={{
                width: `${((currentIndex + (isAnswered ? 1 : 0)) / questions.length) * 100}%`,
              }}
            />
          </div>

          {/* Prompt */}
          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {currentQuestion.promptEn}
            </p>
            {currentQuestion.promptHighlight && (
              <p className="font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-50 leading-snug break-words">
                {currentQuestion.promptHighlight}
              </p>
            )}
            {showArabic && currentQuestion.targetPos && (
              <p className="font-arabic text-sm font-semibold text-[var(--unit-accent-text)]" dir="rtl">
                نَوْعُ الكَلِمَةِ: {getArabicPosLabel(currentQuestion.targetPos)}
              </p>
            )}
            {explanationMode === 'ar' && currentQuestion.promptAr && (
              <p className="font-arabic text-base text-[var(--unit-accent-text)]" dir="rtl">
                {currentQuestion.promptAr}
              </p>
            )}
          </div>

          {/* Answer Input: Written OR MCQ */}
          {currentMode === 'written' ? (
            <form onSubmit={handleCheckWritten} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={writtenInput}
                  disabled={isAnswered || isEvaluating}
                  onChange={(e) => {
                    setWrittenInput(e.target.value);
                    if (evalError) setEvalError(null);
                  }}
                  dir={expectsArabic ? 'rtl' : 'ltr'}
                  autoComplete="off"
                  placeholder={
                    currentQuestion.categoryLabel === 'Term → Definition'
                      ? 'Explain the meaning in your own words...'
                      : expectsArabic
                      ? 'اُكْتُبِ الإِجَابَةَ أَوْ مُرَادِفًا صَحِيحًا بِالعَرَبِيَّةِ...'
                      : 'Type your answer or a synonym...'
                  }
                  className={`flex-1 min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-4 py-3 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[var(--unit-accent)] focus:outline-none disabled:opacity-75 ${
                    expectsArabic ? 'font-arabic' : ''
                  }`}
                />
                {!isAnswered && (
                  <button
                    type="submit"
                    disabled={isEvaluating}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--unit-accent)] px-6 py-3 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-70"
                  >
                    {isEvaluating && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>{isEvaluating ? 'Checking...' : 'Check Answer'}</span>
                  </button>
                )}
              </div>

              {evalError && (
                <p className="rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-200">
                  {evalError}
                </p>
              )}

              {!isAnswered && (
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <button
                    type="button"
                    disabled={isEvaluating}
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 font-semibold text-[var(--unit-accent-text)] hover:underline cursor-pointer disabled:opacity-60"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>{showHint ? 'Hide Hint' : 'Show Hint'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isEvaluating}
                    onClick={handleRevealWritten}
                    className="inline-flex min-h-[34px] items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer disabled:opacity-60"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Reveal Answer</span>
                  </button>
                  {showHint && (
                    <span
                      className={`font-mono text-xs text-slate-600 dark:text-slate-300 ${
                        expectsArabic ? 'font-arabic' : ''
                      }`}
                      dir={expectsArabic ? 'rtl' : 'ltr'}
                    >
                      Hint: {buildWrittenHint(expectedAnswer)}
                    </span>
                  )}
                </div>
              )}
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQuestion.correctIndex;
                const revealed = selectedOption !== null;
                const isArabicOption = isArabicText(opt);

                let style =
                  'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 hover:border-[var(--unit-accent)] hover:bg-[var(--unit-accent-tint)]';
                if (revealed && isCorrect) {
                  style = `border-emerald-600 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 ${
                    isSelected ? 'fx-correct' : ''
                  }`;
                } else if (revealed && isSelected && !isCorrect) {
                  style =
                    'fx-wrong border-rose-600 dark:border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-950 dark:text-rose-100';
                } else if (revealed) {
                  style =
                    'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 text-slate-400 dark:text-slate-500';
                }

                return (
                  <button
                    key={`${opt}-${idx}`}
                    type="button"
                    disabled={revealed}
                    onClick={() => handleSelectOption(idx)}
                    className={`flex min-h-[50px] items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition-colors ${
                      revealed ? 'cursor-default' : 'cursor-pointer'
                    } ${style}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs opacity-60 shrink-0">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span
                        className={`break-words ${isArabicOption ? 'font-arabic text-base' : ''}`}
                        dir={isArabicOption ? 'rtl' : 'ltr'}
                      >
                        {opt}
                      </span>
                    </div>
                    {revealed && isCorrect && (
                      <CheckCircle2 className="fx-icon-pop h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    {revealed && isSelected && !isCorrect && (
                      <XCircle className="fx-icon-pop h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Feedback Panel */}
          {isAnswered && (
            <div
              className={`rounded-xl border border-slate-200 dark:border-slate-700 bg-[var(--unit-surface-tint)] p-4 sm:p-5 space-y-3 ${
                (currentMode === 'written'
                  ? writtenResult?.isCorrect
                  : selectedOption === currentQuestion.correctIndex)
                  ? 'fx-correct'
                  : 'fx-wrong'
              }`}
            >
              {currentMode === 'written' && writtenResult ? (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <span
                      className={`inline-flex items-start gap-2 text-sm font-semibold ${
                        writtenResult.isCorrect
                          ? 'text-emerald-800 dark:text-emerald-300'
                          : 'text-rose-800 dark:text-rose-300'
                      }`}
                    >
                      {writtenResult.isCorrect ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      )}
                      <span>
                        {showEnglish ? writtenResult.feedbackEn : writtenResult.feedbackAr}
                      </span>
                    </span>

                    {writtenResult.accuracy !== undefined && (
                      <div className="text-right shrink-0">
                        <span
                          className={`font-mono text-xl font-semibold tabular-nums ${
                            writtenResult.isCorrect
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : writtenResult.accuracy >= 45
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {writtenResult.accuracy}%
                        </span>
                        <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                          Meaning Accuracy
                        </p>
                      </div>
                    )}
                  </div>

                  {writtenResult.accuracy !== undefined && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={`h-full transition-all duration-300 ${
                          writtenResult.isCorrect
                            ? 'bg-emerald-600'
                            : writtenResult.accuracy >= 45
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${writtenResult.accuracy}%` }}
                      />
                    </div>
                  )}

                  {showEnglish && showArabic && (
                    <p className="font-arabic text-xs text-slate-700 dark:text-slate-300" dir="rtl">
                      {writtenResult.feedbackAr}
                    </p>
                  )}

                  {writtenResult.aiChecked &&
                    ((writtenResult.matchedIdeas?.length ?? 0) > 0 ||
                      (writtenResult.missedIdeas?.length ?? 0) > 0) && (
                      <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                        {writtenResult.matchedIdeas && writtenResult.matchedIdeas.length > 0 && (
                          <p>
                            <strong className="text-emerald-700 dark:text-emerald-400">
                              Matched:
                            </strong>{' '}
                            {writtenResult.matchedIdeas.join(', ')}
                          </p>
                        )}
                        {writtenResult.missedIdeas && writtenResult.missedIdeas.length > 0 && (
                          <p>
                            <strong className="text-rose-700 dark:text-rose-400">
                              Missing:
                            </strong>{' '}
                            {writtenResult.missedIdeas.join(', ')}
                          </p>
                        )}
                      </div>
                    )}

                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                    Correct answer:{' '}
                    <strong
                      className={`text-slate-900 dark:text-slate-50 ${
                        expectsArabic ? 'font-arabic text-base' : ''
                      }`}
                      dir={expectsArabic ? 'rtl' : 'ltr'}
                    >
                      {expectedAnswer}
                    </strong>
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {selectedOption === currentQuestion.correctIndex ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-emerald-800 dark:text-emerald-300">
                        Right
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                      <span className="text-rose-800 dark:text-rose-300">
                        Wrong — correct answer: {expectedAnswer}
                      </span>
                    </>
                  )}
                </div>
              )}

              {showEnglish && (
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {currentQuestion.explanationEn}
                </p>
              )}
              {showArabic && (
                <p
                  className="font-arabic text-sm text-slate-800 dark:text-slate-200 leading-relaxed"
                  dir="rtl"
                >
                  {currentQuestion.explanationAr}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                {!(currentMode === 'written'
                  ? writtenResult?.isCorrect
                  : selectedOption === currentQuestion.correctIndex) && (
                  <button
                    type="button"
                    onClick={handleRetryCurrent}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Retry</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--unit-accent)] px-4 py-2 text-sm font-semibold text-[var(--unit-accent-contrast)] hover:bg-[var(--unit-accent-hover)] transition-colors cursor-pointer"
                >
                  <span>
                    {currentIndex + 1 >= questions.length ? 'View Results' : 'Next Question'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
          No questions available for this category in this unit yet. Select Mixed Quiz.
        </div>
      )}
    </div>
  );
}
