import { useState } from 'react';
import { Menu, Moon, Sun, Volume2, VolumeX, X } from 'lucide-react';

interface HeaderProps {
  theme: 'light' | 'dark';
  sfxEnabled: boolean;
  activeSection: 'units' | 'sounds';
  onToggleTheme: () => void;
  onToggleSfx: () => void;
  onSelectUnits: () => void;
  onSelectEthics: () => void;
  onOpenSoundLab: () => void;
  onOpenTranslator: () => void;
  translatorDisabled?: boolean;
  onOpenProgress: () => void;
}

export function Header({
  theme,
  sfxEnabled,
  activeSection,
  onToggleTheme,
  onToggleSfx,
  onSelectUnits,
  onSelectEthics,
  onOpenSoundLab,
  onOpenTranslator,
  translatorDisabled = false,
  onOpenProgress,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const runAndClose = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/95 transition-colors">
      <div className="mx-auto flex h-16 max-w-6xl xl:max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => runAndClose(onSelectEthics)}
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--unit-accent)] rounded-sm"
        >
          BacMaster
        </button>

        {/* Zone 2: Clean single-line text navigation links (tablet/desktop) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <button
            type="button"
            onClick={onSelectUnits}
            className={`whitespace-nowrap shrink-0 cursor-pointer hover:text-slate-900 dark:hover:text-white underline-offset-8 hover:underline transition-colors ${
              activeSection === 'units'
                ? 'text-slate-900 dark:text-white underline'
                : ''
            }`}
          >
            Units
          </button>
          <button
            type="button"
            onClick={onSelectEthics}
            className="whitespace-nowrap shrink-0 cursor-pointer hover:text-slate-900 dark:hover:text-white underline-offset-8 hover:underline transition-colors"
          >
            Ethics Focus
          </button>
          <button
            type="button"
            onClick={onOpenSoundLab}
            className={`whitespace-nowrap shrink-0 cursor-pointer hover:text-slate-900 dark:hover:text-white underline-offset-8 hover:underline transition-colors ${
              activeSection === 'sounds'
                ? 'text-amber-700 dark:text-amber-300 underline'
                : ''
            }`}
          >
            Sound Lab
          </button>
          <button
            type="button"
            disabled={translatorDisabled}
            onClick={onOpenTranslator}
            title={
              translatorDisabled
                ? 'Translator is unavailable during EN ↔ AR translation questions'
                : 'Open EN ↔ AR Translator'
            }
            className={`whitespace-nowrap shrink-0 underline-offset-8 transition-colors ${
              translatorDisabled
                ? 'opacity-40 cursor-not-allowed'
                : 'cursor-pointer hover:text-red-600 dark:hover:text-red-400 hover:underline'
            }`}
          >
            Translator
          </button>
          <button
            type="button"
            onClick={onOpenProgress}
            className="whitespace-nowrap shrink-0 cursor-pointer hover:text-slate-900 dark:hover:text-white underline-offset-8 hover:underline transition-colors"
          >
            Progress
          </button>
        </nav>

        {/* Zone 3: Sound toggle + theme toggle + mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSfx}
            aria-label={sfxEnabled ? 'Mute answer sound effects' : 'Enable answer sound effects'}
            title={sfxEnabled ? 'Sound effects on' : 'Sound effects muted'}
            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--unit-accent)]"
          >
            {sfxEnabled ? (
              <Volume2 className="h-4 w-4 text-[var(--unit-accent-text)]" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex min-h-[38px] items-center gap-1.5 sm:gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 sm:px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--unit-accent)]"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-slate-600" />
                <span>Dark</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="inline-flex md:hidden min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile collapsible navigation drawer */}
      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-2 space-y-1"
        >
          <button
            type="button"
            onClick={() => runAndClose(onSelectUnits)}
            className={`flex w-full items-center rounded-lg px-3 py-3 text-left text-sm font-semibold cursor-pointer ${
              activeSection === 'units'
                ? 'bg-[var(--unit-accent-soft)] text-[var(--unit-accent-text)]'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900'
            }`}
          >
            Units (3AS Scientific)
          </button>
          <button
            type="button"
            onClick={() => runAndClose(onSelectEthics)}
            className="flex w-full items-center rounded-lg px-3 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer"
          >
            Ethics in Business Focus
          </button>
          <button
            type="button"
            onClick={() => runAndClose(onOpenSoundLab)}
            className={`flex w-full items-center rounded-lg px-3 py-3 text-left text-sm font-semibold cursor-pointer ${
              activeSection === 'sounds'
                ? 'bg-amber-100 text-amber-900 dark:bg-amber-400/20 dark:text-amber-200'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900'
            }`}
          >
            Sound Lab (Rules &amp; Phonetics)
          </button>
          <button
            type="button"
            disabled={translatorDisabled}
            onClick={() => runAndClose(onOpenTranslator)}
            className={`flex w-full items-center rounded-lg px-3 py-3 text-left text-sm font-semibold ${
              translatorDisabled
                ? 'text-slate-400 dark:text-slate-500 opacity-60 cursor-not-allowed'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer'
            }`}
          >
            {translatorDisabled
              ? 'Translator (Off on EN↔AR questions)'
              : 'Translator (Hold any word 2s)'}
          </button>
          <button
            type="button"
            onClick={() => runAndClose(onOpenProgress)}
            className="flex w-full items-center rounded-lg px-3 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer"
          >
            Progress &amp; Mastery Dashboard
          </button>
        </nav>
      )}
    </header>
  );
}
