import unittest

from matchmaking_engine_v2 import example_profiles
from matching_service import haversine_km, run_recommendations


class FakeRepository:
    def __init__(self):
        self.a, self.b = example_profiles()
        self.b.user_id = "candidate-b"
        self.saved = []
        self.locations = {self.a.user_id: (28.6139, 77.2090), self.b.user_id: (28.7041, 77.1025)}

    def get_profile(self, user_id):
        return self.a if user_id == self.a.user_id else None

    def find_candidate_profiles(self, user_id, *, limit=300):
        self.assert_requester(user_id)
        return [self.b]

    def assert_requester(self, user_id):
        if user_id != self.a.user_id:
            raise AssertionError("Unexpected requester")

    def get_coordinates(self, user_id):
        return self.locations.get(user_id)

    def save_match_result(self, result):
        self.saved.append(result)


class MatchingServiceTests(unittest.TestCase):
    def test_haversine_same_point_is_zero(self):
        self.assertAlmostEqual(haversine_km((28.6, 77.2), (28.6, 77.2)), 0.0, places=6)

    def test_haversine_delhi_points_are_reasonable(self):
        distance = haversine_km((28.6139, 77.2090), (28.7041, 77.1025))
        self.assertGreater(distance, 10)
        self.assertLess(distance, 20)

    def test_missing_coordinates_return_none(self):
        self.assertIsNone(haversine_km((28.6, 77.2), None))

    def test_run_recommendations_saves_eligible_results(self):
        repo = FakeRepository()
        results = run_recommendations(repo, "alice", top_n=5)
        self.assertEqual(len(results), 1)
        self.assertEqual(len(repo.saved), 1)
        self.assertEqual(results[0]["user_a_id"], "alice")
        self.assertEqual(results[0]["user_b_id"], "candidate-b")
        self.assertIsNotNone(results[0]["distance"]["distance_km"])

    def test_run_recommendations_missing_requester_raises(self):
        repo = FakeRepository()
        with self.assertRaises(LookupError):
            run_recommendations(repo, "missing-user")


if __name__ == "__main__":
    unittest.main()
