import math
import unittest

from matchmaking_engine_v2 import (
    AnswerStatus,
    DealbreakerCondition,
    FeatureRule,
    PreferenceAnswer,
    UserProfile,
    distance_multiplier,
    example_profiles,
    importance_weight,
    mutual_score,
    rank_candidates,
    saturating_overlap,
    score_pair,
)


class MatchmakingEngineV2Tests(unittest.TestCase):
    def setUp(self):
        self.a, self.b = example_profiles()

    def test_smoke_test_bidirectional_score_and_coverage(self):
        result = score_pair(self.a, self.b, distance_km=25)
        self.assertEqual(result["eligibility"]["status"], "eligible")
        self.assertIsNotNone(result["directional_scores"]["a_to_b"]["score"])
        self.assertIsNotNone(result["directional_scores"]["b_to_a"]["score"])
        self.assertIsNotNone(result["mutual_profile_fit"])
        self.assertGreaterEqual(result["mutual_profile_fit"], 0)
        self.assertLessEqual(result["mutual_profile_fit"], 100)

    def test_power_law_is_actually_used(self):
        self.assertAlmostEqual(importance_weight(2), (2 / 5) ** 1.8)
        self.assertLess(importance_weight(2), .2)
        self.assertEqual(importance_weight(0), 0)

    def test_unknown_ordinal_value_is_not_perfect(self):
        from matchmaking_engine_v2 import evaluate_feature, FEATURE_RULES
        pref = PreferenceAnswer("communication_frequency", AnswerStatus.ANSWERED, "not_a_level", 4)
        score = evaluate_feature(pref, self.a, self.b, FEATURE_RULES["communication_frequency"])
        self.assertIsNone(score)

    def test_missing_attribute_does_not_add_zero_penalty(self):
        self.b.attributes.pop("communication_frequency")
        result = score_pair(self.a, self.b, distance_km=20)
        ab = result["directional_scores"]["a_to_b"]
        self.assertIn("communication_frequency", ab["unresolved_features"])
        self.assertLess(ab["coverage"], 1.0)
        # Score is calculated on evaluable data, not forced down by a missing value.
        self.assertIsNotNone(ab["score"])

    def test_overlap_is_saturating_and_bounded(self):
        self.assertEqual(saturating_overlap([], ["hiking"]), 0)
        self.assertAlmostEqual(saturating_overlap(["hiking"], ["hiking"]), 1 - math.exp(-.75))
        self.assertGreater(saturating_overlap(["a", "b", "c"], ["a", "b", "c"]), .89)
        self.assertLessEqual(saturating_overlap(range(100), range(100)), 1)

    def test_shared_interests_do_not_use_jaccard(self):
        from matchmaking_engine_v2 import FEATURE_RULES
        self.assertEqual(FEATURE_RULES["shared_hobbies"].method, "overlap")

    def test_unsure_candidate_is_advisory_not_automatic_dealbreaker(self):
        self.b.attributes["children_preference"] = "unsure"
        self.a.preferences["children_preference"] = PreferenceAnswer(
            "children_preference", AnswerStatus.ANSWERED, "yes", 5, True
        )
        result = score_pair(self.a, self.b, distance_km=20)
        self.assertEqual(result["eligibility"]["status"], "eligible")
        self.assertTrue(any("candidate_unsure" in w for w in result["compatibility_warnings"]))

    def test_explicit_children_conflict_excludes_pair(self):
        self.b.attributes["children_preference"] = "no"
        self.a.preferences["children_preference"] = PreferenceAnswer(
            "children_preference", AnswerStatus.ANSWERED, "yes", 5, True
        )
        result = score_pair(self.a, self.b, distance_km=20)
        self.assertEqual(result["eligibility"]["status"], "not_eligible")
        self.assertIsNone(result["mutual_profile_fit"])

    def test_unsure_requester_does_not_generate_hard_dealbreaker(self):
        self.a.preferences["children_preference"] = PreferenceAnswer(
            "children_preference", AnswerStatus.UNSURE, "unsure", 5, True
        )
        self.b.attributes["children_preference"] = "no"
        result = score_pair(self.a, self.b, distance_km=20)
        self.assertEqual(result["eligibility"]["status"], "eligible")

    def test_skipped_non_negotiable_is_ignored(self):
        self.a.preferences["children_preference"] = PreferenceAnswer(
            "children_preference", AnswerStatus.SKIPPED, None, 5, True
        )
        self.b.attributes["children_preference"] = "no"
        result = score_pair(self.a, self.b, distance_km=20)
        self.assertEqual(result["eligibility"]["status"], "eligible")

    def test_explicit_custom_dealbreaker(self):
        self.a.dealbreakers["financial_style"] = DealbreakerCondition(
            "financial_style", disallowed_values={"spontaneous_spender"}
        )
        self.b.attributes["financial_style"] = "spontaneous_spender"
        result = score_pair(self.a, self.b, distance_km=20)
        self.assertEqual(result["eligibility"]["status"], "not_eligible")

    def test_missing_dealbreaker_candidate_value_does_not_exclude(self):
        self.a.dealbreakers["children_preference"] = DealbreakerCondition(
            "children_preference", disallowed_values={"no"}
        )
        self.b.attributes.pop("children_preference")
        result = score_pair(self.a, self.b, distance_km=20)
        self.assertEqual(result["eligibility"]["status"], "eligible")
        self.assertTrue(any("dealbreaker_value_unknown" in w for w in result["compatibility_warnings"]))

    def test_pairwise_social_style_matrix_is_used(self):
        from matchmaking_engine_v2 import evaluate_feature, FEATURE_RULES
        self.a.attributes["social_style"] = "quiet"
        self.b.attributes["social_style"] = "mixed"
        pref = self.a.preferences["social_style_pair_fit"]
        score = evaluate_feature(pref, self.a, self.b, FEATURE_RULES["social_style_pair_fit"])
        self.assertEqual(score, .95)

    def test_values_partnership_category_has_rules(self):
        from matchmaking_engine_v2 import FEATURE_RULES
        keys = {k for k, r in FEATURE_RULES.items() if r.category == "values_partnership"}
        self.assertTrue({"financial_style", "independence_balance", "household_division", "career_relationship_priority"}.issubset(keys))

    def test_flexible_distance_inside_preferred_radius_is_one(self):
        self.assertEqual(distance_multiplier(20, 25), 1.0)

    def test_flexible_distance_decays_after_preferred_radius(self):
        near = distance_multiplier(27, 25)
        farther = distance_multiplier(31, 25)
        self.assertLess(near, 1.0)
        self.assertGreater(near, farther)
        self.assertGreater(farther, 0.0)

    def test_flexible_distance_beyond_hard_cap_is_zero(self):
        self.assertEqual(distance_multiplier(36, 25), 0.0)

    def test_strict_distance_excludes_beyond_radius(self):
        self.a.distance_mode = "strict"
        self.a.max_distance_km = 25
        result = score_pair(self.a, self.b, distance_km=26)
        self.assertEqual(result["eligibility"]["status"], "not_eligible")

    def test_flexible_distance_applies_pair_multiplier_without_excluding_near_extension(self):
        self.a.max_distance_km = 25
        self.a.distance_mode = "flexible"
        self.b.max_distance_km = 60
        result = score_pair(self.a, self.b, distance_km=27)
        self.assertEqual(result["eligibility"]["status"], "eligible")
        self.assertLess(result["proximity_multiplier"], 1.0)
        self.assertGreater(result["proximity_multiplier"], 0.0)

    def test_missing_distance_with_distance_preference_needs_information(self):
        self.a.max_distance_km = 25
        result = score_pair(self.a, self.b, distance_km=None)
        self.assertEqual(result["eligibility"]["status"], "needs_information")

    def test_calibration_hook_is_bounded_and_separate(self):
        base = score_pair(self.a, self.b, distance_km=20)
        calibrated = score_pair(self.a, self.b, distance_km=20,
                                calibration_factor_provider=lambda _a, _b: .50)
        self.assertEqual(calibrated["calibration_delta"], .15)
        self.assertGreaterEqual(calibrated["final_match_score"], base["final_match_score"])
        self.assertEqual(calibrated["mutual_profile_fit"], base["mutual_profile_fit"])

    def test_negative_calibration_is_bounded(self):
        result = score_pair(self.a, self.b, distance_km=20,
                            calibration_factor_provider=lambda _a, _b: -1.0)
        self.assertEqual(result["calibration_delta"], -.15)

    def test_calibration_cannot_resurrect_excluded_pair(self):
        self.b.attributes["children_preference"] = "no"
        self.a.preferences["children_preference"] = PreferenceAnswer(
            "children_preference", AnswerStatus.ANSWERED, "yes", 5, True
        )
        result = score_pair(self.a, self.b, distance_km=20,
                            calibration_factor_provider=lambda _a, _b: .15)
        self.assertEqual(result["eligibility"]["status"], "not_eligible")
        self.assertIsNone(result["final_match_score"])

    def test_mutual_score_helper_returns_profile_fit(self):
        self.assertEqual(mutual_score(self.a, self.b, distance_km=20),
                         score_pair(self.a, self.b, distance_km=20)["mutual_profile_fit"])

    def test_rank_candidates_sorts_and_filters(self):
        c, d = example_profiles()
        c.user_id = "candidate_c"
        d.user_id = "candidate_d"
        d.attributes["children_preference"] = "no"
        c.attributes["interests"] = ["hiking", "cooking", "music"]
        results = rank_candidates(self.a, [d, c], distances_km={"candidate_c": 20, "candidate_d": 20})
        self.assertTrue(all(r["user_b_id"] != "candidate_d" for r in results))
        self.assertEqual(results, sorted(results, key=lambda x: x["final_match_score"], reverse=True))

    def test_no_scored_preferences_returns_insufficient_not_zero(self):
        self.a.preferences = {}
        result = score_pair(self.a, self.b, distance_km=20)
        self.assertIsNone(result["mutual_profile_fit"])
        self.assertEqual(result["evidence_status"], "insufficient_information")

    def test_score_values_are_bounded(self):
        result = score_pair(self.a, self.b, distance_km=20,
                            calibration_factor_provider=lambda _a, _b: .15)
        self.assertGreaterEqual(result["final_match_score"], 0)
        self.assertLessEqual(result["final_match_score"], 100)

    def test_self_match_raises(self):
        with self.assertRaises(ValueError):
            score_pair(self.a, self.a, distance_km=10)

    def test_candidate_unsure_is_scored_by_matrix_not_treated_as_missing(self):
        self.b.attributes["children_preference"] = "unsure"
        self.a.preferences["children_preference"] = PreferenceAnswer(
            "children_preference", AnswerStatus.ANSWERED, "yes", 5, False
        )
        from matchmaking_engine_v2 import evaluate_feature, FEATURE_RULES
        pref = PreferenceAnswer("children_preference", AnswerStatus.ANSWERED, "yes", 5, False)
        score = evaluate_feature(pref, self.a, self.b, FEATURE_RULES["children_preference"])
        result = score_pair(self.a, self.b, distance_km=20)
        ab = result["directional_scores"]["a_to_b"]
        self.assertIn("children_preference", ab["evaluated_features"])
        self.assertNotIn("children_preference", ab["unresolved_features"])
        self.assertEqual(score, 0.5)

    def test_unknown_active_feature_fails_loudly_instead_of_silently_omitting(self):
        self.a.preferences["unmapped_feature"] = PreferenceAnswer(
            "unmapped_feature", AnswerStatus.ANSWERED, "value", 4
        )
        with self.assertRaises(KeyError):
            score_pair(self.a, self.b, distance_km=20)

    def test_shared_hobby_directional_score_is_normalized(self):
        from matchmaking_engine_v2 import _directional_score, CATEGORY_WEIGHTS, FEATURE_RULES
        profile = UserProfile(
            user_id="x", age=30, gender="x", interested_in_genders={"y"},
            min_preferred_age=18, max_preferred_age=99,
            attributes={},
            preferences={"shared_hobbies": PreferenceAnswer(
                "shared_hobbies", AnswerStatus.ANSWERED, ["hiking"], 5
            )},
        )
        candidate = UserProfile(
            user_id="y", age=30, gender="y", interested_in_genders={"x"},
            min_preferred_age=18, max_preferred_age=99,
            attributes={"interests": ["hiking"]}, preferences={},
        )
        directional = _directional_score(profile, candidate, FEATURE_RULES, CATEGORY_WEIGHTS,
                                          importance_power=1.8)
        expected = (1 - math.exp(-.75)) * 100
        self.assertAlmostEqual(directional.score, expected, places=2)
        self.assertLessEqual(directional.score, 100)

    def test_rank_candidates_skips_requester_self(self):
        self_result = rank_candidates(self.a, [self.a, self.b], distances_km={"bob": 20})
        self.assertTrue(all(r["user_b_id"] != self.a.user_id for r in self_result))

    def test_one_category_alone_is_not_marked_sufficient(self):
        self.a.preferences = {
            "shared_hobbies": PreferenceAnswer("shared_hobbies", AnswerStatus.ANSWERED, ["hiking"], 5)
        }
        self.b.preferences = {
            "shared_hobbies": PreferenceAnswer("shared_hobbies", AnswerStatus.ANSWERED, ["hiking"], 5)
        }
        result = score_pair(self.a, self.b, distance_km=20)
        self.assertEqual(result["evidence_status"], "insufficient_information")

    def test_explicit_numeric_dealbreaker_threshold(self):
        self.a.dealbreakers["age_preference"] = DealbreakerCondition(
            "age_preference", min_threshold=30
        )
        self.b.attributes["age_preference"] = 28
        result = score_pair(self.a, self.b, distance_km=20)
        self.assertEqual(result["eligibility"]["status"], "not_eligible")

    def test_calibration_provider_is_not_called_for_ineligible_pair(self):
        self.b.attributes["children_preference"] = "no"
        self.a.preferences["children_preference"] = PreferenceAnswer(
            "children_preference", AnswerStatus.ANSWERED, "yes", 5, True
        )
        def should_not_run(_a, _b):
            raise AssertionError("calibration must not run for an excluded pair")
        result = score_pair(self.a, self.b, distance_km=20,
                            calibration_factor_provider=should_not_run)
        self.assertEqual(result["eligibility"]["status"], "not_eligible")

    def test_thirty_synthetic_profiles_can_be_ranked(self):
        from synthetic_data_v2 import generate_synthetic_profiles
        profiles = generate_synthetic_profiles(count=30, seed=42)
        self.assertEqual(len(profiles), 30)
        requester = profiles[0]
        candidates = [p for p in profiles if p.user_id != requester.user_id]
        distances = {p.user_id: 25.0 for p in candidates}
        ranked = rank_candidates(
            requester, candidates, distances_km=distances,
            top_n=10, include_provisional=True,
        )
        self.assertLessEqual(len(ranked), 10)
        self.assertTrue(all(r["final_match_score"] is not None for r in ranked))
        self.assertEqual(ranked, sorted(ranked, key=lambda r: r["final_match_score"], reverse=True))


if __name__ == "__main__":
    unittest.main(verbosity=2)
