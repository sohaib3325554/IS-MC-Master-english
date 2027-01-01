export interface MeaningEvaluationRequest {
  userAnswer: string;
  expectedAnswer: string;
  term?: string;
  mode?: 'definition' | 'quiz';
  categoryLabel?: string;
  contextPrompt?: string;
  acceptedSynonyms?: string[];
}

export interface MeaningEvaluationResult {
  isCorrect: boolean;
  accuracy: number;
  gradeLabel: 'Right' | 'Close' | 'Needs Review';
  matchedIdeas: string[];
  missedIdeas: string[];
  feedbackEn: string;
  feedbackAr: string;
}

export async function evaluateMeaningWithAI(
  payload: MeaningEvaluationRequest
): Promise<MeaningEvaluationResult> {
  const response = await fetch('/api/evaluate-meaning', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  let data: Record<string, unknown> | null = null;
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      'Could not evaluate your answer right now. Please try again.';
    throw new Error(message);
  }

  if (!data) {
    throw new Error('Empty response from meaning evaluator.');
  }

  const accuracy =
    typeof data.accuracy === 'number' && Number.isFinite(data.accuracy)
      ? Math.max(0, Math.min(100, Math.round(data.accuracy)))
      : 0;
  const isCorrect = typeof data.isCorrect === 'boolean' ? data.isCorrect : accuracy >= 65;

  return {
    isCorrect,
    accuracy,
    gradeLabel:
      data.gradeLabel === 'Right' || data.gradeLabel === 'Close' || data.gradeLabel === 'Needs Review'
        ? data.gradeLabel
        : isCorrect
        ? 'Right'
        : accuracy >= 45
        ? 'Close'
        : 'Needs Review',
    matchedIdeas: Array.isArray(data.matchedIdeas)
      ? data.matchedIdeas.filter((x): x is string => typeof x === 'string')
      : [],
    missedIdeas: Array.isArray(data.missedIdeas)
      ? data.missedIdeas.filter((x): x is string => typeof x === 'string')
      : [],
    feedbackEn: typeof data.feedbackEn === 'string' ? data.feedbackEn : '',
    feedbackAr: typeof data.feedbackAr === 'string' ? data.feedbackAr : '',
  };
}
