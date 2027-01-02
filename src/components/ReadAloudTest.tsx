import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Mic,
  MicOff,
  RotateCcw,
  Shuffle,
  Volume2,
} from 'lucide-react';
import { READ_ALOUD_SENTENCES, READ_ALOUD_WORDS, ReadAloudItem } from '../data/readAloudData';
import { ExplanationMode } from '../types';
import { evaluateReading, ReadingEvaluation } from '../utils/speechScorer';

interface ReadAloudTestProps {
  explanationMode: ExplanationMode;
  bestScore?: number;
  onRecordScore: (accuracy: number) => void;
  unitWords?: ReadAloudItem[];
  unitSentences?: ReadAloudItem[];
  unitTitle?: string;
  accentMode?: 'amber' | 'unit';
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionErrorEventLike {
  error: string;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function ReadAloudTest({
  explanationMode,
  bestScore,
  onRecordScore,
  unitWords,
  unitSentences,
  unitTitle,
  accentMode = 'amber',
}: ReadAloudTestProps) {
  const wordsPool = useMemo(
    () => (unitWords && unitWords.length > 0 ? unitWords : READ_ALOUD_WORDS),
    [unitWords]
  );
  const sentencesPool = useMemo(
    () => (unitSentences && unitSentences.length > 0 ? unitSentences : READ_ALOUD_SENTENCES),
    [unitSentences]
  );

  const [kind, setKind] = useState<'word' | 'sentence'>('word');
  const [accent, setAccent] = useState<'en-US' | 'en-GB'>('en-GB');
  const [index, setIndex] = useState(0);
  const [order, setOrder] = useState<number[]>(() =>
    wordsPool.map((_, i) => i)
  );
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<ReadingEvaluation | null>(null);
  const [sessionScores, setSessionScores] = useState<number[]>([]);

  const isUnitTheme = accentMode === 'unit';
  const activeBtnClass = isUnitTheme
    ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
    : 'bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950';
  const activeSoftClass = isUnitTheme
    ? 'bg-[var(--unit-accent-soft)] text-[var(--unit-accent-text)]'
    : 'bg-amber-100 text-amber-900 dark:bg-amber-400/20 dark:text-amber-200';
  const accentTextClass = isUnitTheme
    ? 'text-[var(--unit-accent-text)]'
    : 'text-amber-700 dark:text-amber-300';
  const focusBorderClass = isUnitTheme
    ? 'hover:border-[var(--unit-accent)]'
    : 'hover:border-amber-500';

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const supportsSpeechRec = useMemo(() => getSpeechRecognitionCtor() !== null, []);
  const supportsTts = useMemo(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window,
    []
  );

  const items: ReadAloudItem[] = kind === 'word' ? wordsPool : sentencesPool;
  const safeOrderIdx = order.length > 0 ? order[index % order.length] % items.length : 0;
  const currentItem = items[safeOrderIdx];

  const showEn = explanationMode === 'en' || explanationMode === 'both';
  const showAr = explanationMode === 'ar' || explanationMode === 'both';

  useEffect(() => {
    setOrder(wordsPool.map((_, i) => i));
    setIndex(0);
    setKind('word');
    setSessionScores([]);
    setEvaluation(null);
    setTranscript('');
    setManualInput('');
    setMicError(null);
  }, [wordsPool]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  const resetForItem = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
    setTranscript('');
    setManualInput('');
    setMicError(null);
    setEvaluation(null);
  };

  const handleSwitchKind = (next: 'word' | 'sentence') => {
    setKind(next);
    const list = next === 'word' ? wordsPool : sentencesPool;
    setOrder(list.map((_, i) => i));
    setIndex(0);
    resetForItem();
  };

  const handleShuffle = () => {
    const shuffled = items
      .map((_, i) => i)
      .sort(() => Math.random() - 0.5);
    setOrder(shuffled);
    setIndex(0);
    resetForItem();
  };

  const speakTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (speakTimerRef.current !== null) {
        window.clearTimeout(speakTimerRef.current);
        speakTimerRef.current = null;
      }
    };
  }, []);

  const speakModel = (rate = 1) => {
    if (!supportsTts || !currentItem) return;
    try {
      const synth = window.speechSynthesis;
      if (speakTimerRef.current !== null) {
        window.clearTimeout(speakTimerRef.current);
        speakTimerRef.current = null;
      }
      const speakNow = () => {
        try {
          if (synth.paused) synth.resume();
          const utterance = new SpeechSynthesisUtterance(currentItem.text);
          utterance.lang = accent;
          utterance.rate = rate;
          const voices = synth.getVoices();
          const matched =
            voices.find((v) => v.lang.toLowerCase() === accent.toLowerCase()) ??
            voices.find((v) => v.lang.toLowerCase().startsWith('en'));
          if (matched) utterance.voice = matched;
          synth.speak(utterance);
        } catch {
          // ignore synthesis issues
        }
      };
      if (synth.speaking || synth.pending) {
        synth.cancel();
        speakTimerRef.current = window.setTimeout(speakNow, 60);
      } else {
        speakNow();
      }
    } catch {
      // ignore synthesis issues
    }
  };

  const finishEvaluation = (spoken: string) => {
    if (!currentItem) return;
    const result = evaluateReading(currentItem.text, spoken);
    setEvaluation(result);
    const updated = [...sessionScores, result.accuracy];
    setSessionScores(updated);
    const avg = Math.round(updated.reduce((s, n) => s + n, 0) / updated.length);
    onRecordScore(Math.max(result.accuracy, avg));
  };

  const startListening = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicError(
        'Voice recognition is not supported in this browser. You can use Chrome/Edge or type what you pronounced below to check accuracy.'
      );
      return;
    }

    setMicError(null);
    setEvaluation(null);
    setTranscript('');

    const rec = new Ctor();
    rec.lang = accent;
    rec.interimResults = true;
    rec.continuous = kind === 'sentence';
    rec.maxAlternatives = 1;

    let latestTranscript = '';

    rec.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript + ' ';
      }
      latestTranscript = combined.trim();
      setTranscript(latestTranscript);
    };

    rec.onerror = (event) => {
      setListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicError(
          'Microphone permission was denied. Allow microphone access in your browser settings and try again.'
        );
      } else if (event.error === 'no-speech') {
        setMicError('No speech detected. Press Speak and read aloud clearly.');
      } else {
        setMicError(`Microphone issue (${event.error}). Try again or use manual check below.`);
      }
    };

    rec.onend = () => {
      setListening(false);
      if (latestTranscript.trim().length > 0) {
        finishEvaluation(latestTranscript);
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setMicError('Could not start the microphone. Please click Speak again.');
    }
  };

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  };

  const handleManualCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    setTranscript(manualInput.trim());
    finishEvaluation(manualInput.trim());
  };

  const sessionAvg =
    sessionScores.length > 0
      ? Math.round(sessionScores.reduce((s, n) => s + n, 0) / sessionScores.length)
      : null;

  return (
    <div className="space-y-5 sm:space-y-6">
      {unitTitle && (
        <div className="flex flex-col gap-1 border-b border-slate-200 dark:border-slate-800 pb-4">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Read Aloud Test — {unitTitle} Vocabulary
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Listen to each word or sentence from this unit, read it out loud, and get your accuracy percentage with instant hints.
          </p>
        </div>
      )}

      {/* Grading Threshold Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-emerald-800 dark:text-emerald-300">
              Above 75% — Succeed
            </p>
            <p className="text-slate-600 dark:text-slate-400">
              Clear, accurate reading. Ready for the next item.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-800 dark:text-amber-300">
              40% to 75% — Work More
            </p>
            <p className="text-slate-600 dark:text-slate-400">
              Good progress, practice the highlighted words again.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <HelpCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-rose-800 dark:text-rose-300">
              Under 40% — Do It Again
            </p>
            <p className="text-slate-600 dark:text-slate-400">
              Retry using the slow audio and pronunciation hints.
            </p>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="inline-flex w-full sm:w-auto items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => handleSwitchKind('word')}
            className={`flex-1 sm:flex-none min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
              kind === 'word'
                ? activeBtnClass
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Words ({wordsPool.length})
          </button>
          <button
            type="button"
            onClick={() => handleSwitchKind('sentence')}
            className={`flex-1 sm:flex-none min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
              kind === 'sentence'
                ? activeBtnClass
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Sentences ({sentencesPool.length})
          </button>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5">
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 text-xs">
            <button
              type="button"
              onClick={() => setAccent('en-GB')}
              className={`min-h-[34px] rounded-md px-3 py-1 font-semibold cursor-pointer ${
                accent === 'en-GB'
                  ? activeSoftClass
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              UK
            </button>
            <button
              type="button"
              onClick={() => setAccent('en-US')}
              className={`min-h-[34px] rounded-md px-3 py-1 font-semibold cursor-pointer ${
                accent === 'en-US'
                  ? activeSoftClass
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              US
            </button>
          </div>
          <button
            type="button"
            onClick={handleShuffle}
            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 ${focusBorderClass} cursor-pointer whitespace-nowrap`}
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>Shuffle</span>
          </button>
        </div>
      </div>

      {/* Main Speaking Stage */}
      {currentItem && (
        <section className="mx-auto max-w-4xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-8 space-y-5 sm:space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums break-words">
              {kind === 'word' ? 'Word' : 'Sentence'} {(index % items.length) + 1} / {items.length} ·{' '}
              {currentItem.focusTag}
            </span>
            <span className="font-mono tabular-nums">
              {sessionAvg !== null ? `Session avg: ${sessionAvg}%` : ''}
              {sessionAvg !== null && bestScore !== undefined ? ' · ' : ''}
              {bestScore !== undefined ? `Best: ${bestScore}%` : ''}
            </span>
          </div>

          <div className="text-center space-y-2.5 sm:space-y-3 py-2 sm:py-4">
            <p
              className={`font-display font-semibold text-slate-900 dark:text-slate-50 leading-snug break-words ${
                kind === 'word'
                  ? 'text-3xl sm:text-4xl lg:text-5xl'
                  : 'text-xl sm:text-2xl lg:text-3xl'
              }`}
            >
              {currentItem.text}
            </p>
            <p className={`font-mono text-xs sm:text-sm break-words ${accentTextClass}`}>
              {currentItem.phoneticHint}
            </p>
            {showAr && (
              <p className="font-arabic text-sm sm:text-base text-slate-600 dark:text-slate-400" dir="rtl">
                {currentItem.meaningAr}
              </p>
            )}
          </div>

          {/* Listen & Record Controls */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            {supportsTts && (
              <>
                <button
                  type="button"
                  onClick={() => speakModel(1)}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 ${focusBorderClass} cursor-pointer`}
                >
                  <Volume2 className={`h-4 w-4 ${accentTextClass}`} />
                  <span>Listen (1x)</span>
                </button>
                <button
                  type="button"
                  onClick={() => speakModel(0.7)}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 ${focusBorderClass} cursor-pointer`}
                >
                  <Volume2 className="h-4 w-4 text-slate-500" />
                  <span>Slow (0.7x)</span>
                </button>
              </>
            )}

            {!listening ? (
              <button
                type="button"
                onClick={startListening}
                className={`col-span-2 sm:col-span-1 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg px-6 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer ${activeBtnClass}`}
              >
                <Mic className="h-4 w-4" />
                <span>{evaluation ? 'Read Aloud Again' : 'Read Aloud'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopListening}
                className="col-span-2 sm:col-span-1 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 transition-colors cursor-pointer"
              >
                <MicOff className="h-4 w-4" />
                <span>Stop &amp; Check</span>
              </button>
            )}
          </div>

          {listening && (
            <div className="rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-4 text-center space-y-1">
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                Listening... Speak clearly now
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-200 min-h-[1.25rem] break-words">
                {transcript || 'Waiting for voice...'}
              </p>
            </div>
          )}

          {micError && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs text-rose-800 dark:text-rose-200">
              {micError}
            </div>
          )}

          {/* Evaluation Result */}
          {evaluation && (
            <div
              className={`rounded-xl border p-4 sm:p-5 space-y-4 ${
                evaluation.tier === 'succeed'
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/35'
                  : evaluation.tier === 'work_more'
                  ? 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/35'
                  : 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/35'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {evaluation.tier === 'succeed' ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : evaluation.tier === 'work_more' ? (
                    <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
                  ) : (
                    <RotateCcw className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Reading Result
                    </p>
                    <h3 className="font-display text-lg sm:text-2xl font-semibold text-slate-900 dark:text-slate-50 truncate">
                      {evaluation.tierLabel}
                    </h3>
                  </div>
                </div>
                <p
                  className={`font-mono text-2xl sm:text-3xl font-semibold tabular-nums shrink-0 ${
                    evaluation.tier === 'succeed'
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : evaluation.tier === 'work_more'
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {evaluation.accuracy}%
                </p>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-white/80 dark:bg-slate-800">
                <div
                  className={`h-full transition-all duration-300 ${
                    evaluation.tier === 'succeed'
                      ? 'bg-emerald-600'
                      : evaluation.tier === 'work_more'
                      ? 'bg-amber-500'
                      : 'bg-rose-600'
                  }`}
                  style={{ width: `${evaluation.accuracy}%` }}
                />
              </div>

              {showEn && (
                <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {evaluation.tierMessageEn}
                </p>
              )}
              {showAr && (
                <p className="font-arabic text-sm text-slate-800 dark:text-slate-200" dir="rtl">
                  {evaluation.tierMessageAr}
                </p>
              )}

              {/* Word-by-word feedback */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 break-words">
                  Heard: “{transcript}”
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {evaluation.words.map((w, idx) => (
                    <span
                      key={`${w.target}-${idx}`}
                      className={`rounded-md px-2 py-1 text-xs font-mono font-semibold ${
                        w.status === 'matched'
                          ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200'
                          : w.status === 'close'
                          ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200'
                          : 'bg-rose-100 text-rose-900 dark:bg-rose-900/60 dark:text-rose-200 line-through'
                      }`}
                      title={
                        w.spoken
                          ? `Heard "${w.spoken}" (${Math.round(w.similarity * 100)}%)`
                          : 'Missed'
                      }
                    >
                      {w.target}
                    </span>
                  ))}
                </div>
              </div>

              {/* Mandatory pronunciation hints when < 75% (especially < 40%) */}
              {evaluation.tier !== 'succeed' && (
                <div className="rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 p-3.5 sm:p-4 space-y-1.5 text-xs">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    Pronunciation Hints ({currentItem.stressHint})
                  </p>
                  {showEn && (
                    <p className="text-slate-700 dark:text-slate-300">{currentItem.tipEn}</p>
                  )}
                  {showAr && (
                    <p className="font-arabic text-slate-700 dark:text-slate-300" dir="rtl">
                      {currentItem.tipAr}
                    </p>
                  )}
                </div>
              )}

              {evaluation.tier === 'try_again' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={resetForItem}
                    className="inline-flex w-full sm:w-auto min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Do It Again Now</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Fallback manual check if browser mic isn't available or had an error */}
          {(!supportsSpeechRec || micError) && (
            <form onSubmit={handleManualCheck} className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {!supportsSpeechRec
                  ? 'Browser voice input unavailable — type what you read to test the accuracy checker:'
                  : 'Having trouble with the microphone? Type what you pronounced below to check accuracy:'}
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="Type the word or sentence..."
                  className="flex-1 min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className={`min-h-[42px] rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${activeBtnClass}`}
                >
                  Check %
                </button>
              </div>
            </form>
          )}

          {/* Navigation Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => {
                setIndex((i) => (i - 1 + items.length) % items.length);
                resetForItem();
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIndex((i) => (i + 1) % items.length);
                resetForItem();
              }}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${activeBtnClass}`}
            >
              <span>Next {kind === 'word' ? 'Word' : 'Sentence'}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
