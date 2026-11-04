/**
 * Compatibility utility functions for SparkDuo matching.
 * Provides the original JavaScript scoring fallback logic.
 */

export const WEIGHTS = {
  coreAnchor: 0.30, // 30% - Primary Life Anchor
  conflictStyle: 0.25, // 25% - Communication & Conflict resolution
  revealedSwipe: 0.20, // 20% - Implicit swipe behavior
  weekendRhythm: 0.15, // 15% - Energy & Social battery
  activeIntent: 0.10, // 10% - Tier‑4 biweekly intent alignment
};

/**
 * Compute compatibility using the original JS scoring (placeholder).
 * @param {object} userPrefs - Preferences of the requesting user.
 * @param {object} candidate - Candidate profile.
 * @returns {object} Compatibility result with overall score and breakdowns.
 */
export function computeCompatibility(userPrefs, candidate) {
  // TODO: replace with real JS scoring implementation.
  // For now, return a neutral placeholder.
  return {
    overall: 0,
    scores: {},
    breakdowns: [],
    highlightBadge: 'None',
  };
}

