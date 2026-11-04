"""Map PostgreSQL matchmaking rows into the V2 engine's UserProfile contract.

This module has no database-driver dependency. It accepts dictionary-like rows,
which makes the mapping independently unit-testable.
"""
from __future__ import annotations

from datetime import date, datetime
from typing import Any, Dict, Iterable, Mapping, Optional, Sequence, Set

from matchmaking_engine_v2 import (
    AnswerStatus,
    DealbreakerCondition,
    PreferenceAnswer,
    UserProfile,
)


def _as_date(value: Any) -> date:
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    if isinstance(value, str):
        return date.fromisoformat(value[:10])
    raise ValueError(f"Unsupported birth_date value: {value!r}")


def age_on(birth_date: Any, today: Optional[date] = None) -> int:
    dob = _as_date(birth_date)
    today = today or date.today()
    return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))


def _selected_value(row: Mapping[str, Any]) -> Any:
    answer_type = row.get("answer_type")
    selected = list(row.get("selected_options") or [])
    if answer_type == "importance_only":
        return None
    if answer_type == "multi_choice":
        return selected
    if answer_type == "single_choice":
        if len(selected) == 1:
            return selected[0]
        if len(selected) > 1:
            raise ValueError(f"Single-choice question {row.get('question_key')} has multiple selected options")
        return None
    if answer_type in {"scale", "numeric"}:
        value = row.get("numeric_value")
        return float(value) if value is not None else None
    if answer_type == "text":
        return row.get("text_value")
    if answer_type == "date":
        value = row.get("date_value")
        return value.isoformat() if isinstance(value, (date, datetime)) else value
    raise ValueError(f"Unsupported answer_type {answer_type!r} for {row.get('question_key')}")


def _normalise_status(row: Mapping[str, Any], value: Any) -> AnswerStatus:
    raw = str(row.get("response_status", "answered")).lower()
    if raw in {status.value for status in AnswerStatus}:
        status = AnswerStatus(raw)
    else:
        raise ValueError(f"Unsupported response_status {raw!r}")

    # Support both the normalized DB representation (response_status='unsure')
    # and an older/imported choice row whose option_key is 'unsure'.
    if status == AnswerStatus.ANSWERED and value == "unsure":
        return AnswerStatus.UNSURE
    if status == AnswerStatus.ANSWERED and value == "no_preference":
        return AnswerStatus.NO_PREFERENCE
    return status


def _merge_dealbreaker(
    current: Optional[DealbreakerCondition],
    incoming: DealbreakerCondition,
) -> DealbreakerCondition:
    if current is None:
        return incoming
    minimums = [v for v in (current.min_threshold, incoming.min_threshold) if v is not None]
    maximums = [v for v in (current.max_threshold, incoming.max_threshold) if v is not None]
    return DealbreakerCondition(
        feature_key=incoming.feature_key,
        disallowed_values=set(current.disallowed_values) | set(incoming.disallowed_values),
        min_threshold=max(minimums) if minimums else None,
        max_threshold=min(maximums) if maximums else None,
    )


def build_user_profile(
    profile_row: Mapping[str, Any],
    answer_rows: Iterable[Mapping[str, Any]],
    *,
    dealbreaker_rows: Iterable[Mapping[str, Any]] = (),
    blocked_user_ids: Iterable[str] = (),
    today: Optional[date] = None,
) -> UserProfile:
    """Build a V2 UserProfile from normalized profile/answer/query rows.

    Each answer row must include question metadata (`answer_role`, `engine_key`,
    `answer_type`) as returned by PostgresMatchmakingRepository.fetch_answer_rows.
    """
    user_id = str(profile_row["user_id"])
    attributes: Dict[str, Any] = {}
    preferences: Dict[str, PreferenceAnswer] = {}

    for row in answer_rows:
        role = row.get("answer_role")
        engine_key = row.get("engine_key")
        if role not in {"attribute", "partner_preference"}:
            # Exploratory and feedback answers are persisted but do not affect V2.
            continue
        if not engine_key:
            raise ValueError(f"Scoring question {row.get('question_key')} has no engine_key")

        raw_status = str(row.get("response_status", "answered")).lower()
        value = _selected_value(row) if raw_status == AnswerStatus.ANSWERED.value else None
        status = _normalise_status(row, value)

        if role == "attribute":
            if status in {AnswerStatus.ANSWERED, AnswerStatus.UNSURE}:
                attributes[str(engine_key)] = "unsure" if status == AnswerStatus.UNSURE else value
            # No-preference, skipped and declined answers are not candidate facts.
            continue

        importance = int(row.get("importance", 3) or 0)
        non_negotiable = bool(row.get("non_negotiable", False))
        if status == AnswerStatus.NO_PREFERENCE:
            importance = 0
            non_negotiable = False
        if status in {AnswerStatus.SKIPPED, AnswerStatus.PREFER_NOT_TO_ANSWER}:
            non_negotiable = False
        preferences[str(engine_key)] = PreferenceAnswer(
            feature_key=str(engine_key),
            status=status,
            value=("unsure" if status == AnswerStatus.UNSURE else value),
            importance=importance,
            non_negotiable=non_negotiable,
        )

    dealbreakers: Dict[str, DealbreakerCondition] = {}
    for row in dealbreaker_rows:
        if not row.get("is_active", True):
            continue
        raw_values = row.get("disallowed_values") or []
        if isinstance(raw_values, str):
            # Some drivers return JSONB as text when custom-decoding is disabled.
            import json
            raw_values = json.loads(raw_values)
        condition = DealbreakerCondition(
            feature_key=str(row["feature_key"]),
            disallowed_values=set(raw_values),
            min_threshold=float(row["min_threshold"]) if row.get("min_threshold") is not None else None,
            max_threshold=float(row["max_threshold"]) if row.get("max_threshold") is not None else None,
        )
        dealbreakers[condition.feature_key] = _merge_dealbreaker(dealbreakers.get(condition.feature_key), condition)

    interested = profile_row.get("interested_in_genders") or []
    max_distance = profile_row.get("max_distance_km")
    return UserProfile(
        user_id=user_id,
        age=age_on(profile_row["birth_date"], today=today),
        gender=str(profile_row["gender_identity"]),
        interested_in_genders=set(map(str, interested)),
        min_preferred_age=int(profile_row.get("min_preferred_age", 18)),
        max_preferred_age=int(profile_row.get("max_preferred_age", 99)),
        attributes=attributes,
        preferences=preferences,
        max_distance_km=float(max_distance) if max_distance is not None else None,
        distance_mode=str(profile_row.get("distance_mode", "flexible")),
        blocked_user_ids=set(map(str, blocked_user_ids)),
        dealbreakers=dealbreakers,
        active=bool(profile_row.get("is_active", True)),
    )
