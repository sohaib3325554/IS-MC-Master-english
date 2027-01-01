import {
  DefinitionScoreEntry,
  ExplanationMode,
  GrammarRuleProgress,
  ProgressState,
  QuizAttempt,
  UnitId,
} from '../types';

const STORAGE_KEYS = {
  theme: 'bacmaster_theme',
  explanationMode: 'bacmaster_explanation_mode',
  selectedUnit: 'bacmaster_selected_unit',
  progress: 'bacmaster_progress',
};

export const DEFAULT_PROGRESS: ProgressState = {
  masteredWords: {},
  attempts: [],
  definitionScores: {},
  grammarProgress: {},
  soundScores: {},
};

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage failures
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  } catch {
    // ignore
  }
}

export function loadExplanationMode(): ExplanationMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.explanationMode);
    if (saved === 'en' || saved === 'both' || saved === 'ar') return saved;
  } catch {
    // ignore
  }
  return 'both';
}

export function saveExplanationMode(mode: ExplanationMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.explanationMode, mode);
  } catch {
    // ignore
  }
}

export function loadSelectedUnit(): UnitId {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.selectedUnit) as UnitId | null;
    if (
      saved &&
      ['ethics', 'advertising', 'astronomy', 'feelings'].includes(saved)
    ) {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'ethics';
}

export function saveSelectedUnit(unitId: UnitId): void {
  try {
    localStorage.setItem(STORAGE_KEYS.selectedUnit, unitId);
  } catch {
    // ignore
  }
}

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.progress);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      masteredWords: parsed.masteredWords ?? {},
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      definitionScores: parsed.definitionScores ?? {},
      grammarProgress: parsed.grammarProgress ?? {},
      soundScores: parsed.soundScores ?? {},
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: ProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(progress));
  } catch {
    // ignore
  }
}

export function addQuizAttempt(current: ProgressState, attempt: QuizAttempt): ProgressState {
  const updated: ProgressState = {
    ...current,
    attempts: [attempt, ...current.attempts].slice(0, 80),
  };
  saveProgress(updated);
  return updated;
}

export function toggleMasteredWord(
  current: ProgressState,
  unitId: UnitId,
  wordId: string
): ProgressState {
  const unitList = current.masteredWords[unitId] ?? [];
  const exists = unitList.includes(wordId);
  const nextList = exists ? unitList.filter((id) => id !== wordId) : [...unitList, wordId];
  const updated: ProgressState = {
    ...current,
    masteredWords: {
      ...current.masteredWords,
      [unitId]: nextList,
    },
  };
  saveProgress(updated);
  return updated;
}

export function recordDefinitionScore(
  current: ProgressState,
  unitId: UnitId,
  wordId: string,
  word: string,
  accuracy: number
): ProgressState {
  const unitScores = current.definitionScores[unitId] ?? {};
  const existing: DefinitionScoreEntry | undefined = unitScores[wordId];
  const entry: DefinitionScoreEntry = {
    wordId,
    word,
    bestAccuracy: existing ? Math.max(existing.bestAccuracy, accuracy) : accuracy,
    lastAccuracy: accuracy,
    attempts: existing ? existing.attempts + 1 : 1,
  };
  const updated: ProgressState = {
    ...current,
    definitionScores: {
      ...current.definitionScores,
      [unitId]: {
        ...unitScores,
        [wordId]: entry,
      },
    },
  };
  saveProgress(updated);
  return updated;
}

export function recordGrammarProgress(
  current: ProgressState,
  unitId: UnitId,
  ruleTitle: string,
  completed: number,
  correct: number
): ProgressState {
  const unitGrammar = current.grammarProgress[unitId] ?? {};
  const existing: GrammarRuleProgress | undefined = unitGrammar[ruleTitle];
  const percentage = Math.round((correct / Math.max(completed, 1)) * 100);
  const entry: GrammarRuleProgress = {
    completed: existing ? Math.max(existing.completed, completed) : completed,
    correct: existing ? Math.max(existing.correct, correct) : correct,
    bestPercentage: existing ? Math.max(existing.bestPercentage, percentage) : percentage,
  };
  const updated: ProgressState = {
    ...current,
    grammarProgress: {
      ...current.grammarProgress,
      [unitId]: {
        ...unitGrammar,
        [ruleTitle]: entry,
      },
    },
  };
  saveProgress(updated);
  return updated;
}

export function recordSoundScore(
  current: ProgressState,
  topicId: string,
  percentage: number
): ProgressState {
  const existing = current.soundScores[topicId];
  const updated: ProgressState = {
    ...current,
    soundScores: {
      ...current.soundScores,
      [topicId]: {
        topicId,
        bestPercentage: existing ? Math.max(existing.bestPercentage, percentage) : percentage,
        attempts: existing ? existing.attempts + 1 : 1,
      },
    },
  };
  saveProgress(updated);
  return updated;
}
