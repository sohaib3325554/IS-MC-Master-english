import { FormEvent, useEffect, useState } from 'react';
import { Clock, Languages, Loader2, Search, Volume2, X } from 'lucide-react';
import {
  loadTranslationHistory,
  speakWordText,
  translateWord,
  WordTranslation,
} from '../utils/wordTranslator';

interface TranslatorModalProps {
  isOpen: boolean;
  initialQuery?: string;
  onClose: () => void;
}

export function TranslatorModal({ isOpen, initialQuery, onClose }: TranslatorModalProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<WordTranslation | null>(null);
  const [history, setHistory] = useState<WordTranslation[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setHistory(loadTranslationHistory());
    const trimmed = initialQuery?.trim() ?? '';
    if (trimmed) {
      setQuery(trimmed);
      void runSearch(trimmed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialQuery]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const runSearch = async (text: string) => {
    const cleaned = text.trim();
    if (!cleaned) {
      setError('Type an English or Arabic word or short phrase first.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await translateWord(cleaned);
      setResult(res);
      setHistory(loadTranslationHistory());
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Could not translate right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  if (!isOpen) return null;

  return (
    <div
      data-translator-ui="true"
      className="fixed inset-0 z-[100] flex items-start justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-6 pt-10 sm:pt-16 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="English-Arabic Translator"
        className="fx-popup-in w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400">
              <Languages className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50 leading-tight">
                EN ↔ AR Translator
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hold any word on the page for 2s to translate it in place
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close translator"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type an English or Arabic word..."
                className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60 transition-colors cursor-pointer shrink-0"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <span>Translate</span>}
            </button>
          </form>

          {error && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {result && (
            <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/40 dark:bg-red-950/20 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-xl font-bold text-red-600 dark:text-red-400">
                    {result.word}
                  </span>
                  {result.pos !== 'other' && (
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                      {result.pos}
                      {result.posAr ? ` · ${result.posAr}` : ''}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => speakWordText(result.word)}
                  aria-label="Listen to pronunciation"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-red-400 cursor-pointer shrink-0"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>

              {result.translationAr && (
                <p
                  dir="rtl"
                  className="font-arabic text-lg font-semibold text-slate-900 dark:text-slate-50 leading-relaxed"
                >
                  {result.translationAr}
                </p>
              )}

              {result.translationEn && (
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {result.translationEn}
                </p>
              )}

              {(result.synonymsEn.length > 0 || result.synonymsAr.length > 0) && (
                <div className="border-t border-red-200/60 dark:border-red-900/40 pt-3 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Synonyms · مُرَادِفَاتٌ
                  </p>
                  {result.synonymsEn.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {result.synonymsEn.map((syn) => (
                        <button
                          key={syn}
                          type="button"
                          onClick={() => {
                            setQuery(syn);
                            void runSearch(syn);
                          }}
                          className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-red-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        >
                          {syn}
                        </button>
                      ))}
                    </div>
                  )}
                  {result.synonymsAr.length > 0 && (
                    <div className="flex flex-wrap gap-1.5" dir="rtl">
                      {result.synonymsAr.map((syn) => (
                        <button
                          key={syn}
                          type="button"
                          onClick={() => {
                            setQuery(syn);
                            void runSearch(syn);
                          }}
                          className="font-arabic rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200 hover:border-red-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        >
                          {syn}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {result.exampleEn && (
                <p className="border-t border-red-200/60 dark:border-red-900/40 pt-2.5 text-xs italic text-slate-600 dark:text-slate-400">
                  “{result.exampleEn}”
                </p>
              )}
            </div>
          )}

          {history.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                <span>Recent lookups</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {history.map((item) => (
                  <button
                    key={item.word}
                    type="button"
                    onClick={() => {
                      setQuery(item.word);
                      setResult(item);
                      setError(null);
                    }}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200 hover:border-red-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                  >
                    {item.word}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
