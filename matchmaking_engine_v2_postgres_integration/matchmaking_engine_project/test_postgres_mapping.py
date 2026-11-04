from __future__ import annotations

import json
import unittest
from datetime import date
from pathlib import Path

from matchmaking_engine_v2 import AnswerStatus, FEATURE_RULES
from questionnaire_mapping import age_on, build_user_profile

CATALOG = json.loads(Path(__file__).with_name("questionnaire_catalog_v2.json").read_text(encoding="utf-8"))
QUESTIONS = CATALOG["questions"]


class QuestionnaireCatalogTests(unittest.TestCase):
    def test_every_engine_rule_has_a_partner_preference_question(self):
        mapped = {
            q["engine_key"] for q in QUESTIONS
            if q["answer_role"] == "partner_preference"
        }
        self.assertEqual(set(FEATURE_RULES), mapped)

    def test_every_candidate_attribute_is_asked_as_a_self_attribute(self):
        mapped = {
            q["engine_key"] for q in QUESTIONS
            if q["answer_role"] == "attribute"
        }
        required = set()
        for rule in FEATURE_RULES.values():
            required.add(rule.candidate_attribute_key)
            if rule.requester_attribute_key:
                required.add(rule.requester_attribute_key)
        self.assertTrue(required.issubset(mapped), sorted(required - mapped))

    def test_question_keys_are_unique(self):
        keys = [(q["question_key"], q["question_version"]) for q in QUESTIONS]
        self.assertEqual(len(keys), len(set(keys)))

    def test_exploratory_personality_items_are_not_scoring_inputs(self):
        personality = [q for q in QUESTIONS if q["module_key"] == "personality"]
        self.assertEqual(len(personality), 15)
        self.assertTrue(all(q["answer_role"] == "exploratory" for q in personality))


class QuestionnaireMappingTests(unittest.TestCase):
    def setUp(self):
        self.profile_row = {
            "user_id": "user-1",
            "birth_date": date(1995, 6, 15),
            "gender_identity": "woman",
            "interested_in_genders": ["man"],
            "min_preferred_age": 27,
            "max_preferred_age": 40,
            "max_distance_km": 50,
            "distance_mode": "flexible",
            "is_active": True,
        }

    def row(self, key, role, answer_type, status="answered", engine_key=None,
            selected_options=None, numeric_value=None, importance=4, non_negotiable=False):
        return {
            "question_key": key,
            "answer_role": role,
            "answer_type": answer_type,
            "response_status": status,
            "engine_key": engine_key,
            "selected_options": selected_options or [],
            "numeric_value": numeric_value,
            "text_value": None,
            "date_value": None,
            "importance": importance,
            "non_negotiable": non_negotiable,
        }

    def test_maps_attributes_and_partner_preferences_separately(self):
        rows = [
            self.row("INT01", "attribute", "single_choice", engine_key="relationship_goal",
                     selected_options=["serious_long_term"]),
            self.row("PREF_REL_GOAL", "partner_preference", "single_choice", engine_key="relationship_goal",
                     selected_options=["marriage_oriented"], importance=5),
        ]
        profile = build_user_profile(self.profile_row, rows, today=date(2026, 11, 1))
        self.assertEqual(profile.attributes["relationship_goal"], "serious_long_term")
        self.assertEqual(profile.preferences["relationship_goal"].value, "marriage_oriented")
        self.assertEqual(profile.preferences["relationship_goal"].importance, 5)

    def test_maps_unsure_as_explicit_not_missing(self):
        rows = [self.row("PREF_CHILDREN", "partner_preference", "single_choice",
                         status="unsure", engine_key="children_preference", importance=5)]
        profile = build_user_profile(self.profile_row, rows)
        pref = profile.preferences["children_preference"]
        self.assertEqual(pref.status, AnswerStatus.UNSURE)
        self.assertEqual(pref.value, "unsure")

    def test_maps_no_preference_to_zero_weight(self):
        rows = [self.row("PREF_CHILDREN", "partner_preference", "single_choice",
                         status="no_preference", engine_key="children_preference", importance=5)]
        profile = build_user_profile(self.profile_row, rows)
        pref = profile.preferences["children_preference"]
        self.assertEqual(pref.status, AnswerStatus.NO_PREFERENCE)
        self.assertEqual(pref.importance, 0)
        self.assertFalse(pref.non_negotiable)

    def test_maps_skipped_without_fabricating_an_answer(self):
        rows = [self.row("PREF_CHILDREN", "partner_preference", "single_choice",
                         status="skipped", engine_key="children_preference", importance=5,
                         non_negotiable=True)]
        profile = build_user_profile(self.profile_row, rows)
        pref = profile.preferences["children_preference"]
        self.assertEqual(pref.status, AnswerStatus.SKIPPED)
        self.assertFalse(pref.non_negotiable)

    def test_maps_multi_selects(self):
        rows = [self.row("PREF_SHARED_HOBBIES", "partner_preference", "multi_choice",
                         engine_key="shared_hobbies", selected_options=["hiking", "cooking"], importance=3)]
        profile = build_user_profile(self.profile_row, rows)
        self.assertEqual(profile.preferences["shared_hobbies"].value, ["hiking", "cooking"])

    def test_maps_importance_only_social_style_preference(self):
        rows = [self.row("PREF_SOCIAL_STYLE_FIT", "partner_preference", "importance_only",
                         engine_key="social_style_pair_fit", importance=4)]
        profile = build_user_profile(self.profile_row, rows)
        pref = profile.preferences["social_style_pair_fit"]
        self.assertEqual(pref.status, AnswerStatus.ANSWERED)
        self.assertIsNone(pref.value)
        self.assertEqual(pref.importance, 4)

    def test_maps_custom_dealbreaker(self):
        profile = build_user_profile(
            self.profile_row, [],
            dealbreaker_rows=[{
                "feature_key": "children_preference",
                "disallowed_values": ["no"],
                "min_threshold": None,
                "max_threshold": None,
                "is_active": True,
            }],
        )
        self.assertEqual(profile.dealbreakers["children_preference"].disallowed_values, {"no"})

    def test_birth_date_age_calculation(self):
        self.assertEqual(age_on(date(2000, 11, 2), today=date(2026, 11, 1)), 25)
        self.assertEqual(age_on(date(2000, 10, 31), today=date(2026, 11, 1)), 26)


class _FakeCursor:
    def __init__(self, one=None, many=None):
        self._one = one
        self._many = many or []

    def fetchone(self):
        return self._one

    def fetchall(self):
        return self._many


class _FakeTransaction:
    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False


class _FakeSeedConnection:
    def __init__(self):
        self.next_question_id = 1
        self.calls = []

    def transaction(self):
        return _FakeTransaction()

    def execute(self, sql, params=None):
        self.calls.append((sql, params))
        if "INSERT INTO matchmaking.questions" in sql:
            row = {"question_id": self.next_question_id}
            self.next_question_id += 1
            return _FakeCursor(one=row)
        return _FakeCursor()


class _FakeAnswerConnection:
    def __init__(self, question_row, option_rows=None):
        self.question_row = question_row
        self.option_rows = option_rows or []
        self.calls = []

    def transaction(self):
        return _FakeTransaction()

    def execute(self, sql, params=None):
        self.calls.append((sql, params))
        if "SELECT question_id, answer_type" in sql:
            return _FakeCursor(one=self.question_row)
        if "SELECT option_id, option_key" in sql:
            return _FakeCursor(many=self.option_rows)
        if "INSERT INTO matchmaking.user_answers" in sql:
            return _FakeCursor(one={"answer_id": 123})
        return _FakeCursor()


class PostgresAdapterContractTests(unittest.TestCase):
    def test_seed_catalog_visits_all_catalogue_questions(self):
        from seed_questionnaire import seed_catalog
        connection = _FakeSeedConnection()
        count = seed_catalog(connection)
        self.assertEqual(count, len(QUESTIONS))
        question_inserts = [call for call in connection.calls if "INSERT INTO matchmaking.questions" in call[0]]
        self.assertEqual(len(question_inserts), len(QUESTIONS))

    def test_repository_save_answer_writes_selected_option(self):
        from postgres_repository import PostgresMatchmakingRepository
        connection = _FakeAnswerConnection(
            {"question_id": 10, "answer_type": "single_choice", "answer_role": "partner_preference",
             "importance_enabled": True, "non_negotiable_enabled": True, "scale_min": None, "scale_max": None},
            [{"option_id": 45, "option_key": "yes"}],
        )
        repository = PostgresMatchmakingRepository(connection)
        answer_id = repository.save_answer(
            "user-1", "PREF_CHILDREN", selected_options=["yes"], importance=5, non_negotiable=True,
        )
        self.assertEqual(answer_id, 123)
        self.assertTrue(any("INSERT INTO matchmaking.user_answer_options" in sql for sql, _ in connection.calls))

    def test_repository_requires_importance_for_partner_preference(self):
        from postgres_repository import PostgresMatchmakingRepository
        connection = _FakeAnswerConnection(
            {"question_id": 10, "answer_type": "single_choice", "answer_role": "partner_preference",
             "importance_enabled": True, "non_negotiable_enabled": False, "scale_min": None, "scale_max": None},
            [{"option_id": 45, "option_key": "yes"}],
        )
        repository = PostgresMatchmakingRepository(connection)
        with self.assertRaises(ValueError):
            repository.save_answer("user-1", "PREF_REL_GOAL", selected_options=["yes"])

    def test_repository_rejects_unknown_choice_option(self):
        from postgres_repository import PostgresMatchmakingRepository
        connection = _FakeAnswerConnection(
            {"question_id": 10, "answer_type": "single_choice", "answer_role": "partner_preference",
             "importance_enabled": True, "non_negotiable_enabled": False, "scale_min": None, "scale_max": None},
            [],
        )
        repository = PostgresMatchmakingRepository(connection)
        with self.assertRaises(ValueError):
            repository.save_answer("user-1", "PREF_REL_GOAL", selected_options=["not-an-option"], importance=4)


if __name__ == "__main__":
    unittest.main()
