/**
 * SparkDuo Matching & Algorithmic Scoring Engine
 * Implements 5-dimension compatibility math, calibration tracking, and Date Activity consensus
 */

const MatchingEngine = {
  // Weights configuration according to SparkDuo Ideation
  WEIGHTS: {
    coreAnchor: 0.30,      // 30% - Primary Life Anchor
    conflictStyle: 0.25,   // 25% - Communication & Conflict resolution
    revealedSwipe: 0.20,   // 20% - Implicit swipe behavior
    weekendRhythm: 0.15,   // 15% - Energy & Social battery
    activeIntent: 0.10     // 10% - Tier 4 biweekly intent alignment
  },

  /**
   * Computes multi-dimensional compatibility between user preferences and a candidate
   */
  computeCompatibility(userPrefs, candidate) {
    const scores = {};

    // 1. Core Life Anchor Alignment (30%)
    if (userPrefs.anchor === candidate.traits.anchor) {
      scores.coreAnchor = 96;
    } else if (
      (userPrefs.anchor === 'creative_autonomy' && candidate.traits.anchor === 'curious_analytical') ||
      (userPrefs.anchor === 'family_community' && candidate.traits.anchor === 'creative_autonomy')
    ) {
      scores.coreAnchor = 82;
    } else {
      scores.coreAnchor = 70;
    }

    // 2. Conflict & Communication Alignment (25%)
    if (userPrefs.conflict === candidate.traits.conflict) {
      scores.conflictStyle = 98;
    } else if (
      (userPrefs.conflict === 'direct_discussion' && candidate.traits.conflict === 'space_then_talk') ||
      (userPrefs.conflict === 'space_then_talk' && candidate.traits.conflict === 'direct_discussion')
    ) {
      scores.conflictStyle = 86; // Healthy complementary balance
    } else {
      scores.conflictStyle = 74;
    }

    // 3. Revealed Swipe Calibration (20%)
    // Base taste affinity tuned by user's swipe history and candidate archetype
    if (userPrefs.swipedArchetypes && userPrefs.swipedArchetypes[candidate.archetype]) {
      const likes = userPrefs.swipedArchetypes[candidate.archetype].likes || 0;
      scores.revealedSwipe = Math.min(99, 82 + (likes * 5));
    } else {
      scores.revealedSwipe = 88; // Default initial archetype affinity
    }

    // 4. Weekend Energy Rhythm (15%)
    if (userPrefs.weekend === candidate.traits.weekend) {
      scores.weekendRhythm = 95;
    } else if (
      (userPrefs.weekend === 'slow_morning' && candidate.traits.weekend === 'active_nature') ||
      (userPrefs.weekend === 'active_nature' && candidate.traits.weekend === 'slow_morning')
    ) {
      scores.weekendRhythm = 87;
    } else {
      scores.weekendRhythm = 75;
    }

    // 5. Active Dating Intent Sync (10%)
    scores.activeIntent = 95; // Both active in Tier 4 pulse pool

    // Overall Weighted Composite
    const composite = (
      scores.coreAnchor * this.WEIGHTS.coreAnchor +
      scores.conflictStyle * this.WEIGHTS.conflictStyle +
      scores.revealedSwipe * this.WEIGHTS.revealedSwipe +
      scores.weekendRhythm * this.WEIGHTS.weekendRhythm +
      scores.activeIntent * this.WEIGHTS.activeIntent
    );

    const finalScore = Math.round(composite);

    // Dynamic Narrative Chemistry Thesis
    const thesis = this.generateChemistryThesis(userPrefs, candidate, scores);

    return {
      overallScore: finalScore,
      breakdown: scores,
      thesis: thesis
    };
  },

  /**
   * Synthesizes questionnaire responses into a natural narrative explanation
   */
  generateChemistryThesis(userPrefs, candidate, scores) {
    let anchorText = "both strongly value creative autonomy over rigid corporate conventions";
    if (candidate.traits.anchor === 'family_community') {
      anchorText = "share a mutual anchoring around close-knit inner circles and genuine warmth";
    }

    let conflictText = "rely on direct, same-day vulnerability rather than passive avoidance";
    if (userPrefs.conflict !== candidate.traits.conflict) {
      conflictText = "strike a proven complementary balance between immediate reflection and giving respectful space";
    }

    let energyText = "sync seamlessly on unhurried, intentional weekend mornings";
    if (candidate.traits.weekend === 'active_nature') {
      energyText = "balance outdoor physical vitality with thoughtful conversation";
    }

    return `You and ${candidate.name} ${anchorText}. Interpersonally, you ${conflictText}. Your daily energy rhythms ${energyText}, predicting strong natural conversational chemistry with near-zero social friction.`;
  },

  /**
   * Sorts candidates and caps to the strict 2-choice output (N=2)
   */
  getTopTwo(userPrefs, candidates) {
    const scored = candidates.map(c => {
      const matchData = this.computeCompatibility(userPrefs, c);
      return {
        ...c,
        overallScore: matchData.overallScore,
        breakdown: matchData.breakdown,
        thesis: matchData.thesis
      };
    });

    // Sort descending by overallScore
    scored.sort((a, b) => b.overallScore - a.overallScore);

    // Return strictly top 2
    return scored.slice(0, 2);
  },

  /**
   * Consensus Resolver for In-Person Date Proposal Engine
   * Uses Borda Count Ranking to find the mutually optimal date activity
   * userRankings: array of 3 activity IDs in order of preference (1st, 2nd, 3rd)
   * candidateRankings: array of 3 activity IDs in order of preference
   */
  resolveDateActivityRanking(userRankings, candidateRankings, activities) {
    const points = {};
    const countRankPoints = (rankingArray) => {
      rankingArray.forEach((activityId, index) => {
        const score = 3 - index; // 1st = 3pts, 2nd = 2pts, 3rd = 1pt
        points[activityId] = (points[activityId] || 0) + score;
      });
    };

    countRankPoints(userRankings);
    countRankPoints(candidateRankings);

    // Sort activities by highest consensus score
    const sortedActivities = [...activities].sort((a, b) => {
      return (points[b.id] || 0) - (points[a.id] || 0);
    });

    const winningActivity = sortedActivities[0];
    const isExactMatch = userRankings[0] === candidateRankings[0];

    return {
      winningActivity,
      allRanked: sortedActivities.map(act => ({
        ...act,
        consensusPoints: points[act.id] || 0,
        userRank: userRankings.indexOf(act.id) + 1,
        matchRank: candidateRankings.indexOf(act.id) + 1
      })),
      isExactMatch,
      matchSummary: isExactMatch
        ? `🔥 Incredible synergy! Both of you ranked "${winningActivity.title}" as your #1 date idea!`
        : `✨ Mutual consensus unlocked! "${winningActivity.title}" received your highest shared ranking points.`
    };
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MatchingEngine };
}
