"""PostgreSQL persistence adapter for Matchmaking Engine V2.

Requires psycopg 3. The core scorer and questionnaire mapper do not require it.
All SQL is scoped to the `matchmaking` schema created by migration 001.
"""
from __future__ import annotations

import copy
import json
import os
from math import isfinite
from datetime import date
from typing import Any, Dict, Iterable, List, Mapping, Optional, Sequence

from questionnaire_mapping import build_user_profile


class PostgresMatchmakingRepository:
    def __init__(self, connection: Any):
        self.connection = connection

    @classmethod
    def connect(cls, dsn: Optional[str] = None) -> "PostgresMatchmakingRepository":
        """Open an autocommit psycopg 3 connection using MATCHMAKING_DATABASE_URL.

        Single-statement repository writes commit automatically. Multi-step
        operations such as save_answer() use an explicit transaction block.
        """
        dsn = dsn or os.environ.get("MATCHMAKING_DATABASE_URL")
        if not dsn:
            raise ValueError("Provide a PostgreSQL DSN or set MATCHMAKING_DATABASE_URL")
        try:
            import psycopg
            from psycopg.rows import dict_row
        except ImportError as exc:
            raise RuntimeError("Install psycopg 3: pip install -r requirements-postgres.txt") from exc
        connection = psycopg.connect(dsn, row_factory=dict_row, autocommit=True)
        return cls(connection)

    def close(self) -> None:
        self.connection.close()

    def upsert_profile(self, profile: Mapping[str, Any]) -> None:
        """Create/update matchmaking-only profile fields for an existing app user ID.

        The host application remains responsible for authentication and its own
        users table. `user_id` is the host application's stringified ID.
        """
        required = {"user_id", "birth_date", "gender_identity", "interested_in_genders"}
        missing = required - set(profile)
        if missing:
            raise ValueError(f"Missing profile fields: {sorted(missing)}")
        self.connection.execute(
            """
            INSERT INTO matchmaking.profiles (
                user_id, birth_date, gender_identity, interested_in_genders,
                min_preferred_age, max_preferred_age, max_distance_km, distance_mode,
                latitude, longitude, location_label, is_active, updated_at
            ) VALUES (
                %(user_id)s, %(birth_date)s, %(gender_identity)s, %(interested_in_genders)s,
                %(min_preferred_age)s, %(max_preferred_age)s, %(max_distance_km)s, %(distance_mode)s,
                %(latitude)s, %(longitude)s, %(location_label)s, %(is_active)s, NOW()
            )
            ON CONFLICT (user_id) DO UPDATE SET
                birth_date = EXCLUDED.birth_date,
                gender_identity = EXCLUDED.gender_identity,
                interested_in_genders = EXCLUDED.interested_in_genders,
                min_preferred_age = EXCLUDED.min_preferred_age,
                max_preferred_age = EXCLUDED.max_preferred_age,
                max_distance_km = EXCLUDED.max_distance_km,
                distance_mode = EXCLUDED.distance_mode,
                latitude = EXCLUDED.latitude,
                longitude = EXCLUDED.longitude,
                location_label = EXCLUDED.location_label,
                is_active = EXCLUDED.is_active,
                updated_at = NOW()
            """,
            {
                "user_id": str(profile["user_id"]),
                "birth_date": profile["birth_date"],
                "gender_identity": profile["gender_identity"],
                "interested_in_genders": list(profile["interested_in_genders"]),
                "min_preferred_age": int(profile.get("min_preferred_age", 18)),
                "max_preferred_age": int(profile.get("max_preferred_age", 99)),
                "max_distance_km": profile.get("max_distance_km"),
                "distance_mode": profile.get("distance_mode", "flexible"),
                "latitude": profile.get("latitude"),
                "longitude": profile.get("longitude"),
                "location_label": profile.get("location_label"),
                "is_active": bool(profile.get("is_active", True)),
            },
        )

    def save_answer(
        self,
        user_id: str,
        question_key: str,
        *,
        question_version: int = 1,
        response_status: str = "answered",
        selected_options: Optional[Sequence[str]] = None,
        numeric_value: Optional[float] = None,
        text_value: Optional[str] = None,
        date_value: Optional[date] = None,
        importance: Optional[int] = None,
        non_negotiable: bool = False,
    ) -> int:
        """Validate and upsert a response, replacing its selected options atomically."""
        valid_statuses = {"answered", "unsure", "skipped", "no_preference", "prefer_not_to_answer"}
        if response_status not in valid_statuses:
            raise ValueError(f"Unsupported response_status: {response_status}")
        options = list(selected_options or [])
        if len(options) != len(set(options)):
            raise ValueError("selected_options cannot contain duplicates")

        with self.connection.transaction():
            q = self.connection.execute(
                """
                SELECT question_id, answer_type, answer_role, importance_enabled,
                       non_negotiable_enabled, scale_min, scale_max
                FROM matchmaking.questions
                WHERE question_key = %s AND question_version = %s AND is_active = TRUE
                """,
                (question_key, question_version),
            ).fetchone()
            if not q:
                raise KeyError(f"Active question not found: {question_key} v{question_version}")
            if non_negotiable and not q["non_negotiable_enabled"]:
                raise ValueError(f"Question {question_key} does not allow non-negotiable preferences")
            if q["answer_role"] != "partner_preference" and non_negotiable:
                raise ValueError("Only partner-preference answers can be marked non-negotiable")
            if response_status == "no_preference":
                importance = 0
                non_negotiable = False
            elif response_status in {"skipped", "prefer_not_to_answer"}:
                importance = 0
                non_negotiable = False
            elif importance is None:
                if q["answer_role"] == "partner_preference" and q["importance_enabled"]:
                    raise ValueError(f"Question {question_key} requires an importance rating")
                importance = 3
            if not 0 <= importance <= 5:
                raise ValueError("importance must be between 0 and 5")
            if (q["answer_role"] == "partner_preference" and q["importance_enabled"]
                    and response_status in {"answered", "unsure"} and not 1 <= importance <= 5):
                raise ValueError(f"Question {question_key} requires importance between 1 and 5")
            if non_negotiable and response_status != "answered":
                raise ValueError("Non-negotiable must be attached to an explicit answered value")

            if response_status != "answered" and (
                options or numeric_value is not None or text_value is not None or date_value is not None
            ):
                raise ValueError("Non-answered responses cannot contain a value")
            if q["answer_type"] == "single_choice" and response_status == "answered" and len(options) != 1:
                raise ValueError("Single-choice questions require exactly one selected option")
            if q["answer_type"] == "multi_choice" and response_status == "answered":
                if numeric_value is not None or text_value is not None or date_value is not None:
                    raise ValueError("Multi-choice questions must use selected_options")
            elif q["answer_type"] in {"single_choice", "importance_only"}:
                if numeric_value is not None or text_value is not None or date_value is not None:
                    raise ValueError(f"{q['answer_type']} question cannot use scalar value columns")
            elif q["answer_type"] in {"scale", "numeric"} and response_status == "answered":
                if numeric_value is None or text_value is not None or date_value is not None:
                    raise ValueError("Scale/numeric questions require only numeric_value")
                numeric_float = float(numeric_value)
                if not isfinite(numeric_float):
                    raise ValueError("numeric_value must be finite")
                if q["scale_min"] is not None and numeric_float < float(q["scale_min"]):
                    raise ValueError(f"numeric_value is below the allowed minimum for {question_key}")
                if q["scale_max"] is not None and numeric_float > float(q["scale_max"]):
                    raise ValueError(f"numeric_value is above the allowed maximum for {question_key}")
            elif q["answer_type"] == "text" and response_status == "answered":
                if text_value is None or numeric_value is not None or date_value is not None:
                    raise ValueError("Text questions require only text_value")
            elif q["answer_type"] == "date" and response_status == "answered":
                if date_value is None or numeric_value is not None or text_value is not None:
                    raise ValueError("Date questions require only date_value")

            if q["answer_type"] not in {"single_choice", "multi_choice"} and options:
                raise ValueError("Only choice questions can receive selected_options")
            if q["answer_type"] == "importance_only" and response_status == "answered" and importance <= 0:
                raise ValueError("Importance-only questions require importance between 1 and 5")

            option_ids: List[int] = []
            if options:
                rows = self.connection.execute(
                    """
                    SELECT option_id, option_key
                    FROM matchmaking.question_options
                    WHERE question_id = %s AND option_key = ANY(%s) AND is_active = TRUE
                    """,
                    (q["question_id"], options),
                ).fetchall()
                option_lookup = {row["option_key"]: row["option_id"] for row in rows}
                if len(option_lookup) != len(set(options)):
                    unknown = sorted(set(options) - set(option_lookup))
                    raise ValueError(f"Unknown option(s) for {question_key}: {unknown}")
                option_ids = [option_lookup[key] for key in options]

            answer = self.connection.execute(
                """
                INSERT INTO matchmaking.user_answers (
                    user_id, question_id, response_status, numeric_value, text_value,
                    date_value, importance, non_negotiable, updated_at
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, NOW())
                ON CONFLICT (user_id, question_id) DO UPDATE SET
                    response_status = EXCLUDED.response_status,
                    numeric_value = EXCLUDED.numeric_value,
                    text_value = EXCLUDED.text_value,
                    date_value = EXCLUDED.date_value,
                    importance = EXCLUDED.importance,
                    non_negotiable = EXCLUDED.non_negotiable,
                    updated_at = NOW()
                RETURNING answer_id
                """,
                (str(user_id), q["question_id"], response_status, numeric_value, text_value,
                 date_value, importance, non_negotiable),
            ).fetchone()
            answer_id = answer["answer_id"]
            self.connection.execute(
                "DELETE FROM matchmaking.user_answer_options WHERE answer_id = %s", (answer_id,)
            )
            for option_id in option_ids:
                self.connection.execute(
                    """
                    INSERT INTO matchmaking.user_answer_options (answer_id, question_id, option_id)
                    VALUES (%s, %s, %s)
                    """,
                    (answer_id, q["question_id"], option_id),
                )
        return int(answer_id)

    def get_questionnaire(self, *, module_key: Optional[str] = None) -> List[Mapping[str, Any]]:
        """Return active questions and their active options for the onboarding UI."""
        return self.connection.execute(
            """
            SELECT q.question_key, q.question_version, q.module_key, q.prompt,
                   q.answer_type, q.answer_role, q.engine_key, q.is_required,
                   q.importance_enabled, q.non_negotiable_enabled, q.scale_min, q.scale_max,
                   q.help_text,
                   COALESCE(
                       JSONB_AGG(JSONB_BUILD_OBJECT(
                           'option_key', qo.option_key,
                           'label', qo.label,
                           'display_order', qo.display_order
                       ) ORDER BY qo.display_order, qo.option_key)
                       FILTER (WHERE qo.option_id IS NOT NULL),
                       '[]'::jsonb
                   ) AS options
            FROM matchmaking.questions q
            LEFT JOIN matchmaking.question_options qo
              ON qo.question_id = q.question_id AND qo.is_active = TRUE
            WHERE q.is_active = TRUE
              AND (%s IS NULL OR q.module_key = %s)
            GROUP BY q.question_id
            ORDER BY q.module_key, q.question_id
            """,
            (module_key, module_key),
        ).fetchall()

    def save_dealbreaker(
        self,
        user_id: str,
        feature_key: str,
        *,
        disallowed_values: Optional[Sequence[Any]] = None,
        min_threshold: Optional[float] = None,
        max_threshold: Optional[float] = None,
    ) -> None:
        """Upsert one explicit user-defined deal-breaker for a feature."""
        if not feature_key:
            raise ValueError("feature_key must be non-empty")
        if min_threshold is not None and max_threshold is not None and min_threshold > max_threshold:
            raise ValueError("min_threshold cannot exceed max_threshold")
        values = list(disallowed_values or [])
        self.connection.execute(
            """
            INSERT INTO matchmaking.user_dealbreakers (
                user_id, feature_key, disallowed_values, min_threshold, max_threshold, is_active
            ) VALUES (%s, %s, %s::jsonb, %s, %s, TRUE)
            ON CONFLICT (user_id, feature_key) DO UPDATE SET
                disallowed_values = EXCLUDED.disallowed_values,
                min_threshold = EXCLUDED.min_threshold,
                max_threshold = EXCLUDED.max_threshold,
                is_active = TRUE
            """,
            (str(user_id), feature_key, json.dumps(values), min_threshold, max_threshold),
        )

    def deactivate_dealbreaker(self, user_id: str, feature_key: str) -> None:
        self.connection.execute(
            """
            UPDATE matchmaking.user_dealbreakers
               SET is_active = FALSE
             WHERE user_id = %s AND feature_key = %s
            """,
            (str(user_id), feature_key),
        )

    def block_user(self, blocker_user_id: str, blocked_user_id: str) -> None:
        if str(blocker_user_id) == str(blocked_user_id):
            raise ValueError("A user cannot block themselves")
        self.connection.execute(
            """
            INSERT INTO matchmaking.user_blocks (blocker_user_id, blocked_user_id)
            VALUES (%s, %s) ON CONFLICT DO NOTHING
            """,
            (str(blocker_user_id), str(blocked_user_id)),
        )

    def unblock_user(self, blocker_user_id: str, blocked_user_id: str) -> None:
        self.connection.execute(
            "DELETE FROM matchmaking.user_blocks WHERE blocker_user_id = %s AND blocked_user_id = %s",
            (str(blocker_user_id), str(blocked_user_id)),
        )

    def get_profile(self, user_id: str):
        profile_row = self.connection.execute(
            """
            SELECT user_id, birth_date, gender_identity, interested_in_genders,
                   min_preferred_age, max_preferred_age, max_distance_km, distance_mode,
                   is_active
            FROM matchmaking.profiles WHERE user_id = %s
            """,
            (str(user_id),),
        ).fetchone()
        if not profile_row:
            return None

        answer_rows = self.fetch_answer_rows(user_id)
        dealbreaker_rows = self.connection.execute(
            """
            SELECT feature_key, disallowed_values, min_threshold, max_threshold, is_active
            FROM matchmaking.user_dealbreakers
            WHERE user_id = %s AND is_active = TRUE
            """,
            (str(user_id),),
        ).fetchall()
        blocked_rows = self.connection.execute(
            "SELECT blocked_user_id FROM matchmaking.user_blocks WHERE blocker_user_id = %s",
            (str(user_id),),
        ).fetchall()
        blocked_ids = [row["blocked_user_id"] for row in blocked_rows]
        return build_user_profile(
            profile_row, answer_rows,
            dealbreaker_rows=dealbreaker_rows,
            blocked_user_ids=blocked_ids,
        )

    def fetch_answer_rows(self, user_id: str) -> List[Mapping[str, Any]]:
        return self.connection.execute(
            """
            SELECT q.question_key, q.answer_type, q.answer_role, q.engine_key,
                   ua.response_status, ua.numeric_value, ua.text_value, ua.date_value,
                   ua.importance, ua.non_negotiable,
                   COALESCE(
                       ARRAY_AGG(qo.option_key ORDER BY qo.display_order, qo.option_key)
                           FILTER (WHERE qo.option_key IS NOT NULL),
                       ARRAY[]::TEXT[]
                   ) AS selected_options
            FROM matchmaking.user_answers ua
            JOIN matchmaking.questions q ON q.question_id = ua.question_id
            LEFT JOIN matchmaking.user_answer_options uao ON uao.answer_id = ua.answer_id
            LEFT JOIN matchmaking.question_options qo ON qo.option_id = uao.option_id
            WHERE ua.user_id = %s AND q.is_active = TRUE
            GROUP BY q.question_key, q.answer_type, q.answer_role, q.engine_key,
                     ua.response_status, ua.numeric_value, ua.text_value, ua.date_value,
                     ua.importance, ua.non_negotiable
            ORDER BY q.question_key
            """,
            (str(user_id),),
        ).fetchall()

    def find_candidate_profiles(self, user_id: str, *, limit: int = 300):
        """Fetch a bounded pool passing mutual age/gender and block filters.

        The engine rechecks eligibility after loading. The limit is a prototype
        safeguard; production should use indexed/geospatial candidate retrieval.
        """
        if limit < 1 or limit > 5000:
            raise ValueError("limit must be between 1 and 5000")
        ids = self.connection.execute(
            """
            WITH requester AS (
                SELECT p.*,
                       DATE_PART('year', AGE(CURRENT_DATE, p.birth_date))::INTEGER AS age
                FROM matchmaking.profiles p
                WHERE p.user_id = %s AND p.is_active = TRUE
            )
            SELECT c.user_id
            FROM matchmaking.profiles c
            CROSS JOIN requester r
            WHERE c.is_active = TRUE
              AND c.user_id <> r.user_id
              AND DATE_PART('year', AGE(CURRENT_DATE, c.birth_date))::INTEGER
                    BETWEEN r.min_preferred_age AND r.max_preferred_age
              AND r.age BETWEEN c.min_preferred_age AND c.max_preferred_age
              AND ('*' = ANY(r.interested_in_genders) OR c.gender_identity = ANY(r.interested_in_genders))
              AND ('*' = ANY(c.interested_in_genders) OR r.gender_identity = ANY(c.interested_in_genders))
              AND NOT EXISTS (
                  SELECT 1 FROM matchmaking.user_blocks b
                  WHERE (b.blocker_user_id = r.user_id AND b.blocked_user_id = c.user_id)
                     OR (b.blocker_user_id = c.user_id AND b.blocked_user_id = r.user_id)
              )
            ORDER BY c.updated_at DESC
            LIMIT %s
            """,
            (str(user_id), limit),
        ).fetchall()
        results = []
        for row in ids:
            profile = self.get_profile(row["user_id"])
            if profile is not None:
                results.append(profile)
        return results

    def get_coordinates(self, user_id: str):
        row = self.connection.execute(
            "SELECT latitude, longitude FROM matchmaking.profiles WHERE user_id = %s",
            (str(user_id),),
        ).fetchone()
        if not row or row["latitude"] is None or row["longitude"] is None:
            return None
        return float(row["latitude"]), float(row["longitude"])

    def save_match_result(self, result: Mapping[str, Any]) -> None:
        """Upsert a result using a canonical unordered pair key."""
        user_a = str(result["user_a_id"])
        user_b = str(result["user_b_id"])
        low, high = sorted((user_a, user_b))
        persisted = copy.deepcopy(dict(result))
        if user_a != low:
            persisted["user_a_id"], persisted["user_b_id"] = user_b, user_a
            directional = persisted.get("directional_scores") or {}
            directional["a_to_b"], directional["b_to_a"] = directional.get("b_to_a"), directional.get("a_to_b")
            distance_info = persisted.get("distance") or {}
            per_user = distance_info.get("per_user_multiplier")
            if isinstance(per_user, dict):
                per_user["a"], per_user["b"] = per_user.get("b"), per_user.get("a")
            warnings = persisted.get("compatibility_warnings") or []
            persisted["compatibility_warnings"] = [
                item.replace("a_to_b:", "__swap__:").replace("b_to_a:", "a_to_b:").replace("__swap__:", "b_to_a:")
                for item in warnings
            ]
        eligibility = persisted.get("eligibility", {})
        self.connection.execute(
            """
            INSERT INTO matchmaking.user_match_scores (
                user_low_id, user_high_id, model_version, eligibility_status,
                mutual_profile_fit, final_match_score, evidence_status, result_json, evaluated_at
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s::jsonb, NOW())
            ON CONFLICT (user_low_id, user_high_id, model_version) DO UPDATE SET
                eligibility_status = EXCLUDED.eligibility_status,
                mutual_profile_fit = EXCLUDED.mutual_profile_fit,
                final_match_score = EXCLUDED.final_match_score,
                evidence_status = EXCLUDED.evidence_status,
                result_json = EXCLUDED.result_json,
                evaluated_at = NOW()
            """,
            (
                low, high, result.get("model_version", "2.0.0"),
                eligibility.get("status", "needs_information"),
                persisted.get("mutual_profile_fit"), persisted.get("final_match_score"),
                persisted.get("evidence_status"), json.dumps(persisted, default=str),
            ),
        )

    def record_event(
        self,
        actor_user_id: str,
        target_user_id: str,
        event_type: str,
        *,
        model_version: Optional[str] = None,
        metadata: Optional[Mapping[str, Any]] = None,
    ) -> None:
        """Record a recommendation/interaction event; do not store chat content here."""
        self.connection.execute(
            """
            INSERT INTO matchmaking.match_events (
                actor_user_id, target_user_id, event_type, model_version, metadata
            ) VALUES (%s, %s, %s, %s, %s::jsonb)
            """,
            (str(actor_user_id), str(target_user_id), event_type, model_version,
             json.dumps(dict(metadata or {}), default=str)),
        )
