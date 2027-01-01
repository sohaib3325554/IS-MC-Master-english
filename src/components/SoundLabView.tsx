import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Mic,
  RotateCcw,
  Shuffle,
  Volume2,
  XCircle,
} from 'lucide-react';
import { SOUND_TOPICS, SoundTopicId } from '../data/soundLabData';
import { ExplanationMode, ProgressState } from '../types';
import { playAnswerSound } from '../utils/feedbackEffects';
import { ReadAloudTest } from './ReadAloudTest';

type ActiveSoundTab = SoundTopicId | 'read_aloud';

interface SoundLabViewProps {
  explanationMode: ExplanationMode;
  progress: ProgressState;
  onRecordSoundScore: (topicId: string, percentage: number) => void;
  onBackToUnits: () => void;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function SoundLabView({
  explanationMode,
  progress,
  onRecordSoundScore,
  onBackToUnits,
}: SoundLabViewProps) {
  const [activeTab, setActiveTab] = useState<ActiveSoundTab>('final_ed');
  const [mode, setMode] = useState<'lesson' | 'quiz'>('lesson');
  const [quizSeed, setQuizSeed] = useState(1);
  const [qIndex, setQIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const isReadAloud = activeTab === 'read_aloud';
  const topic = useMemo(
    () =>
      SOUND_TOPICS.find((t) => t.id === (activeTab === 'read_aloud' ? 'final_ed' : activeTab)) ??
      SOUND_TOPICS[0],
    [activeTab]
  );

  const quizQuestions = useMemo(() => {
    return shuffle(topic.questions).slice(0, Math.min(20, topic.questions.length));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic.id, quizSeed]);

  const currentQ = quizQuestions[qIndex];
  const showEn = explanationMode === 'en' || explanationMode === 'both';
  const showAr = explanationMode === 'ar' || explanationMode === 'both';

  const switchTopic = (id: ActiveSoundTab) => {
    setActiveTab(id);
    setMode('lesson');
    setQIndex(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
  };

  const startQuiz = () => {
    setQuizSeed((s) => s + 1);
    setQIndex(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
    setMode('quiz');
  };

  const handlePick = (idx: number) => {
    if (picked !== null || !currentQ) return;
    setPicked(idx);
    const isCorrect = idx === currentQ.correctIndex;
    playAnswerSound(isCorrect);
    if (isCorrect) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (qIndex + 1 >= quizQuestions.length) {
      const pct = Math.round((score / Math.max(quizQuestions.length, 1)) * 100);
      onRecordSoundScore(topic.id, pct);
      setFinished(true);
    } else {
      setQIndex((i) => i + 1);
      setPicked(null);
    }
  };

  return (
    <main className="mx-auto max-w-6xl xl:max-w-7xl px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 pb-20">
      {/* Header Banner */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-white p-5 sm:p-8 lg:p-10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToUnits}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Curriculum Units</span>
          </button>
          <span className="text-xs font-medium text-slate-300">
            Standalone Phonetics Hub · Independent of Curriculum Units
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Volume2 className="h-4 w-4" />
              <span>Baccalaureate Sound Lab</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              Pronunciation, Stress &amp; Intonation
            </h1>
            <p className="font-arabic text-base text-slate-200" dir="rtl">
              مختبر الصوتيات المستقل — نطق -ed و -s، النبرة والمقاطع، التنغيم، والحروف الصامتة
            </p>
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 shrink-0">
            {!isReadAloud && (
              <button
                type="button"
                onClick={() => switchTopic('read_aloud')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Mic className="h-4 w-4 text-amber-300" />
                <span>Read Aloud Test</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isReadAloud) {
                  setActiveTab('final_ed');
                }
                startQuiz();
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="h-4 w-4" />
              <span>Start {topic.title.split(' ')[0]} Quiz</span>
            </button>
          </div>
        </div>
      </section>

      {/* Topic Selector Tabs */}
      <nav aria-label="Sound topics" className="border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3">
          {SOUND_TOPICS.map((item) => {
            const active = item.id === activeTab;
            const best = progress.soundScores[item.id]?.bestPercentage;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTopic(item.id)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                <span>{item.title}</span>
                {best !== undefined && (
                  <span className="font-mono text-[11px] opacity-80 tabular-nums">
                    {best}%
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => switchTopic('read_aloud')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
              isReadAloud
                ? 'bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            <span>Read Aloud Test</span>
            {progress.soundScores['read_aloud']?.bestPercentage !== undefined && (
              <span className="font-mono text-[11px] opacity-80 tabular-nums">
                {progress.soundScores['read_aloud'].bestPercentage}%
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* Heading & Lesson vs Quiz Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {isReadAloud ? 'Read Aloud Speaking Test' : topic.title}
          </h2>
          {showAr && (
            <p className="font-arabic text-sm text-amber-700 dark:text-amber-300 mt-0.5" dir="rtl">
              {isReadAloud
                ? 'اختبار القراءة بصوت عالٍ — قياس دقة النطق بالنسبة المئوية مع تلميحات'
                : topic.titleAr}
            </p>
          )}
        </div>
        {!isReadAloud && (
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setMode('lesson')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                mode === 'lesson'
                  ? 'bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Lesson &amp; Rules
            </button>
            <button
              type="button"
              onClick={startQuiz}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                mode === 'quiz'
                  ? 'bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Practice Quiz ({topic.questions.length})
            </button>
          </div>
        )}
      </div>

      {isReadAloud ? (
        <ReadAloudTest
          explanationMode={explanationMode}
          bestScore={progress.soundScores['read_aloud']?.bestPercentage}
          onRecordScore={(accuracy) => onRecordSoundScore('read_aloud', accuracy)}
        />
      ) : mode === 'lesson' ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            {showEn && (
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
                {topic.overviewEn}
              </p>
            )}
            {showAr && (
              <p className="font-arabic text-sm sm:text-base text-slate-800 dark:text-slate-200 leading-loose" dir="rtl">
                {topic.overviewAr}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {topic.groups.map((grp) => (
              <section
                key={grp.label}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                  {grp.label}
                </h3>
                {showEn && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {grp.ruleEn}
                  </p>
                )}
                {showAr && (
                  <p className="font-arabic text-xs text-amber-800 dark:text-amber-300 leading-relaxed" dir="rtl">
                    {grp.ruleAr}
                  </p>
                )}
                <div className="border-t border-slate-200 dark:border-slate-800 pt-3 flex flex-wrap gap-x-3 gap-y-2 text-sm font-mono text-slate-800 dark:text-slate-200">
                  {grp.words.map((w) => (
                    <span key={w}>{w}</span>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      ) : finished ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
          <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
            Sound Quiz Complete · {topic.title}
          </p>
          <h3 className="font-display text-3xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {score} / {quizQuestions.length} (
            {Math.round((score / Math.max(quizQuestions.length, 1)) * 100)}%)
          </h3>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={startQuiz}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-amber-400 px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retry Shuffled Quiz</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('lesson')}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Review Rules
            </button>
          </div>
        </div>
      ) : currentQ ? (
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            <span>
              Question {qIndex + 1} / {quizQuestions.length}
            </span>
            <span>Score: {score}</span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-amber-500 transition-all"
              style={{ width: `${((qIndex + (picked !== null ? 1 : 0)) / quizQuestions.length) * 100}%` }}
            />
          </div>

          <div className="space-y-2 text-center py-2">
            <p className="text-sm text-slate-600 dark:text-slate-400">{currentQ.prompt}</p>
            <p className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50">
              {currentQ.target}
            </p>
          </div>

          <div
            className={`grid gap-3 ${
              currentQ.options.length === 4 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {currentQ.options.map((opt, idx) => {
              const isSelected = picked === idx;
              const isCorrect = idx === currentQ.correctIndex;
              let style =
                'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:border-amber-500';
              if (picked !== null && isCorrect) {
                style = `border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100 ${
                  isSelected ? 'fx-correct' : ''
                }`;
              } else if (picked !== null && isSelected && !isCorrect) {
                style =
                  'fx-wrong border-rose-600 bg-rose-50 dark:bg-rose-950/60 text-rose-950 dark:text-rose-100';
              }
              return (
                <button
                  key={`${opt}-${idx}`}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => handlePick(idx)}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3.5 text-sm font-mono font-semibold transition-colors cursor-pointer ${style}`}
                >
                  <span>{opt}</span>
                  {picked !== null && isCorrect && (
                    <CheckCircle2 className="fx-icon-pop h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {picked !== null && isSelected && !isCorrect && (
                    <XCircle className="fx-icon-pop h-4 w-4 text-rose-600 dark:text-rose-400" />
                  )}
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div
              className={`rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2 text-sm ${
                picked === currentQ.correctIndex ? 'fx-correct' : 'fx-wrong'
              }`}
            >
              {showEn && (
                <p className="text-slate-700 dark:text-slate-200">{currentQ.explanationEn}</p>
              )}
              {showAr && (
                <p className="font-arabic text-slate-800 dark:text-slate-200" dir="rtl">
                  {currentQ.explanationAr}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                {picked !== currentQ.correctIndex && (
                  <button
                    type="button"
                    onClick={() => setPicked(null)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Retry</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleNext}
                  className="rounded-lg bg-slate-900 dark:bg-amber-400 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 cursor-pointer"
                >
                  {qIndex + 1 >= quizQuestions.length ? 'Finish Quiz' : 'Next Word'}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </main>
  );
}
