/**
 * SparkDuo Matching & Algorithmic Scoring Engine
 * Implements 5‑dimension compatibility math, calibration tracking, and Date Activity consensus
 */

import { computeCompatibility as jsComputeCompatibility, WEIGHTS } from './compatibilityUtil.js';
import { Match } from '../models/index.js'; // for persisting V2 scores

import config from '../config/index.js';
// FastAPI matchmaking service URL – can be overridden via env var
const MATCHMAKING_SERVICE_URL = config.matchmakingServiceUrl;

export const MatchingEngine = {
  // Weights for the original JavaScript scoring (kept for fallback)
  WEIGHTS: {
    coreAnchor: 0.30,      // 30% - Primary Life Anchor
    conflictStyle: 0.25,   // 25% - Communication & Conflict resolution
    revealedSwipe: 0.20,   // 20% - Implicit swipe behavior
    weekendRhythm: 0.15,   // 15% - Energy & Social battery
    activeIntent: 0.10,    // 10% - Tier‑4 biweekly intent alignment
  },

  /**
   * Compute compatibility via the Python V2 engine.
   * Returns a promise that resolves to the engine's result JSON.
   */
  async computeCompatibilityV2(requester, candidate) {
    const buildProfile = (user) => ({
      user_id: user.id || user.user_id || 'unknown',
      age: user.age ?? 0,
      gender: user.gender ?? 'unspecified',
      interested_in_genders: user.interested_in_genders ?? [],
      min_preferred_age: user.min_preferred_age ?? 18,
      max_preferred_age: user.max_preferred_age ?? 99,
      attributes: user.attributes ?? {},
      preferences: user.preferences ?? {},
      max_distance_km: user.max_distance_km ?? null,
      distance_mode: user.distance_mode ?? 'flexible',
      blocked_user_ids: user.blocked_user_ids ?? [],
      dealbreakers: user.dealbreakers ?? {},
      active: user.active !== undefined ? user.active : true,
    });

    const payload = {
      requester: buildProfile(requester),
      candidate: buildProfile(candidate),
      distance_km: null,
      calibration_factor: null,
    };

    const response = await axios.post(MATCHMAKING_SERVICE_URL, payload);
    return response.data;
  },

  /**
   * Original JavaScript scoring (placeholder – replace with real implementation).
   */
  computeCompatibility(userPrefs, candidate) {
    // Delegate to JS fallback utility for compatibility scoring.
    return jsComputeCompatibility(userPrefs, candidate);
  },

  /**
   * Wrapper that tries V2 first, falls back to the original JS scorer, and persists the V2 result.
   */
  async scoreWithFallback(requester, candidate, matchId) {
    try {
      const v2Result = await this.computeCompatibilityV2(requester, candidate);
      if (matchId) {
        await Match.updateOne({ id: matchId }, { $set: { v2_score: v2Result } });
      }
      return v2Result;
    } catch (err) {
      console.error('V2 scoring failed – falling back to JS:', err.message);
      return this.computeCompatibility(requester, candidate);
    }
  },
  //   const scores = {};
  //   const breakdowns = [];

  //   // 1. Core Life Anchor Alignment (30%)
  //   if (userPrefs.anchor === candidate.traits.anchor) {
  //     scores.coreAnchor = 96;
  //     breakdowns.push({
  //       dimension: 'Core Life Anchor',
  //       score: 96,
  //       weight: '30%',
  //       badge: 'Shared Life Direction',
  //       rationale: 'Both value creative autonomy & unhurried intellectual curiosity'
  //     });
  //   } else if (
  //     (userPrefs.anchor === 'creative_autonomy' && candidate.traits.anchor === 'curious_analytical') ||
  //     (userPrefs.anchor === 'curious_analytical' && candidate.traits.anchor === 'creative_autonomy')
  //   ) {
  //     scores.coreAnchor = 88;
  //     breakdowns.push({
  //       dimension: 'Core Life Anchor',
  //       score: 88,
  //       weight: '30%',
  //       badge: 'Complementary Minds',
  //       rationale: 'Creative craft harmonizes with analytical curiosity'
  //     });
  //   } else {
  //     scores.coreAnchor = 74;
  //     breakdowns.push({
  //       dimension: 'Core Life Anchor',
  //       score: 74,
  //       weight: '30%',
  //       badge: 'Diverse Perspectives',
  //       rationale: 'Contrasting foundational life values provide fresh growth'
  //     });
  //   }

  //   // 2. Conflict & Communication Alignment (25%)
  //   if (userPrefs.conflict === candidate.traits.conflict) {
  //     scores.conflictStyle = 98;
  //     breakdowns.push({
  //       dimension: 'Communication Philosophy',
  //       score: 98,
  //       weight: '25%',
  //       badge: 'Same Emotional Wavelength',
  //       rationale: 'Both favor direct, respectful same-day resolution with zero games'
  //     });
  //   } else if (
  //     (userPrefs.conflict === 'direct_discussion' && candidate.traits.conflict === 'space_then_talk') ||
  //     (userPrefs.conflict === 'space_then_talk' && candidate.traits.conflict === 'direct_discussion')
  //   ) {
  //     scores.conflictStyle = 86;
  //     breakdowns.push({
  //       dimension: 'Communication Philosophy',
  //       score: 86,
  //       weight: '25%',
  //       badge: 'Healthy Pacing Balance',
  //       rationale: 'Direct vulnerability paired with calm space to reflect'
  //     });
  //   } else {
  //     scores.conflictStyle = 72;
  //     breakdowns.push({
  //       dimension: 'Communication Philosophy',
  //       score: 72,
  //       weight: '25%',
  //       badge: 'Growth Dynamic',
  //       rationale: 'Different pacing requires intentional communication checkpoints'
  //     });
  //   }

  //   // 3. Revealed Swipe Calibration (20%)
  //   if (userPrefs.swipedArchetypes && userPrefs.swipedArchetypes[candidate.archetype]) {
  //     const likes = userPrefs.swipedArchetypes[candidate.archetype].likes || 0;
  //     scores.revealedSwipe = Math.min(99, 82 + (likes * 5));
  //   } else {
  //     scores.revealedSwipe = 88;
  //   }
  //   breakdowns.push({
  //     dimension: 'Implicit Taste Alignment',
  //     score: scores.revealedSwipe,
  //     weight: '20%',
  //     badge: `${candidate.archetype} Affinity`,
  //     rationale: `Strong correlation based on your calibration deck interactions`
  //   });

  //   // 4. Weekend Energy Rhythm (15%)
  //   if (userPrefs.weekend === candidate.traits.weekend) {
  //     scores.weekendRhythm = 95;
  //     breakdowns.push({
  //       dimension: 'Weekend Rhythm',
  //       score: 95,
  //       weight: '15%',
  //       badge: 'Identical Pacing',
  //       rationale: 'Both protect slow mornings, artisanal coffee, and unhurried hours'
  //     });
  //   } else if (
  //     (userPrefs.weekend === 'slow_morning' && candidate.traits.weekend === 'active_nature') ||
  //     (userPrefs.weekend === 'active_nature' && candidate.traits.weekend === 'slow_morning')
  //   ) {
  //     scores.weekendRhythm = 87;
  //     breakdowns.push({
  //       dimension: 'Weekend Rhythm',
  //       score: 87,
  //       weight: '15%',
  //       badge: 'Balanced Energy',
  //       rationale: 'Quiet morning restoration followed by outdoor activity'
  //     });
  //   } else {
  //     scores.weekendRhythm = 75;
  //     breakdowns.push({
  //       dimension: 'Weekend Rhythm',
  //       score: 75,
  //       weight: '15%',
  //       badge: 'Dynamic Contrast',
  //       rationale: 'Contrasting weekend energy styles'
  //     });
  //   }

  //   // 5. Active Dating Intent Sync (10%)
  //   scores.activeIntent = 94;
  //   breakdowns.push({
  //     dimension: 'Fortnight Intent Sync',
  //     score: 94,
  //     weight: '10%',
  //     badge: 'Mutual Intentionality',
  //     rationale: 'Both looking for an intentional connection in Tier-4 pulse'
  //   });

  //   // Overall Weighted Composite
  //   const compositeScore = Math.round(
  //     (scores.coreAnchor * this.WEIGHTS.coreAnchor) +
  //     (scores.conflictStyle * this.WEIGHTS.conflictStyle) +
  //     (scores.revealedSwipe * this.WEIGHTS.revealedSwipe) +
  //     (scores.weekendRhythm * this.WEIGHTS.weekendRhythm) +
  //     (scores.activeIntent * this.WEIGHTS.activeIntent)
  //   );

  //   return {
  //     overall: compositeScore,
  //     scores,
  //     breakdowns,
  //     highlightBadge: compositeScore >= 90 ? 'Exceptional Harmony' : 'High Chemistry Potential'
  //   };
  // }
};
