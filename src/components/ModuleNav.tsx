import {
  ArrowLeftRight,
  BookOpenCheck,
  ClipboardCheck,
  Clock,
  FileText,
  Languages,
  Layers,
  Mic,
  Scissors,
  Shuffle,
} from 'lucide-react';
import { ModuleTab } from '../types';

interface ModuleNavProps {
  activeTab: ModuleTab;
  onSelectTab: (tab: ModuleTab) => void;
}

const TABS: { id: ModuleTab; label: string; icon: typeof Shuffle }[] = [
  { id: 'quiz', label: 'Quiz & MCQ', icon: Shuffle },
  { id: 'definitions', label: 'Definitions', icon: BookOpenCheck },
  { id: 'readaloud', label: 'Read Aloud', icon: Mic },
  { id: 'verbs', label: 'Past Tense', icon: Clock },
  { id: 'wordforms', label: 'Word Forms', icon: Layers },
  { id: 'affixes', label: 'Prefix & Suffix', icon: Scissors },
  { id: 'synant', label: 'Synonyms & Opposites', icon: ArrowLeftRight },
  { id: 'translation', label: 'Translation', icon: Languages },
  { id: 'summary', label: 'Unit Summary', icon: FileText },
  { id: 'exam', label: 'Unit Test (200Q)', icon: ClipboardCheck },
];

export function ModuleNav({ activeTab, onSelectTab }: ModuleNavProps) {
  return (
    <nav
      aria-label="Unit study modules"
      className="mx-auto max-w-6xl xl:max-w-7xl px-3 pt-5 sm:px-6 lg:px-8"
    >
      <div className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800 scroll-smooth">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex items-center gap-1.5 sm:gap-2 min-h-[44px] px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--unit-accent)] rounded-t-md ${
                active
                  ? 'text-[var(--unit-accent-text)]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--unit-accent)]"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
