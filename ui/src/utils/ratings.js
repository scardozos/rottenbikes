// Rating display helpers: condition verdicts and trend computation.

export const TREND_THRESHOLD = 0.2;

// Condition thresholds: 4+ is sound, 3 to 4 needs a check, under 3 is a skip.
// Colours for each condition live in the theme (theme.colors.condition).
export const CONDITION_GOOD_MIN = 4;
export const CONDITION_CHECK_MIN = 3;

// Returns 'good' | 'check' | 'skip' for a rating, or null when there is no rating.
export const getCondition = (rating) => {
    if (rating == null || Number.isNaN(rating)) return null;
    if (rating >= CONDITION_GOOD_MIN) return 'good';
    if (rating >= CONDITION_CHECK_MIN) return 'check';
    return 'skip';
};

// Orders part aggregates worst first, so the weakest part leads.
export const sortWorstFirst = (aggs) =>
    [...(aggs || [])].sort((a, b) => a.average_rating - b.average_rating);

// Computes a trend ('improving' | 'degrading' | 'stable') by comparing
// the most recent week (w1) against the previous two weeks (w2).
// Returns null when either window is missing.
export const computeTrend = (w1, w2) => {
    if (w1 == null || w2 == null) return null;
    if (w1 > w2 + TREND_THRESHOLD) return 'improving';
    if (w1 < w2 - TREND_THRESHOLD) return 'degrading';
    return 'stable';
};
