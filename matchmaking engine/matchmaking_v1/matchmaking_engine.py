"""Research-informed, rule-based matchmaking engine (V1 reference implementation).

This module is deliberately independent of a database or web framework. Load UserProfile
objects from your database, call score_pair(), then persist the returned result.

Important: scores are profile-fit ranking signals, NOT probabilities of attraction or
relationship success. Configuration values and compatibility matrices are product
hypotheses that must be validated against real outcomes.
"""

from __future__ import annotations

from dataclasses import dataclass, field, asdict
from enum import Enum
from math import isfinite, sqrt
from typing import Any, Dict, Iterable, Mapping, Optional, Sequence, Set, Tuple


class AnswerStatus(str, Enum):
    ANSWERED = "answered"
    UNSURE = "unsure"
    SKIPPED = "skipped"
    NO_PREFERENCE = "no_preference"
    PREFER_NOT_TO_ANSWER = "prefer_not_to_answer"


@dataclass(frozen=True)
class PreferenceAnswer:
    """One user's preference for a feature of a potential partner.

    value: the desired value (e.g. "yes", 4, or ["hiking", "travel"]).
    importance: 1..5. Use 0 only for an explicit no-preference response.
    non_negotiable: if true, a clear mismatch can exclude the pair.
    """

    feature_key: str
    status: AnswerStatus
    value: Any = None
    importance: int = 3
    non_negotiable: bool = False

    def __post_init__(self) -> None:
        if not self.feature_key:
            raise ValueError("feature_key must be non-empty")
        if self.importance < 0 or self.importance > 5:
            raise ValueError("importance must be between 0 and 5")
        if self.status == AnswerStatus.NO_PREFERENCE and self.importance != 0:
            object.__setattr__(self, "importance", 0)


@dataclass
class UserProfile:
    """Minimum profile contract consumed by the engine.

    attributes stores candidate-side facts/preferences, such as children_preference,
    communication_frequency, social_style, and offered_support_modes.
    preferences stores what this user wants from a partner.
    """

    user_id: str
    age: int
    gender: str
    interested_in_genders: Set[str]
    min_preferred_age: int
    max_preferred_age: int
    attributes: Dict[str, Any] = field(default_factory=dict)
    preferences: Dict[str, PreferenceAnswer] = field(default_factory=dict)
    max_distance_km: Optional[float] = None
    blocked_user_ids: Set[str] = field(default_factory=set)
    active: bool = True


@dataclass(frozen=True)
class FeatureRule:
    """How one preference is compared with a candidate's corresponding attribute.

    method:
      - matrix: categorical compatibility matrix
      - ordinal: ordered categories, scored by normalized distance
      - numeric: normalized numeric distance over [scale_min, scale_max]
      - jaccard: overlap between two multi-select sets
      - exact: 1 for equality, 0 otherwise

    candidate_attribute_key points to the candidate's attributes dictionary.
    """

    feature_key: str
    category: str
    method: str
    candidate_attribute_key: str
    matrix: Mapping[str, Mapping[str, float]] = field(default_factory=dict)
    ordered_values: Sequence[str] = field(default_factory=tuple)
    scale_min: Optional[float] = None
    scale_max: Optional[float] = None


@dataclass(frozen=True)
class DirectionalResult:
    score: Optional[float]
    coverage: float
    category_scores: Mapping[str, Optional[float]]
    category_coverage: Mapping[str, float]
    unresolved_features: Sequence[str]
    evaluated_features: Sequence[str]
    active_preference_weight: float
    evaluable_preference_weight: float


# Importance response (1..5) converted to a 0..1 weight.
IMPORTANCE_MULTIPLIER: Dict[int, float] = {
    1: 0.2,
    2: 0.4,
    3: 0.6,
    4: 0.8,
    5: 1.0,
}

# Initial category weights for the serious/long-term relationship MVP.
# These are tunable product hypotheses, not scientifically established constants.
CATEGORY_WEIGHTS: Dict[str, float] = {
    "relationship_intentions": 20.0,
    "future_plans_family": 25.0,
    "values_partnership": 20.0,
    "communication_conflict": 20.0,
    "lifestyle": 10.0,
    "shared_interests": 5.0,
}

# Initial sample rule set. Extend this configuration as questionnaire features are finalized.
FEATURE_RULES: Dict[str, FeatureRule] = {
    "relationship_goal": FeatureRule(
        feature_key="relationship_goal",
        category="relationship_intentions",
        method="matrix",
        candidate_attribute_key="relationship_goal",
        matrix={
            "marriage_oriented": {"marriage_oriented": 1.0, "serious_long_term": 0.85,
                                  "open_to_long_term": 0.65, "unsure": 0.40},
            "serious_long_term": {"marriage_oriented": 0.85, "serious_long_term": 1.0,
                                   "open_to_long_term": 0.85, "unsure": 0.50},
            "open_to_long_term": {"marriage_oriented": 0.65, "serious_long_term": 0.85,
                                   "open_to_long_term": 0.90, "unsure": 0.50},
            "unsure": {"marriage_oriented": 0.40, "serious_long_term": 0.50,
                       "open_to_long_term": 0.50, "unsure": 0.60},
        },
    ),
    "marriage_preference": FeatureRule(
        feature_key="marriage_preference", category="future_plans_family", method="matrix",
        candidate_attribute_key="marriage_preference",
        matrix={
            "yes": {"yes": 1.0, "no": 0.0, "unsure": 0.5},
            "no": {"yes": 0.0, "no": 1.0, "unsure": 0.5},
            "unsure": {"yes": 0.5, "no": 0.5, "unsure": 0.6},
        },
    ),
    "children_preference": FeatureRule(
        feature_key="children_preference", category="future_plans_family", method="matrix",
        candidate_attribute_key="children_preference",
        matrix={
            "yes": {"yes": 1.0, "no": 0.0, "unsure": 0.5},
            "no": {"yes": 0.0, "no": 1.0, "unsure": 0.5},
            "unsure": {"yes": 0.5, "no": 0.5, "unsure": 0.6},
        },
    ),
    "family_involvement": FeatureRule(
        feature_key="family_involvement", category="future_plans_family", method="ordinal",
        candidate_attribute_key="family_involvement",
        ordered_values=("limited", "advice", "shared", "strong"),
    ),
    "communication_frequency": FeatureRule(
        feature_key="communication_frequency", category="communication_conflict", method="ordinal",
        candidate_attribute_key="communication_frequency",
        ordered_values=("low", "moderate", "high", "very_high"),
    ),
    "social_style": FeatureRule(
        feature_key="social_style", category="lifestyle", method="ordinal",
        candidate_attribute_key="social_style",
        ordered_values=("quiet", "mixed", "social", "very_social"),
    ),
    "shared_hobbies": FeatureRule(
        feature_key="shared_hobbies", category="shared_interests", method="jaccard",
        candidate_attribute_key="interests",
    ),
    "preferred_support_modes": FeatureRule(
        feature_key="preferred_support_modes", category="communication_conflict", method="jaccard",
        candidate_attribute_key="offered_support_modes",
    ),
    "preferred_affection_modes": FeatureRule(
        feature_key="preferred_affection_modes", category="communication_conflict", method="jaccard",
        candidate_attribute_key="expressed_affection_modes",
    ),
}


def _importance_weight(preference: PreferenceAnswer) -> float:
    if preference.status in {
        AnswerStatus.SKIPPED,
        AnswerStatus.NO_PREFERENCE,
        AnswerStatus.PREFER_NOT_TO_ANSWER,
    }:
        return 0.0
    if preference.importance == 0:
        return 0.0
    return IMPORTANCE_MULTIPLIER[preference.importance]


def _as_key(value: Any) -> str:
    return str(value).strip().lower()


def evaluate_feature(
    preference: PreferenceAnswer,
    candidate: UserProfile,
    rule: FeatureRule,
) -> Optional[float]:
    """Return a compatibility value in [0, 1], or None when not evaluable."""
    candidate_value = candidate.attributes.get(rule.candidate_attribute_key)
    if candidate_value is None or preference.status in {
        AnswerStatus.SKIPPED,
        AnswerStatus.PREFER_NOT_TO_ANSWER,
        AnswerStatus.NO_PREFERENCE,
    }:
        return None

    if preference.status == AnswerStatus.UNSURE and preference.value is None:
        pref_value: Any = "unsure"
    else:
        pref_value = preference.value

    if pref_value is None:
        return None

    if rule.method == "matrix":
        row = rule.matrix.get(_as_key(pref_value))
        if row is None:
            raise ValueError(f"No matrix row for {rule.feature_key}: {pref_value!r}")
        score = row.get(_as_key(candidate_value))
        if score is None:
            raise ValueError(
                f"No matrix value for {rule.feature_key}: {pref_value!r} vs {candidate_value!r}"
            )
        return _validate_score(score, rule.feature_key)

    if rule.method == "ordinal":
        values = list(rule.ordered_values)
        if len(values) < 2:
            raise ValueError(f"Ordinal rule {rule.feature_key} needs at least two values")
        try:
            a_idx = values.index(_as_key(pref_value))
            b_idx = values.index(_as_key(candidate_value))
        except ValueError:
            return None
        return 1.0 - abs(a_idx - b_idx) / (len(values) - 1)

    if rule.method == "numeric":
        if rule.scale_min is None or rule.scale_max is None or rule.scale_max <= rule.scale_min:
            raise ValueError(f"Numeric rule {rule.feature_key} needs valid scale_min/scale_max")
        try:
            a_num, b_num = float(pref_value), float(candidate_value)
        except (TypeError, ValueError):
            return None
        if not isfinite(a_num) or not isfinite(b_num):
            return None
        span = rule.scale_max - rule.scale_min
        return max(0.0, 1.0 - abs(a_num - b_num) / span)

    if rule.method == "jaccard":
        try:
            a_set, b_set = set(pref_value), set(candidate_value)
        except TypeError:
            return None
        union = a_set | b_set
        if not union:
            return None
        return len(a_set & b_set) / len(union)

    if rule.method == "exact":
        return 1.0 if pref_value == candidate_value else 0.0

    raise ValueError(f"Unsupported scoring method: {rule.method}")


def _validate_score(score: float, feature_key: str) -> float:
    result = float(score)
    if not isfinite(result) or not 0.0 <= result <= 1.0:
        raise ValueError(f"Compatibility score for {feature_key} must be between 0 and 1")
    return result


def _directional_score(
    requester: UserProfile,
    candidate: UserProfile,
    feature_rules: Mapping[str, FeatureRule],
    category_weights: Mapping[str, float],
) -> DirectionalResult:
    # Per-category accumulators. The denominator includes active preference weight,
    # including preferences whose candidate-side attribute is missing.
    active_weight: Dict[str, float] = {}
    evaluable_weight: Dict[str, float] = {}
    weighted_score: Dict[str, float] = {}
    unresolved: list[str] = []
    evaluated: list[str] = []

    for feature_key, preference in requester.preferences.items():
        weight = _importance_weight(preference)
        if weight <= 0:
            continue
        if feature_key not in feature_rules:
            raise KeyError(f"No FeatureRule configured for preference: {feature_key}")

        rule = feature_rules[feature_key]
        active_weight[rule.category] = active_weight.get(rule.category, 0.0) + weight
        score = evaluate_feature(preference, candidate, rule)
        if score is None:
            unresolved.append(feature_key)
            continue
        evaluable_weight[rule.category] = evaluable_weight.get(rule.category, 0.0) + weight
        weighted_score[rule.category] = weighted_score.get(rule.category, 0.0) + weight * score
        evaluated.append(feature_key)

    category_scores: Dict[str, Optional[float]] = {}
    category_coverage: Dict[str, float] = {}
    for category, total_weight in active_weight.items():
        available_weight = evaluable_weight.get(category, 0.0)
        category_scores[category] = (
            weighted_score[category] / available_weight if available_weight > 0 else None
        )
        category_coverage[category] = available_weight / total_weight if total_weight > 0 else 0.0

    active_categories = [c for c in active_weight if category_weights.get(c, 0.0) > 0]
    available_categories = [c for c in active_categories if category_scores.get(c) is not None]

    # Score is computed from evaluable categories and is ALWAYS returned with coverage.
    # Product policy decides whether the result can be ranked normally.
    denominator = sum(category_weights[c] for c in available_categories)
    score = None
    if denominator > 0:
        score = sum(category_weights[c] * float(category_scores[c]) for c in available_categories) / denominator
        score *= 100.0

    coverage_denominator = sum(category_weights[c] for c in active_categories)
    coverage = 0.0
    if coverage_denominator > 0:
        coverage = sum(
            category_weights[c] * category_coverage.get(c, 0.0) for c in active_categories
        ) / coverage_denominator

    total_active = sum(active_weight.values())
    total_evaluable = sum(evaluable_weight.values())
    return DirectionalResult(
        score=round(score, 2) if score is not None else None,
        coverage=round(coverage, 4),
        category_scores={k: round(v * 100, 2) if v is not None else None for k, v in category_scores.items()},
        category_coverage={k: round(v, 4) for k, v in category_coverage.items()},
        unresolved_features=tuple(sorted(unresolved)),
        evaluated_features=tuple(sorted(evaluated)),
        active_preference_weight=round(total_active, 4),
        evaluable_preference_weight=round(total_evaluable, 4),
    )


def _check_eligibility(
    a: UserProfile,
    b: UserProfile,
    distance_km: Optional[float],
) -> Tuple[str, list[str]]:
    reasons: list[str] = []
    if not a.active or not b.active:
        return "not_eligible", ["inactive_account"]
    if b.user_id in a.blocked_user_ids or a.user_id in b.blocked_user_ids:
        return "not_eligible", ["blocked_pair"]

    if not (a.min_preferred_age <= b.age <= a.max_preferred_age):
        return "not_eligible", ["outside_a_age_range"]
    if not (b.min_preferred_age <= a.age <= b.max_preferred_age):
        return "not_eligible", ["outside_b_age_range"]

    a_interested = "*" in a.interested_in_genders or b.gender in a.interested_in_genders
    b_interested = "*" in b.interested_in_genders or a.gender in b.interested_in_genders
    if not a_interested or not b_interested:
        return "not_eligible", ["dating_preferences_not_mutual"]

    if distance_km is not None:
        if distance_km < 0:
            raise ValueError("distance_km cannot be negative")
        if a.max_distance_km is not None and distance_km > a.max_distance_km:
            return "not_eligible", ["outside_a_distance_range"]
        if b.max_distance_km is not None and distance_km > b.max_distance_km:
            return "not_eligible", ["outside_b_distance_range"]
    elif a.max_distance_km is not None or b.max_distance_km is not None:
        reasons.append("distance_not_yet_verified")
        return "needs_information", reasons

    return "eligible", reasons


def _check_hard_preferences(
    requester: UserProfile,
    candidate: UserProfile,
    feature_rules: Mapping[str, FeatureRule],
    direction: str,
) -> Tuple[bool, list[str], list[str]]:
    """Return (has_conflict, needs_information, reasons).

    For a non-negotiable categorical preference, an explicit score of 0 is a conflict.
    A partial/uncertain score is not silently accepted or rejected; it is flagged for
    clarification. Numeric/ordinal hard requirements should use a dedicated explicit
    hard-constraint rule rather than relying on a generic distance score.
    """
    needs_information: list[str] = []
    reasons: list[str] = []
    for feature_key, pref in requester.preferences.items():
        if not pref.non_negotiable:
            continue
        if pref.status in {AnswerStatus.SKIPPED, AnswerStatus.PREFER_NOT_TO_ANSWER}:
            needs_information.append(f"{direction}:{feature_key}")
            continue
        if pref.status == AnswerStatus.NO_PREFERENCE:
            continue
        if feature_key not in feature_rules:
            raise KeyError(f"No FeatureRule configured for hard preference: {feature_key}")
        rule = feature_rules[feature_key]
        candidate_value = candidate.attributes.get(rule.candidate_attribute_key)
        if candidate_value is None:
            needs_information.append(f"{direction}:{feature_key}")
            continue
        if rule.method != "matrix":
            needs_information.append(f"{direction}:{feature_key}:requires_explicit_rule")
            continue
        score = evaluate_feature(pref, candidate, rule)
        if score is None:
            needs_information.append(f"{direction}:{feature_key}")
        elif score == 0.0:
            reasons.append(f"{direction}:{feature_key}:non_negotiable_conflict")
        elif score < 1.0:
            needs_information.append(f"{direction}:{feature_key}:partial_or_uncertain")
    return bool(reasons), needs_information, reasons


def _directional_to_dict(result: DirectionalResult) -> Dict[str, Any]:
    return {
        "score": result.score,
        "coverage": result.coverage,
        "category_scores": dict(result.category_scores),
        "category_coverage": dict(result.category_coverage),
        "unresolved_features": list(result.unresolved_features),
        "evaluated_features": list(result.evaluated_features),
    }


def score_pair(
    a: UserProfile,
    b: UserProfile,
    *,
    distance_km: Optional[float] = None,
    feature_rules: Mapping[str, FeatureRule] = FEATURE_RULES,
    category_weights: Mapping[str, float] = CATEGORY_WEIGHTS,
    standard_coverage_threshold: float = 0.70,
    provisional_coverage_threshold: float = 0.40,
) -> Dict[str, Any]:
    """Score a pair in both directions and return an explainable result object."""
    if a.user_id == b.user_id:
        raise ValueError("A user cannot be matched with themselves")
    if not 0 <= provisional_coverage_threshold <= standard_coverage_threshold <= 1:
        raise ValueError("Coverage thresholds must satisfy 0 <= provisional <= standard <= 1")

    eligibility, eligibility_reasons = _check_eligibility(a, b, distance_km)
    if eligibility == "not_eligible":
        return {
            "user_a_id": a.user_id,
            "user_b_id": b.user_id,
            "eligibility": {"status": eligibility, "reason_codes": eligibility_reasons},
            "mutual_profile_fit": None,
            "evidence_status": "not_applicable",
        }
    if eligibility == "needs_information":
        return {
            "user_a_id": a.user_id,
            "user_b_id": b.user_id,
            "eligibility": {"status": eligibility, "reason_codes": eligibility_reasons},
            "mutual_profile_fit": None,
            "evidence_status": "insufficient_information",
        }

    a_conflict, a_needs_info, a_reasons = _check_hard_preferences(a, b, feature_rules, "a_to_b")
    b_conflict, b_needs_info, b_reasons = _check_hard_preferences(b, a, feature_rules, "b_to_a")
    if a_conflict or b_conflict:
        return {
            "user_a_id": a.user_id,
            "user_b_id": b.user_id,
            "eligibility": {"status": "not_eligible", "reason_codes": a_reasons + b_reasons},
            "mutual_profile_fit": None,
            "evidence_status": "not_applicable",
        }
    hard_needs_info = a_needs_info + b_needs_info
    if hard_needs_info:
        return {
            "user_a_id": a.user_id,
            "user_b_id": b.user_id,
            "eligibility": {"status": "needs_information", "reason_codes": hard_needs_info},
            "mutual_profile_fit": None,
            "evidence_status": "insufficient_information",
        }

    ab = _directional_score(a, b, feature_rules, category_weights)
    ba = _directional_score(b, a, feature_rules, category_weights)
    if ab.score is None or ba.score is None:
        evidence_status = "insufficient_information"
        mutual_score = None
    else:
        mutual_score = round(sqrt(ab.score * ba.score), 2)
        min_coverage = min(ab.coverage, ba.coverage)
        if min_coverage >= standard_coverage_threshold:
            evidence_status = "sufficient"
        elif min_coverage >= provisional_coverage_threshold:
            evidence_status = "provisional"
        else:
            evidence_status = "insufficient_information"

    return {
        "user_a_id": a.user_id,
        "user_b_id": b.user_id,
        "model_version": "1.0.0",
        "eligibility": {"status": "eligible", "reason_codes": []},
        "directional_scores": {
            "a_to_b": _directional_to_dict(ab),
            "b_to_a": _directional_to_dict(ba),
        },
        "mutual_profile_fit": mutual_score,
        "evidence_status": evidence_status,
        "unresolved_features": {
            "a_to_b": list(ab.unresolved_features),
            "b_to_a": list(ba.unresolved_features),
        },
        "recommendation_eligible": evidence_status == "sufficient",
    }


def example_profiles() -> Tuple[UserProfile, UserProfile]:
    """Return a small, deterministic pair for a smoke test."""
    a = UserProfile(
        user_id="501", age=29, gender="woman", interested_in_genders={"man"},
        min_preferred_age=27, max_preferred_age=35,
        attributes={
            "relationship_goal": "serious_long_term",
            "marriage_preference": "yes",
            "children_preference": "yes",
            "family_involvement": "advice",
            "communication_frequency": "high",
            "social_style": "mixed",
            "interests": ["travel", "reading", "hiking"],
            "offered_support_modes": ["listening", "reassurance"],
            "expressed_affection_modes": ["quality_time", "words"],
        },
        preferences={
            "relationship_goal": PreferenceAnswer("relationship_goal", AnswerStatus.ANSWERED, "serious_long_term", 5, True),
            "marriage_preference": PreferenceAnswer("marriage_preference", AnswerStatus.ANSWERED, "yes", 5, True),
            "children_preference": PreferenceAnswer("children_preference", AnswerStatus.ANSWERED, "yes", 5, True),
            "family_involvement": PreferenceAnswer("family_involvement", AnswerStatus.ANSWERED, "advice", 3),
            "communication_frequency": PreferenceAnswer("communication_frequency", AnswerStatus.ANSWERED, "high", 4),
            "social_style": PreferenceAnswer("social_style", AnswerStatus.ANSWERED, "mixed", 3),
            "shared_hobbies": PreferenceAnswer("shared_hobbies", AnswerStatus.ANSWERED, ["travel", "reading", "hiking"], 2),
            "preferred_support_modes": PreferenceAnswer("preferred_support_modes", AnswerStatus.ANSWERED, ["listening", "reassurance"], 4),
            "preferred_affection_modes": PreferenceAnswer("preferred_affection_modes", AnswerStatus.ANSWERED, ["quality_time", "words"], 3),
        },
    )
    b = UserProfile(
        user_id="620", age=31, gender="man", interested_in_genders={"woman"},
        min_preferred_age=26, max_preferred_age=34,
        attributes={
            "relationship_goal": "serious_long_term",
            "marriage_preference": "yes",
            "children_preference": "yes",
            "family_involvement": "shared",
            "communication_frequency": "moderate",
            "social_style": "social",
            "interests": ["travel", "cooking", "hiking"],
            "offered_support_modes": ["listening", "practical_help"],
            "expressed_affection_modes": ["quality_time", "words"],
        },
        preferences={
            "relationship_goal": PreferenceAnswer("relationship_goal", AnswerStatus.ANSWERED, "serious_long_term", 5, True),
            "marriage_preference": PreferenceAnswer("marriage_preference", AnswerStatus.ANSWERED, "yes", 5, True),
            "children_preference": PreferenceAnswer("children_preference", AnswerStatus.ANSWERED, "yes", 5, True),
            "family_involvement": PreferenceAnswer("family_involvement", AnswerStatus.ANSWERED, "shared", 3),
            "communication_frequency": PreferenceAnswer("communication_frequency", AnswerStatus.ANSWERED, "moderate", 4),
            "social_style": PreferenceAnswer("social_style", AnswerStatus.ANSWERED, "social", 3),
            "shared_hobbies": PreferenceAnswer("shared_hobbies", AnswerStatus.ANSWERED, ["travel", "cooking", "hiking"], 2),
            "preferred_support_modes": PreferenceAnswer("preferred_support_modes", AnswerStatus.ANSWERED, ["listening", "practical_help"], 4),
            "preferred_affection_modes": PreferenceAnswer("preferred_affection_modes", AnswerStatus.ANSWERED, ["quality_time", "words"], 3),
        },
    )
    return a, b


if __name__ == "__main__":
    import json
    user_a, user_b = example_profiles()
    result = score_pair(user_a, user_b, distance_km=12)
    print(json.dumps(result, indent=2))
