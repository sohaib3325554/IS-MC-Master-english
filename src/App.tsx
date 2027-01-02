import { useEffect, useMemo, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { BAC_UNITS, getUnitById, getUnitLexicalStats } from './data';
import { ExplanationMode, ModuleTab, ProgressState, QuizAttempt, UnitId } from './types';
import {
  addQuizAttempt,
  DEFAULT_PROGRESS,
  loadExplanationMode,
  loadProgress,
  loadSelectedUnit,
  loadTheme,
  recordDefinitionScore,
  recordGrammarProgress,
  recordSoundScore,
  saveExplanationMode,
  saveProgress,
  saveSelectedUnit,
  saveTheme,
  toggleMasteredWord,
} from './utils/storage';
import {
  loadSoundEffectsEnabled,
  saveSoundEffectsEnabled,
} from './utils/feedbackEffects';
import { Header } from './components/Header';
import { UnitSelectorStrip } from './components/UnitSelectorStrip';
import { UnitHero } from './components/UnitHero';
import { ModuleNav } from './components/ModuleNav';
import { ProgressModal } from './components/ProgressModal';
import { SoundLabView } from './components/SoundLabView';
import { FullExamView } from './components/FullExamView';
import { QuizModule } from './components/modules/QuizModule';
import { DefinitionsModule } from './components/modules/DefinitionsModule';
import { PastTenseModule } from './components/modules/PastTenseModule';
import { WordFormsModule } from './components/modules/WordFormsModule';
import { AffixesModule } from './components/modules/AffixesModule';
import { SynonymsOppositesModule } from './components/modules/SynonymsOppositesModule';
import { TranslationModule } from './components/modules/TranslationModule';
import { SummaryModule } from './components/modules/SummaryModule';
import { ReadAloudTest } from './components/ReadAloudTest';
import { HoldToTranslate } from './components/HoldToTranslate';
import { TranslatorModal } from './components/TranslatorModal';
import { buildUnitReadAloudData } from './utils/unitReadAloudBuilder';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => loadSoundEffectsEnabled());
  const [activeSection, setActiveSection] = useState<'units' | 'sounds'>('units');
  const [activeUnitId, setActiveUnitId] = useState<UnitId>(() => loadSelectedUnit());
  const [activeTab, setActiveTab] = useState<ModuleTab>('quiz');
  const [explanationMode, setExplanationMode] = useState<ExplanationMode>(() =>
    loadExplanationMode()
  );
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());
  const [progressOpen, setProgressOpen] = useState(false);
  const [translatorOpen, setTranslatorOpen] = useState(false);
  const [translatorQuery, setTranslatorQuery] = useState('');
  const [translationLocked, setTranslationLocked] = useState(false);
  const [quizSessionSeed, setQuizSessionSeed] = useState(1);

  const openTranslator = (initialWord?: string) => {
    if (translationLocked) return;
    setTranslatorQuery(initialWord ?? '');
    setTranslatorOpen(true);
  };

  useEffect(() => {
    if (translationLocked && translatorOpen) {
      setTranslatorOpen(false);
    }
  }, [translationLocked, translatorOpen]);

  useEffect(() => {
    if (activeSection !== 'units' || (activeTab !== 'quiz' && activeTab !== 'exam')) {
      setTranslationLocked(false);
    }
  }, [activeSection, activeTab]);
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-unit-theme', activeUnitId);
    saveSelectedUnit(activeUnitId);
  }, [activeUnitId]);

  useEffect(() => {
    saveExplanationMode(explanationMode);
  }, [explanationMode]);

  const activeUnit = useMemo(() => getUnitById(activeUnitId), [activeUnitId]);
  const unitStats = useMemo(() => getUnitLexicalStats(activeUnit), [activeUnit]);
  const unitReadAloud = useMemo(() => buildUnitReadAloudData(activeUnit), [activeUnit]);
  const masteredForUnit = progress.masteredWords[activeUnitId] ?? [];

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleSfx = () => {
    setSfxEnabled((prev) => {
      const next = !prev;
      saveSoundEffectsEnabled(next);
      return next;
    });
  };

  const handleSelectUnit = (unitId: UnitId) => {
    setActiveSection('units');
    setActiveUnitId(unitId);
    setQuizSessionSeed((s) => s + 1);
  };

  const handleRecordAttempt = (attempt: QuizAttempt) => {
    setProgress((prev) => addQuizAttempt(prev, attempt));
  };

  const handleToggleMastered = (wordId: string) => {
    setProgress((prev) => toggleMasteredWord(prev, activeUnitId, wordId));
  };

  const handleRecordDefinitionScore = (wordId: string, word: string, accuracy: number) => {
    setProgress((prev) => recordDefinitionScore(prev, activeUnitId, wordId, word, accuracy));
  };

  const handleRecordGrammarProgress = (
    ruleTitle: string,
    completed: number,
    correct: number
  ) => {
    setProgress((prev) =>
      recordGrammarProgress(prev, activeUnitId, ruleTitle, completed, correct)
    );
  };

  const handleRecordSoundScore = (topicId: string, percentage: number) => {
    setProgress((prev) => recordSoundScore(prev, topicId, percentage));
  };

  const handleResetProgress = () => {
    saveProgress(DEFAULT_PROGRESS);
    setProgress(DEFAULT_PROGRESS);
  };

  const scrollToUnitTabs = () => {
    setActiveSection('units');
    setTimeout(() => {
      document.getElementById('unit-tabs')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  return (
    <div
      data-unit-theme={activeUnitId}
      className="min-h-screen overflow-x-clip bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors"
    >
      <Header
        theme={theme}
        sfxEnabled={sfxEnabled}
        activeSection={activeSection}
        onToggleTheme={handleToggleTheme}
        onToggleSfx={handleToggleSfx}
        onSelectUnits={scrollToUnitTabs}
        onSelectEthics={() => {
          handleSelectUnit('ethics');
          setActiveTab('definitions');
        }}
        onOpenSoundLab={() => {
          setActiveSection('sounds');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenTranslator={() => openTranslator()}
        translatorDisabled={translationLocked}
        onOpenProgress={() => setProgressOpen(true)}
      />

      {activeSection === 'sounds' ? (
        <SoundLabView
          explanationMode={explanationMode}
          progress={progress}
          onRecordSoundScore={handleRecordSoundScore}
          onBackToUnits={() => setActiveSection('units')}
        />
      ) : (
        <>
          <UnitSelectorStrip
            units={BAC_UNITS}
            activeUnitId={activeUnitId}
            onSelectUnit={handleSelectUnit}
          />

          <main className="pb-16">
            <UnitHero
              key={activeUnit.id}
              unit={activeUnit}
              stats={unitStats}
              explanationMode={explanationMode}
              onChangeExplanationMode={setExplanationMode}
              onStartQuiz={() => {
                setActiveTab('quiz');
                setQuizSessionSeed((s) => s + 1);
                document.getElementById('study-stage')?.scrollIntoView({ behavior: 'smooth' });
              }}
               onStartExam={() => {
                setActiveTab('exam');
                document.getElementById('study-stage')?.scrollIntoView({ behavior: 'smooth' });
              }}
              onOpenSummary={() => {
                setActiveTab('summary');
                document.getElementById('study-stage')?.scrollIntoView({ behavior: 'smooth' });
              }}
              masteredCount={masteredForUnit.length}
            />

            <ModuleNav activeTab={activeTab} onSelectTab={setActiveTab} />

            <section
              id="study-stage"
              className="mx-auto max-w-6xl xl:max-w-7xl px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8"
            >
              {activeTab === 'quiz' && (
                <QuizModule
                  key={activeUnit.id}
                  unit={activeUnit}
                  explanationMode={explanationMode}
                  onRecordAttempt={handleRecordAttempt}
                  sessionSeed={quizSessionSeed}
                  onTranslationLockChange={setTranslationLocked}
                />
              )}
              {activeTab === 'definitions' && (
                <DefinitionsModule
                  key={activeUnit.id}
                  unit={activeUnit}
                  explanationMode={explanationMode}
                  masteredIds={masteredForUnit}
                  progress={progress}
                  onToggleMastered={handleToggleMastered}
                  onRecordDefinitionScore={handleRecordDefinitionScore}
                />
              )}
              {activeTab === 'readaloud' && (
                <ReadAloudTest
                  key={`ra-${activeUnit.id}`}
                  explanationMode={explanationMode}
                  unitWords={unitReadAloud.words}
                  unitSentences={unitReadAloud.sentences}
                  unitTitle={activeUnit.title}
                  accentMode="unit"
                  bestScore={progress.soundScores[`read_aloud_${activeUnit.id}`]?.bestPercentage}
                  onRecordScore={(accuracy) =>
                    handleRecordSoundScore(`read_aloud_${activeUnit.id}`, accuracy)
                  }
                />
              )}
              {activeTab === 'verbs' && (
                <PastTenseModule
                  key={activeUnit.id}
                  unit={activeUnit}
                  explanationMode={explanationMode}
                  onOpenSoundLab={() => {
                    setActiveSection('sounds');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}
              {activeTab === 'wordforms' && (
                <WordFormsModule
                  key={activeUnit.id}
                  unit={activeUnit}
                  explanationMode={explanationMode}
                />
              )}
              {activeTab === 'affixes' && (
                <AffixesModule
                  key={activeUnit.id}
                  unit={activeUnit}
                  explanationMode={explanationMode}
                />
              )}
              {activeTab === 'synant' && (
                <SynonymsOppositesModule
                  key={activeUnit.id}
                  unit={activeUnit}
                  explanationMode={explanationMode}
                />
              )}
              {activeTab === 'translation' && (
                <TranslationModule
                  key={activeUnit.id}
                  unit={activeUnit}
                  explanationMode={explanationMode}
                />
              )}
              {activeTab === 'summary' && (
                <SummaryModule
                  key={activeUnit.id}
                  unit={activeUnit}
                  explanationMode={explanationMode}
                  progress={progress}
                  onRecordGrammarProgress={handleRecordGrammarProgress}
                />
              )}
              {activeTab === 'exam' && (
                <FullExamView
                  key={`exam-${activeUnit.id}`}
                  unit={activeUnit}
                  explanationMode={explanationMode}
                  onBackToUnit={() => setActiveTab('quiz')}
                  onTranslationLockChange={setTranslationLocked}
                />
              )}
            </section>
          </main>
        </>
      )}

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-8">
        <div className="mx-auto flex max-w-6xl xl:max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-center sm:text-left text-xs text-slate-500 dark:text-slate-400">
          <p>
            <strong className="font-display text-sm text-slate-900 dark:text-slate-100 mr-2">
              BacMaster
            </strong>
            Algerian Baccalaureate (3AS) Scientific Streams · English Study Hub.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => handleSelectUnit('ethics')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Ethics in Business
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection('sounds');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Sound Lab
            </button>
             <button
              type="button"
              disabled={translationLocked}
              onClick={() => openTranslator()}
              className={
                translationLocked
                  ? 'opacity-40 cursor-not-allowed'
                  : 'hover:text-slate-900 dark:hover:text-white cursor-pointer'
              }
            >
              Translator
            </button>
            <button
              type="button"
              onClick={() => setProgressOpen(true)}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Mastery Dashboard
            </button>
          </div>
        </div>
      </footer>

      <ProgressModal
        isOpen={progressOpen}
        onClose={() => setProgressOpen(false)}
        progress={progress}
        onResetProgress={handleResetProgress}
        onJumpToUnit={(id) => {
          handleSelectUnit(id);
          setActiveTab('definitions');
        }}
        onJumpToSoundLab={() => {
          setActiveSection('sounds');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
      <Analytics />
       <HoldToTranslate onOpenTranslator={openTranslator} disabled={translationLocked} />

      <TranslatorModal
        isOpen={translatorOpen}
        initialQuery={translatorQuery}
        onClose={() => setTranslatorOpen(false)}
      />
    </div>
  );
}
