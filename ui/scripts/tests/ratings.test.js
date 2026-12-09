'use strict';

const { describe, it, eq } = require('./helpers');
const { loadModule } = require('../load-module');

const r = loadModule('src/utils/ratings.js');

describe('getCondition', () => {
    it('returns null for missing ratings', () => {
        eq(r.getCondition(null), null);
        eq(r.getCondition(undefined), null);
        eq(r.getCondition(NaN), null);
    });

    it('returns good for ratings >= 4', () => {
        eq(r.getCondition(4), 'good');
        eq(r.getCondition(5), 'good');
    });

    it('returns check for ratings >= 3 and < 4', () => {
        eq(r.getCondition(3), 'check');
        eq(r.getCondition(3.99), 'check');
    });

    it('returns skip for ratings < 3, including 0', () => {
        eq(r.getCondition(2.9), 'skip');
        eq(r.getCondition(0), 'skip');
    });
});

describe('sortWorstFirst', () => {
    it('orders by average rating ascending without mutating the input', () => {
        const input = [
            { subcategory: 'seat', average_rating: 4.2 },
            { subcategory: 'breaks', average_rating: 1.8 },
            { subcategory: 'pedals', average_rating: 3.4 },
        ];
        eq(r.sortWorstFirst(input).map(a => a.subcategory), ['breaks', 'pedals', 'seat']);
        eq(input[0].subcategory, 'seat');
    });

    it('handles empty or missing input', () => {
        eq(r.sortWorstFirst(undefined), []);
        eq(r.sortWorstFirst([]), []);
    });
});

describe('computeTrend', () => {
    it('returns null when either window is missing', () => {
        eq(r.computeTrend(null, 3), null);
        eq(r.computeTrend(3, null), null);
        eq(r.computeTrend(undefined, undefined), null);
    });

    it('returns "improving" when w1 exceeds w2 by more than threshold', () => {
        eq(r.computeTrend(4, 3), 'improving');
        eq(r.computeTrend(4.3, 4), 'improving');
    });

    it('returns "degrading" when w1 is below w2 by more than threshold', () => {
        eq(r.computeTrend(3, 4), 'degrading');
        eq(r.computeTrend(3.7, 4), 'degrading');
    });

    it('returns "stable" when difference is within threshold', () => {
        eq(r.computeTrend(4, 4), 'stable');
        eq(r.computeTrend(4.1, 4), 'stable');
        eq(r.computeTrend(3.9, 4), 'stable');
        // Exactly at threshold (0.2) is NOT improving/degrading (uses strict inequality)
        eq(r.computeTrend(4.2, 4), 'stable');
        eq(r.computeTrend(3.8, 4), 'stable');
    });
});

require('./helpers').finish();
