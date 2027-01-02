import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { BacUnit, ExplanationMode } from '../../types';

interface TranslationModuleProps {
  unit: BacUnit;
  explanationMode: ExplanationMode;
}

export function TranslationModule({ unit, explanationMode }: TranslationModuleProps) {
  const [view, setView] = useState<'phrases' | 'paragraphs'>('paragraphs');
  const [direction, setDirection] = useState<'en-ar' | 'ar-en'>('en-ar');
  const [revealedIds, setRevealedIds] = useState<string[]>([]);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const revealAll = () => {
    const targetIds =
      view === 'phrases' ? unit.phrases.map((p) => p.id) : unit.paragraphs.map((p) => p.id);
    const allShown = targetIds.every((id) => revealedIds.includes(id));
    setRevealedIds(allShown ? [] : targetIds);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Translating Phrases &amp; Paragraphs
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Practice natural translation both ways. Try translating mentally first, then reveal the model answer.
            </p>
          </div>
          <button
            type="button"
            onClick={revealAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Toggle All Answers</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setView('paragraphs')}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                view === 'paragraphs'
                  ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Full Paragraphs ({unit.paragraphs.length})
            </button>
            <button
              type="button"
              onClick={() => setView('phrases')}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                view === 'phrases'
                  ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Key Phrases ({unit.phrases.length})
            </button>
          </div>

          <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setDirection('en-ar')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                direction === 'en-ar'
                  ? 'bg-[var(--unit-accent-soft)] text-[var(--unit-accent-text)]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              English → Arabic
            </button>
            <button
              type="button"
              onClick={() => setDirection('ar-en')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                direction === 'ar-en'
                  ? 'bg-[var(--unit-accent-soft)] text-[var(--unit-accent-text)]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Arabic → English
            </button>
          </div>
        </div>
      </div>

      {view === 'paragraphs' ? (
        <div className="space-y-6">
          {unit.paragraphs.map((par) => {
            const shown = explanationMode === 'both' || revealedIds.includes(par.id);
            const showPromptEn = direction === 'en-ar';
            return (
              <article
                key={par.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[var(--unit-accent-text)]">{par.topic}</p>
                    <h3 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-50">
                      {par.title}
                    </h3>
                  </div>
                  {explanationMode !== 'both' && (
                    <button
                      type="button"
                      onClick={() => toggleReveal(par.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[var(--unit-accent)] cursor-pointer"
                    >
                      {shown ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      <span>{shown ? 'Hide Translation' : 'Reveal Translation'}</span>
                    </button>
                  )}
                </div>

                {/* Source text */}
                <p
                  data-no-translate={!shown ? 'true' : undefined}
                  className={
                    showPromptEn
                      ? 'text-[15px] leading-relaxed text-slate-800 dark:text-slate-200'
                      : 'font-arabic text-base leading-loose text-slate-800 dark:text-slate-200'
                  }
                  dir={showPromptEn ? 'ltr' : 'rtl'}
                >
                  {showPromptEn ? par.en : par.ar}
                </p>

                {/* Target translation */}
                {shown ? (
                  <div className="rounded-xl bg-[var(--unit-surface-tint)] border border-slate-200/80 dark:border-slate-700/80 p-5">
                    <p className="mb-2 text-xs font-semibold text-[var(--unit-accent-text)]">
                      {showPromptEn ? 'Arabic Translation' : 'English Translation'}
                    </p>
                    <p
                      className={
                        showPromptEn
                          ? 'font-arabic text-base leading-loose text-slate-900 dark:text-slate-100'
                          : 'text-[15px] leading-relaxed text-slate-900 dark:text-slate-100'
                      }
                      dir={showPromptEn ? 'rtl' : 'ltr'}
                    >
                      {showPromptEn ? par.ar : par.en}
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleReveal(par.id)}
                    className="w-full rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:border-[var(--unit-accent)] hover:text-[var(--unit-accent-text)] cursor-pointer transition-colors"
                  >
                    Click to reveal model translation
                  </button>
                )}

                {/* Key Vocabulary Breakdown */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    Key expressions
                  </p>
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
                    {par.keyTerms.map((term) => (
                      <span key={term.en} className="text-slate-700 dark:text-slate-300">
                        <strong className="text-slate-900 dark:text-slate-100">{term.en}</strong>
                        <span className="mx-1.5 text-slate-400">=</span>
                        <span className="font-arabic">{term.ar}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {unit.phrases.map((phrase) => {
            const shown = explanationMode === 'both' || revealedIds.includes(phrase.id);
            const showPromptEn = direction === 'en-ar';
            return (
              <div key={phrase.id} className="p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{phrase.context}</span>
                  {explanationMode !== 'both' && (
                    <button
                      type="button"
                      onClick={() => toggleReveal(phrase.id)}
                      className="inline-flex items-center gap-1 font-semibold text-[var(--unit-accent-text)] cursor-pointer"
                    >
                      {shown ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      <span>{shown ? 'Hide' : 'Reveal'}</span>
                    </button>
                  )}
                </div>

                <p
                  data-no-translate={!shown ? 'true' : undefined}
                  className={
                    showPromptEn
                      ? 'text-base font-medium text-slate-900 dark:text-slate-100'
                      : 'font-arabic text-base font-medium text-slate-900 dark:text-slate-100'
                  }
                  dir={showPromptEn ? 'ltr' : 'rtl'}
                >
                  {showPromptEn ? phrase.en : phrase.ar}
                </p>

                {shown && (
                  <p
                    className={
                      showPromptEn
                        ? 'font-arabic text-base text-[var(--unit-accent-text)]'
                        : 'text-sm font-medium text-[var(--unit-accent-text)]'
                    }
                    dir={showPromptEn ? 'rtl' : 'ltr'}
                  >
                    {showPromptEn ? phrase.ar : phrase.en}
                  </p>
                )}

                <p className="text-xs text-slate-500 dark:text-slate-400">{phrase.usageNote}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
