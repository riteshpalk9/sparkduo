import unittest

from matchmaking_engine import (
    AnswerStatus,
    PreferenceAnswer,
    UserProfile,
    example_profiles,
    score_pair,
)


class MatchmakingEngineTests(unittest.TestCase):
    def setUp(self):
        self.a, self.b = example_profiles()

    def test_smoke_test_returns_mutual_score(self):
        result = score_pair(self.a, self.b, distance_km=12)
        self.assertEqual(result["eligibility"]["status"], "eligible")
        self.assertIsNotNone(result["mutual_profile_fit"])
        self.assertEqual(result["evidence_status"], "sufficient")

    def test_non_negotiable_children_conflict_excludes_pair(self):
        self.b.attributes["children_preference"] = "no"
        result = score_pair(self.a, self.b, distance_km=12)
        self.assertEqual(result["eligibility"]["status"], "not_eligible")
        self.assertIsNone(result["mutual_profile_fit"])

    def test_missing_candidate_attribute_reduces_coverage_not_score_to_zero(self):
        del self.b.attributes["family_involvement"]
        # Make this preference flexible so missing data is not a hard-constraint blocker.
        self.a.preferences["children_preference"] = PreferenceAnswer(
            "children_preference", AnswerStatus.ANSWERED, "yes", 5, False
        )
        result = score_pair(self.a, self.b, distance_km=12)
        self.assertLess(result["directional_scores"]["a_to_b"]["coverage"], 1.0)
        self.assertIn("family_involvement", result["unresolved_features"]["a_to_b"])

    def test_no_preference_does_not_contribute(self):
        self.a.preferences["social_style"] = PreferenceAnswer(
            "social_style", AnswerStatus.NO_PREFERENCE, None, 0, False
        )
        result = score_pair(self.a, self.b, distance_km=12)
        self.assertNotIn("social_style", result["directional_scores"]["a_to_b"]["evaluated_features"])

    def test_age_filter_is_mutual(self):
        self.b.age = 40
        result = score_pair(self.a, self.b, distance_km=12)
        self.assertEqual(result["eligibility"]["status"], "not_eligible")

    def test_missing_distance_with_distance_limit_needs_information(self):
        self.a.max_distance_km = 30
        result = score_pair(self.a, self.b, distance_km=None)
        self.assertEqual(result["eligibility"]["status"], "needs_information")

    def test_blocked_pair_is_excluded(self):
        self.a.blocked_user_ids.add(self.b.user_id)
        result = score_pair(self.a, self.b, distance_km=12)
        self.assertEqual(result["eligibility"]["status"], "not_eligible")

    def test_unsure_is_not_a_no_answer(self):
        self.a.preferences["children_preference"] = PreferenceAnswer(
            "children_preference", AnswerStatus.UNSURE, "unsure", 5, False
        )
        result = score_pair(self.a, self.b, distance_km=12)
        self.assertIn("children_preference", result["directional_scores"]["a_to_b"]["evaluated_features"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
