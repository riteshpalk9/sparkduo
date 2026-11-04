"""Comprehensive Test Suite for Matchmaking Engine V2.

Verifies:
  1. Bug A: Score normalization and strict [0, 100] bounds with multi-select overlap.
  2. Bug B: Missing candidate attribute lowers coverage, does not collapse score to zero.
  3. Bug C: Invalid ordinal value is marked unresolvable, never scores 100%.
  4. P-1: Dealbreakers only exclude on explicit ANSWERED mismatches.
  5. P-2: Personality complementarity uses the empirical social pacing matrix.
  6. P-3: Power-law importance weighting follows w = (i / 5)^1.8.
  7. P-4: Saturating exponential overlap behavior.
  8. P-5: Values & partnership category feature rules.
  9. P-6: Elastic half-Gaussian distance decay and strict cutoff toggle.
  10. P-7: Bilateral reciprocal scoring with geometric mean.
  11. P-8: Calibration deck behavioral layer (+/- 15%) and dealbreaker protection.
"""

import unittest
from math import sqrt

from matchmaking_engine_v2 import (
    AnswerStatus,
    FeatureRule,
    PreferenceAnswer,
    UserProfile,
    calculate_distance_multiplier,
    example_profiles,
    importance_weight,
    saturating_overlap,
    score_pair,
)


class MatchmakingEngineV2Tests(unittest.TestCase):
    def setUp(self):
        self.a, self.b = example_profiles()

    def test_smoke_test_returns_valid_mutual_result(self):
        result = score_pair(self.a, self.b, distance_km=15.0)
        self.assertEqual(result["model_version"], "2.0.0")
        self.assertEqual(result["eligibility"]["status"], "eligible")
        self.assertIsNotNone(result["mutual_profile_fit"])
        self.assertGreater(result["mutual_profile_fit"], 50.0)
        self.assertEqual(result["evidence_status"], "sufficient")
        self.assertTrue(result["recommendation_eligible"])

    # -----------------------------------------------------------------------
    # Bug Fix Verifications
    # -----------------------------------------------------------------------

    def test_bug_a_overlap_score_strictly_normalized(self):
        """Bug A: Overlap score must be normalized within [0, 100], never raw unnormalized sum."""
        # Set multiple overlap preferences with high importance
        self.a.preferences = {
            "shared_hobbies": PreferenceAnswer(
                "shared_hobbies", AnswerStatus.ANSWERED, ["travel", "reading", "hiking", "cooking"], 5
            ),
            "preferred_support_modes": PreferenceAnswer(
                "preferred_support_modes", AnswerStatus.ANSWERED, ["listening", "reassurance", "practical_help"], 5
            ),
        }
        result = score_pair(self.a, self.b, distance_km=10.0)
        ab_score = result["directional_scores"]["a_to_b"]["score"]
        self.assertIsNotNone(ab_score)
        self.assertGreaterEqual(ab_score, 0.0)
        self.assertLessEqual(ab_score, 100.0)
        self.assertLessEqual(result["mutual_profile_fit"], 100.0)

    def test_bug_b_missing_candidate_attribute_reduces_coverage_not_score_to_zero(self):
        """Bug B: Missing candidate attribute must lower coverage, not penalize score to zero."""
        # Remove candidate's attributes
        del self.b.attributes["communication_frequency"]
        del self.b.attributes["financial_style"]

        result = score_pair(self.a, self.b, distance_km=15.0)
        ab = result["directional_scores"]["a_to_b"]

        self.assertLess(ab["coverage"], 1.0)
        self.assertIn("communication_frequency", ab["unresolved_features"])
        self.assertIn("financial_style", ab["unresolved_features"])
        # Score must remain healthy based on the available features, NOT dragged to 0
        self.assertIsNotNone(ab["score"])
        self.assertGreater(ab["score"], 70.0)

    def test_bug_c_invalid_ordinal_value_does_not_score_perfect(self):
        """Bug C: Invalid or unknown ordinal value must return None (unresolved), NOT 1.0."""
        # Candidate has an invalid, corrupted ordinal value
        self.b.attributes["autonomy_balance"] = "invalid_nonexistent_level"
        self.a.preferences["autonomy_balance"] = PreferenceAnswer(
            "autonomy_balance", AnswerStatus.ANSWERED, "balanced", 4
        )

        result = score_pair(self.a, self.b, distance_km=15.0)
        ab = result["directional_scores"]["a_to_b"]
        # Must be treated as unresolved, NOT evaluated with 100% score
        self.assertIn("autonomy_balance", ab["unresolved_features"])
        self.assertNotIn("autonomy_balance", ab["evaluated_features"])

    # -----------------------------------------------------------------------
    # Algorithmic Improvements (P-1 to P-8)
    # -----------------------------------------------------------------------

    def test_p1_dealbreaker_answered_mismatch_excludes_pair(self):
        """P-1: An explicit answered mismatch on non-negotiable excludes the pair."""
        self.b.attributes["children_preference"] = "no"
        result = score_pair(self.a, self.b, distance_km=15.0)
        self.assertEqual(result["eligibility"]["status"], "not_eligible")
        self.assertIsNone(result["mutual_profile_fit"])
        self.assertIn("a_to_b:children_preference:non_negotiable_conflict", result["eligibility"]["reason_codes"])

    def test_p1_dealbreaker_unsure_or_missing_does_not_exclude_pair(self):
        """P-1: Non-negotiable with UNSURE status or missing candidate data produces advisory warning, NOT exclusion."""
        # Case 1: Requester is unsure
        self.a.preferences["children_preference"] = PreferenceAnswer(
            "children_preference", AnswerStatus.UNSURE, "unsure", 5, True
        )
        result = score_pair(self.a, self.b, distance_km=15.0)
        self.assertEqual(result["eligibility"]["status"], "eligible")
        self.assertIsNotNone(result["mutual_profile_fit"])

        # Case 2: Candidate missing attribute on non-negotiable preference
        self.a.preferences["children_preference"] = PreferenceAnswer(
            "children_preference", AnswerStatus.ANSWERED, "yes", 5, True
        )
        del self.b.attributes["children_preference"]
        result2 = score_pair(self.a, self.b, distance_km=15.0)
        self.assertEqual(result2["eligibility"]["status"], "eligible")
        self.assertIn("a_to_b:children_preference:missing_candidate_attribute", result2["advisory_warnings"])

    def test_p2_personality_complementarity_social_style(self):
        """P-2: Social style uses empirical compatibility matrix (introvert + ambivert > introvert + extreme extrovert)."""
        rule = self.a.preferences["social_style"]
        # Alice is quiet (introvert)
        self.a.attributes["social_style"] = "quiet"
        self.a.preferences["social_style"] = PreferenceAnswer("social_style", AnswerStatus.ANSWERED, "quiet", 5)

        # Candidate Bob 1: mixed (ambivert)
        self.b.attributes["social_style"] = "mixed"
        res_ambivert = score_pair(self.a, self.b, distance_km=10.0)

        # Candidate Bob 2: very_social (extreme party animal)
        self.b.attributes["social_style"] = "very_social"
        res_extrovert = score_pair(self.a, self.b, distance_km=10.0)

        ambivert_cat_score = res_ambivert["directional_scores"]["a_to_b"]["category_scores"]["lifestyle"]
        extrovert_cat_score = res_extrovert["directional_scores"]["a_to_b"]["category_scores"]["lifestyle"]

        # Quiet + Mixed (0.95 -> 95%) must score significantly higher than Quiet + Very Social (0.40 -> 40%)
        self.assertGreater(ambivert_cat_score, extrovert_cat_score)
        self.assertEqual(ambivert_cat_score, 95.0)
        self.assertEqual(extrovert_cat_score, 40.0)

    def test_p3_power_law_importance_weights(self):
        """P-3: Power-law importance w = (i / 5)^1.8 weights priorities non-linearly."""
        w1 = importance_weight(1)
        w3 = importance_weight(3)
        w5 = importance_weight(5)

        self.assertAlmostEqual(w1, (1 / 5) ** 1.8, places=4)
        self.assertAlmostEqual(w3, (3 / 5) ** 1.8, places=4)
        self.assertAlmostEqual(w5, 1.0, places=4)
        # Verify ratio is non-linear (w5 / w1 is ~18.1, whereas linear is 5.0)
        self.assertGreater(w5 / w1, 15.0)

    def test_p4_saturating_exponential_overlap(self):
        """P-4: Multi-select overlap exhibits diminishing returns satiation curve."""
        s0 = saturating_overlap(set(), set())
        s1 = saturating_overlap({"hiking"}, {"hiking", "books"})
        s2 = saturating_overlap({"hiking", "travel"}, {"hiking", "travel", "books"})
        s4 = saturating_overlap({"a", "b", "c", "d"}, {"a", "b", "c", "d", "e"})

        self.assertEqual(s0, 0.0)
        self.assertAlmostEqual(s1, 1.0 - 2.718281828459045 ** (-0.60 * 1), places=3)
        self.assertGreater(s2, s1)
        self.assertGreater(s4, s2)
        # Diminishing returns: step from 0 to 1 is larger than step from 2 to 3
        s3 = saturating_overlap({"a", "b", "c"}, {"a", "b", "c"})
        self.assertGreater((s1 - s0), (s3 - s2))

    def test_p5_values_partnership_category_rules_exist_and_evaluate(self):
        """P-5: Values & partnership category has concrete rules and contributes to score."""
        result = score_pair(self.a, self.b, distance_km=15.0)
        ab = result["directional_scores"]["a_to_b"]
        values_score = ab["category_scores"]["values_partnership"]
        self.assertIsNotNone(values_score)
        self.assertIn("financial_style", ab["evaluated_features"])
        self.assertIn("autonomy_balance", ab["evaluated_features"])

    def test_p6_elastic_distance_decay_and_strict_toggle(self):
        """P-6: Distance within limit is 1.0; soft decay beyond limit with flexible=True; cutoff with flexible=False."""
        limit = 25.0
        # 1. Inside limit
        m_inside = calculate_distance_multiplier(20.0, limit, flexible=True)
        self.assertEqual(m_inside, 1.0)

        # 2. Slightly beyond limit (27 km) with flexible=True -> soft decay
        m_soft = calculate_distance_multiplier(27.0, limit, flexible=True)
        self.assertGreater(m_soft, 0.90)
        self.assertLess(m_soft, 1.0)

        # 3. Slightly beyond limit (27 km) with flexible=False -> strict 0.0
        m_strict = calculate_distance_multiplier(27.0, limit, flexible=False)
        self.assertEqual(m_strict, 0.0)

        # 4. Integrate with score_pair: pair beyond limit with flexible=True is eligible with discount
        self.a.max_distance_km = 25.0
        res_flex = score_pair(self.a, self.b, distance_km=27.0, flexible_distance=True)
        self.assertEqual(res_flex["eligibility"]["status"], "eligible")
        self.assertLess(res_flex["distance_multiplier"], 1.0)
        self.assertGreater(res_flex["distance_multiplier"], 0.90)

        # 5. Integrate with score_pair: pair beyond limit with flexible=False is ineligible
        res_strict = score_pair(self.a, self.b, distance_km=27.0, flexible_distance=False)
        self.assertEqual(res_strict["eligibility"]["status"], "not_eligible")
        self.assertIn("outside_a_distance_range", res_strict["eligibility"]["reason_codes"])

    def test_p7_bilateral_reciprocal_scoring_geometric_mean(self):
        """P-7: Mutual score aggregates both directions via geometric mean, penalizing asymmetry."""
        result = score_pair(self.a, self.b, distance_km=15.0)
        ab_score = result["directional_scores"]["a_to_b"]["score"]
        ba_score = result["directional_scores"]["b_to_a"]["score"]
        expected_mutual = round(sqrt(ab_score * ba_score), 2)
        self.assertEqual(result["mutual_profile_fit"], expected_mutual)

    def test_p8_calibration_deck_integration_and_dealbreaker_protection(self):
        """P-8: Calibration deck adjusts score within +/- 15%, but cannot rescue dealbreakers."""
        # Provider that yields +10% boost
        def boost_provider(uid1, uid2):
            return 0.10

        base_res = score_pair(self.a, self.b, distance_km=15.0)
        boosted_res = score_pair(self.a, self.b, distance_km=15.0, calibration_factor_provider=boost_provider)

        self.assertAlmostEqual(boosted_res["calibration_adjustment"], 0.10, places=2)
        self.assertGreater(boosted_res["mutual_profile_fit"], base_res["mutual_profile_fit"])

        # Dealbreaker protection: pair has non-negotiable conflict
        self.b.attributes["children_preference"] = "no"
        conflict_res = score_pair(self.a, self.b, distance_km=15.0, calibration_factor_provider=boost_provider)
        # Must still be ineligible with mutual_profile_fit = None
        self.assertEqual(conflict_res["eligibility"]["status"], "not_eligible")
        self.assertIsNone(conflict_res["mutual_profile_fit"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
