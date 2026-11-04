"""Matchmaking Engine V2 — configurable reciprocal profile-fit scorer.

This module is deliberately independent of a database and web framework.
It implements the V2 design amendments discussed in the project:

- normalized, bidirectional scoring with explicit evidence coverage;
- power-law importance weighting;
- explicit deal-breaker predicates (unknown/unsure values do not automatically exclude);
- feature-specific matrix, ordinal, numeric, pair-matrix, and saturating-overlap rules;
- populated values/partnership features;
- strict or flexible distance handling with optional Gaussian decay;
- an injectable, bounded Calibration Deck adjustment;
- per-user candidate ranking.

All matrices, weights, distance parameters, and calibration rules are product
hypotheses/configuration. They are not validated predictors of relationship success.
Scores are profile-fit ranking signals, not probabilities of attraction or success.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from math import exp, isfinite, sqrt
from typing import Any, Callable, Dict, Iterable, List, Mapping, Optional, Sequence, Set, Tuple


MODEL_VERSION = "2.0.0"


class AnswerStatus(str, Enum):
    ANSWERED = "answered"
    UNSURE = "unsure"
    SKIPPED = "skipped"
    NO_PREFERENCE = "no_preference"
    PREFER_NOT_TO_ANSWER = "prefer_not_to_answer"


@dataclass(frozen=True)
class DealbreakerCondition:
    """An explicit candidate-side exclusion condition.

    `disallowed_values` contains only values the user explicitly rejects.
    Numeric thresholds are inclusive acceptable bounds: a candidate below
    `min_threshold` or above `max_threshold` violates the condition.
    Missing values are never treated as violations.
    """

    feature_key: str
    disallowed_values: Set[Any] = field(default_factory=set)
    min_threshold: Optional[float] = None
    max_threshold: Optional[float] = None

    def __post_init__(self) -> None:
        if not self.feature_key:
            raise ValueError("dealbreaker feature_key must be non-empty")
        if self.min_threshold is not None and self.max_threshold is not None:
            if self.min_threshold > self.max_threshold:
                raise ValueError("min_threshold cannot exceed max_threshold")


@dataclass(frozen=True)
class PreferenceAnswer:
    """A user's desired value for a feature of a potential partner.

    `importance` is 0..5. Importance 0 and NO_PREFERENCE contribute no weight.
    `non_negotiable=True` enables only explicitly configured hard conflicts;
    it does not mean every non-identical answer is automatically disallowed.
    """

    feature_key: str
    status: AnswerStatus
    value: Any = None
    importance: int = 3
    non_negotiable: bool = False

    def __post_init__(self) -> None:
        if not self.feature_key:
            raise ValueError("feature_key must be non-empty")
        if not 0 <= self.importance <= 5:
            raise ValueError("importance must be between 0 and 5")
        if self.status == AnswerStatus.NO_PREFERENCE and self.importance != 0:
            object.__setattr__(self, "importance", 0)


@dataclass
class UserProfile:
    """Profile consumed by the engine.

    `attributes` are candidate-side self-reported/profile attributes.
    `preferences` are the user's desired partner features.
    `dealbreakers` contains explicit exclusions selected by the user.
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
    distance_mode: str = "flexible"  # flexible | strict
    blocked_user_ids: Set[str] = field(default_factory=set)
    dealbreakers: Dict[str, DealbreakerCondition] = field(default_factory=dict)
    active: bool = True

    def __post_init__(self) -> None:
        if not self.user_id:
            raise ValueError("user_id must be non-empty")
        if self.age < 18:
            raise ValueError("This matchmaking engine requires adult profiles (18+)")
        if self.min_preferred_age < 18 or self.max_preferred_age < self.min_preferred_age:
            raise ValueError("Invalid preferred age range")
        if self.distance_mode not in {"flexible", "strict"}:
            raise ValueError("distance_mode must be 'flexible' or 'strict'")
        if self.max_distance_km is not None and self.max_distance_km < 0:
            raise ValueError("max_distance_km cannot be negative")
        for key, condition in self.dealbreakers.items():
            if key != condition.feature_key:
                raise ValueError("dealbreaker mapping key must match condition.feature_key")


@dataclass(frozen=True)
class FeatureRule:
    """Feature comparison configuration.

    Methods:
      matrix: preference value -> candidate value lookup
      ordinal: normalized distance between ordered partner-preference values
      numeric: normalized distance over [scale_min, scale_max]
      overlap: exponential saturating overlap for multi-select sets
      exact: exact equality
      pair_matrix: compare requester's own attribute with candidate's own attribute
                   (used for an experimental social-style complementarity matrix)

    `hard_conflict_values` maps a requested value to explicitly incompatible
    candidate values. It is used only when the preference is marked non-negotiable.
    """

    feature_key: str
    category: str
    method: str
    candidate_attribute_key: str
    matrix: Mapping[str, Mapping[str, float]] = field(default_factory=dict)
    ordered_values: Sequence[str] = field(default_factory=tuple)
    scale_min: Optional[float] = None
    scale_max: Optional[float] = None
    overlap_lambda: float = 0.75
    requester_attribute_key: Optional[str] = None
    hard_conflict_values: Mapping[str, Set[Any]] = field(default_factory=dict)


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
    active_category_count: int
    evaluable_category_count: int


# Initial product hypotheses; do not describe these as scientifically optimal weights.
CATEGORY_WEIGHTS: Dict[str, float] = {
    "relationship_intentions": 20.0,
    "future_plans_family": 25.0,
    "values_partnership": 20.0,
    "communication_conflict": 20.0,
    "lifestyle": 10.0,
    "shared_interests": 5.0,
}

IMPORTANCE_POWER = 1.8


def importance_weight(importance: int, *, power: float = IMPORTANCE_POWER) -> float:
    """Map importance 1..5 to (importance/5)**power; 0 maps to zero."""
    if not 0 <= importance <= 5:
        raise ValueError("importance must be between 0 and 5")
    if power <= 0 or not isfinite(power):
        raise ValueError("importance power must be finite and greater than zero")
    if importance == 0:
        return 0.0
    return (importance / 5.0) ** power


def _matrix(rows: Mapping[str, Mapping[str, float]]) -> Dict[str, Dict[str, float]]:
    return {str(r): {str(c): float(v) for c, v in cols.items()} for r, cols in rows.items()}


# These are transparent starting hypotheses. Each needs product testing and calibration.
FEATURE_RULES: Dict[str, FeatureRule] = {
    "relationship_goal": FeatureRule(
        "relationship_goal", "relationship_intentions", "matrix", "relationship_goal",
        matrix=_matrix({
            "marriage_oriented": {"marriage_oriented": 1.0, "serious_long_term": .85, "open_to_long_term": .65, "unsure": .40},
            "serious_long_term": {"marriage_oriented": .85, "serious_long_term": 1.0, "open_to_long_term": .85, "unsure": .50},
            "open_to_long_term": {"marriage_oriented": .65, "serious_long_term": .85, "open_to_long_term": .90, "unsure": .50},
            "unsure": {"marriage_oriented": .40, "serious_long_term": .50, "open_to_long_term": .50, "unsure": .60},
        }),
    ),
    "commitment_timeline": FeatureRule(
        "commitment_timeline", "relationship_intentions", "matrix", "commitment_timeline",
        matrix=_matrix({
            "soon": {"soon": 1.0, "within_1_year": .85, "in_1_to_3_years": .55, "no_fixed_timeline": .65},
            "within_1_year": {"soon": .85, "within_1_year": 1.0, "in_1_to_3_years": .75, "no_fixed_timeline": .80},
            "in_1_to_3_years": {"soon": .55, "within_1_year": .75, "in_1_to_3_years": 1.0, "no_fixed_timeline": .85},
            "no_fixed_timeline": {"soon": .65, "within_1_year": .80, "in_1_to_3_years": .85, "no_fixed_timeline": 1.0},
        }),
    ),
    "marriage_preference": FeatureRule(
        "marriage_preference", "future_plans_family", "matrix", "marriage_preference",
        matrix=_matrix({
            "yes": {"yes": 1.0, "no": 0.0, "unsure": .50},
            "no": {"yes": 0.0, "no": 1.0, "unsure": .50},
            "unsure": {"yes": .50, "no": .50, "unsure": .60},
        }),
        hard_conflict_values={"yes": {"no"}, "no": {"yes"}},
    ),
    "children_preference": FeatureRule(
        "children_preference", "future_plans_family", "matrix", "children_preference",
        matrix=_matrix({
            "yes": {"yes": 1.0, "no": 0.0, "unsure": .50},
            "no": {"yes": 0.0, "no": 1.0, "unsure": .50},
            "unsure": {"yes": .50, "no": .50, "unsure": .60},
        }),
        hard_conflict_values={"yes": {"no"}, "no": {"yes"}},
    ),
    "family_involvement": FeatureRule(
        "family_involvement", "future_plans_family", "ordinal", "family_involvement",
        ordered_values=("limited", "advice", "shared", "strong"),
    ),
    "financial_style": FeatureRule(
        "financial_style", "values_partnership", "matrix", "financial_style",
        matrix=_matrix({
            "frugal_saver": {"frugal_saver": 1.0, "balanced_planner": .85, "experience_investor": .45, "spontaneous_spender": .25},
            "balanced_planner": {"frugal_saver": .85, "balanced_planner": 1.0, "experience_investor": .80, "spontaneous_spender": .60},
            "experience_investor": {"frugal_saver": .45, "balanced_planner": .80, "experience_investor": 1.0, "spontaneous_spender": .75},
            "spontaneous_spender": {"frugal_saver": .25, "balanced_planner": .60, "experience_investor": .75, "spontaneous_spender": 1.0},
        }),
    ),
    "independence_balance": FeatureRule(
        "independence_balance", "values_partnership", "ordinal", "independence_balance",
        ordered_values=("high_autonomy", "interdependent", "deeply_blended"),
    ),
    "household_division": FeatureRule(
        "household_division", "values_partnership", "matrix", "household_division",
        matrix=_matrix({
            "strictly_egalitarian": {"strictly_egalitarian": 1.0, "flexible_by_schedule": .90, "specialized_roles": .50},
            "flexible_by_schedule": {"strictly_egalitarian": .90, "flexible_by_schedule": 1.0, "specialized_roles": .75},
            "specialized_roles": {"strictly_egalitarian": .50, "flexible_by_schedule": .75, "specialized_roles": 1.0},
        }),
    ),
    "career_relationship_priority": FeatureRule(
        "career_relationship_priority", "values_partnership", "matrix", "career_relationship_priority",
        matrix=_matrix({
            "career_primary": {"career_primary": 1.0, "balanced_harmony": .80, "relationship_family_primary": .50},
            "balanced_harmony": {"career_primary": .80, "balanced_harmony": 1.0, "relationship_family_primary": .80},
            "relationship_family_primary": {"career_primary": .50, "balanced_harmony": .80, "relationship_family_primary": 1.0},
        }),
    ),
    "communication_frequency": FeatureRule(
        "communication_frequency", "communication_conflict", "ordinal", "communication_frequency",
        ordered_values=("low", "moderate", "high", "very_high"),
    ),
    "conflict_resolution_style": FeatureRule(
        "conflict_resolution_style", "communication_conflict", "matrix", "conflict_resolution_style",
        matrix=_matrix({
            "talk_immediately": {"talk_immediately": 1.0, "reflect_then_talk": .80, "take_space_return": .75, "avoid_discussion": .20},
            "reflect_then_talk": {"talk_immediately": .80, "reflect_then_talk": 1.0, "take_space_return": .90, "avoid_discussion": .35},
            "take_space_return": {"talk_immediately": .75, "reflect_then_talk": .90, "take_space_return": 1.0, "avoid_discussion": .40},
            "avoid_discussion": {"talk_immediately": .20, "reflect_then_talk": .35, "take_space_return": .40, "avoid_discussion": .60},
        }),
    ),
    "social_style_pair_fit": FeatureRule(
        "social_style_pair_fit", "lifestyle", "pair_matrix", "social_style",
        requester_attribute_key="social_style",
        matrix=_matrix({
            "quiet": {"quiet": .70, "mixed": .95, "social": .80, "very_social": .55},
            "mixed": {"quiet": .95, "mixed": 1.0, "social": .95, "very_social": .80},
            "social": {"quiet": .80, "mixed": .95, "social": .90, "very_social": .85},
            "very_social": {"quiet": .55, "mixed": .80, "social": .85, "very_social": .90},
        }),
    ),
    "shared_time_preference": FeatureRule(
        "shared_time_preference", "lifestyle", "ordinal", "shared_time_preference",
        ordered_values=("low", "moderate", "high", "very_high"),
    ),
    "routine_preference": FeatureRule(
        "routine_preference", "lifestyle", "ordinal", "routine_preference",
        ordered_values=("very_flexible", "somewhat_flexible", "structured", "highly_structured"),
    ),
    "shared_hobbies": FeatureRule(
        "shared_hobbies", "shared_interests", "overlap", "interests", overlap_lambda=.75,
    ),
    "preferred_support_modes": FeatureRule(
        "preferred_support_modes", "communication_conflict", "overlap", "offered_support_modes", overlap_lambda=.75,
    ),
    "preferred_affection_modes": FeatureRule(
        "preferred_affection_modes", "communication_conflict", "overlap", "expressed_affection_modes", overlap_lambda=.75,
    ),
}


def _as_key(value: Any) -> str:
    return str(value).strip().lower()


def _validate_score(value: float, feature_key: str) -> float:
    score = float(value)
    if not isfinite(score) or not 0.0 <= score <= 1.0:
        raise ValueError(f"Score for {feature_key} must be finite and in [0, 1]")
    return score


def _is_missing_value(value: Any) -> bool:
    """True only when no usable answer was supplied.

    `unsure` is deliberately NOT missing: it is an explicit answer and may be
    scored by a matrix (for example, yes/ no/ unsure on children preference).
    """
    return value is None or (isinstance(value, str) and value.strip().lower() in {
        "", "unknown", "prefer_not_to_answer", "not_provided"
    })


def _is_uncertain_value(value: Any) -> bool:
    return isinstance(value, str) and value.strip().lower() == "unsure"


def saturating_overlap(set_a: Iterable[Any], set_b: Iterable[Any], lam: float = .75) -> float:
    """Diminishing-returns shared-interest score: 1 - exp(-lambda * overlap)."""
    if lam <= 0 or not isfinite(lam):
        raise ValueError("lambda must be finite and greater than zero")
    a, b = set(set_a), set(set_b)
    return _validate_score(1.0 - exp(-lam * len(a & b)), "overlap")


def _importance_weight(preference: PreferenceAnswer, *, power: float = IMPORTANCE_POWER) -> float:
    if preference.status in {
        AnswerStatus.SKIPPED, AnswerStatus.NO_PREFERENCE, AnswerStatus.PREFER_NOT_TO_ANSWER
    }:
        return 0.0
    return importance_weight(preference.importance, power=power)


def evaluate_feature(
    preference: PreferenceAnswer,
    requester: UserProfile,
    candidate: UserProfile,
    rule: FeatureRule,
) -> Optional[float]:
    """Evaluate one preference; return None if required information is unknown."""
    if preference.status in {AnswerStatus.SKIPPED, AnswerStatus.PREFER_NOT_TO_ANSWER, AnswerStatus.NO_PREFERENCE}:
        return None

    candidate_value = candidate.attributes.get(rule.candidate_attribute_key)
    if _is_missing_value(candidate_value):
        return None

    if rule.method == "pair_matrix":
        if not rule.requester_attribute_key:
            raise ValueError(f"pair_matrix rule {rule.feature_key} needs requester_attribute_key")
        requester_value = requester.attributes.get(rule.requester_attribute_key)
        if _is_missing_value(requester_value):
            return None
        row = rule.matrix.get(_as_key(requester_value))
        if row is None:
            return None
        value = row.get(_as_key(candidate_value))
        return None if value is None else _validate_score(value, rule.feature_key)

    pref_value = "unsure" if preference.status == AnswerStatus.UNSURE and preference.value is None else preference.value
    if pref_value is None:
        return None

    if rule.method == "matrix":
        row = rule.matrix.get(_as_key(pref_value))
        if row is None:
            return None
        value = row.get(_as_key(candidate_value))
        return None if value is None else _validate_score(value, rule.feature_key)

    if rule.method == "ordinal":
        values = [_as_key(v) for v in rule.ordered_values]
        if len(values) < 2:
            raise ValueError(f"Ordinal rule {rule.feature_key} needs at least two ordered values")
        try:
            i, j = values.index(_as_key(pref_value)), values.index(_as_key(candidate_value))
        except ValueError:
            return None
        return _validate_score(1.0 - abs(i - j) / (len(values) - 1), rule.feature_key)

    if rule.method == "numeric":
        if rule.scale_min is None or rule.scale_max is None or rule.scale_max <= rule.scale_min:
            raise ValueError(f"Numeric rule {rule.feature_key} needs valid scale_min/scale_max")
        try:
            a_num, b_num = float(pref_value), float(candidate_value)
        except (TypeError, ValueError):
            return None
        if not isfinite(a_num) or not isfinite(b_num):
            return None
        return _validate_score(max(0.0, 1.0 - abs(a_num - b_num) / (rule.scale_max - rule.scale_min)), rule.feature_key)

    if rule.method == "overlap":
        if not isinstance(pref_value, (list, tuple, set, frozenset)):
            return None
        if not isinstance(candidate_value, (list, tuple, set, frozenset)):
            return None
        return saturating_overlap(pref_value, candidate_value, rule.overlap_lambda)

    if rule.method == "exact":
        return 1.0 if pref_value == candidate_value else 0.0

    raise ValueError(f"Unsupported scoring method {rule.method!r} for {rule.feature_key}")


def _derive_dealbreakers(
    profile: UserProfile,
    feature_rules: Mapping[str, FeatureRule],
) -> List[DealbreakerCondition]:
    """Combine explicit user dealbreakers with safe, rule-defined defaults.

    For non-negotiable answered preferences, only candidate values explicitly
    listed in FeatureRule.hard_conflict_values cause exclusion. Uncertainty is
    advisory unless the user explicitly includes that value in disallowed_values.
    """
    conditions = list(profile.dealbreakers.values())
    for key, pref in profile.preferences.items():
        if not pref.non_negotiable or pref.status != AnswerStatus.ANSWERED:
            continue
        rule = feature_rules.get(key)
        if rule is None:
            continue
        disallowed = rule.hard_conflict_values.get(_as_key(pref.value), set())
        if disallowed:
            conditions.append(DealbreakerCondition(feature_key=key, disallowed_values=set(disallowed)))
    return conditions


def _check_dealbreakers(
    requester: UserProfile,
    candidate: UserProfile,
    feature_rules: Mapping[str, FeatureRule],
    direction: str,
) -> Tuple[List[str], List[str]]:
    violations: List[str] = []
    warnings: List[str] = []
    for condition in _derive_dealbreakers(requester, feature_rules):
        rule = feature_rules.get(condition.feature_key)
        attr_key = rule.candidate_attribute_key if rule else condition.feature_key
        value = candidate.attributes.get(attr_key)
        if _is_missing_value(value) or _is_uncertain_value(value):
            warning_type = "candidate_unsure" if _is_uncertain_value(value) else "dealbreaker_value_unknown"
            warnings.append(f"{direction}:{condition.feature_key}:{warning_type}")
            continue
        value_key = _as_key(value) if isinstance(value, str) else value
        disallowed = {_as_key(v) if isinstance(v, str) else v for v in condition.disallowed_values}
        if value_key in disallowed:
            violations.append(f"{direction}:{condition.feature_key}:explicit_dealbreaker_conflict")
            continue
        try:
            numeric_value = float(value)
        except (TypeError, ValueError):
            numeric_value = None
        if numeric_value is not None and isfinite(numeric_value):
            if condition.min_threshold is not None and numeric_value < condition.min_threshold:
                violations.append(f"{direction}:{condition.feature_key}:below_minimum")
            if condition.max_threshold is not None and numeric_value > condition.max_threshold:
                violations.append(f"{direction}:{condition.feature_key}:above_maximum")
    return violations, warnings


def distance_multiplier(
    distance_km: float,
    preferred_max_km: float,
    *,
    sigma_fraction: float = .25,
    hard_cap_multiplier: float = 1.40,
) -> float:
    """Half-Gaussian distance decay beyond a preferred radius.

    Returns 1 inside the preferred radius, a smooth decay until the hard cap,
    and 0 beyond the hard cap. Use `distance_mode='strict'` for a hard radius.
    """
    if distance_km < 0 or preferred_max_km < 0:
        raise ValueError("Distances cannot be negative")
    if sigma_fraction <= 0 or hard_cap_multiplier < 1:
        raise ValueError("Invalid distance decay configuration")
    if distance_km <= preferred_max_km:
        return 1.0
    if preferred_max_km == 0:
        return 0.0
    hard_cap = preferred_max_km * hard_cap_multiplier
    if distance_km > hard_cap:
        return 0.0
    sigma = preferred_max_km * sigma_fraction
    if sigma == 0:
        return 0.0
    excess = distance_km - preferred_max_km
    return _validate_score(exp(-((excess ** 2) / (2.0 * sigma ** 2))), "distance_multiplier")


def _distance_assessment(
    a: UserProfile,
    b: UserProfile,
    distance_km: Optional[float],
    *,
    sigma_fraction: float,
    hard_cap_multiplier: float,
) -> Tuple[str, List[str], float, Dict[str, Optional[float]]]:
    if distance_km is None:
        if a.max_distance_km is not None or b.max_distance_km is not None:
            return "needs_information", ["distance_not_verified"], 1.0, {"a": None, "b": None}
        return "eligible", [], 1.0, {"a": None, "b": None}
    if not isfinite(distance_km) or distance_km < 0:
        raise ValueError("distance_km must be a finite non-negative number")

    factors: Dict[str, Optional[float]] = {"a": 1.0, "b": 1.0}
    for label, profile in (("a", a), ("b", b)):
        if profile.max_distance_km is None:
            factors[label] = 1.0
            continue
        preferred = profile.max_distance_km
        if profile.distance_mode == "strict":
            if distance_km > preferred:
                return "not_eligible", [f"outside_{label}_strict_distance_range"], 0.0, factors
            factors[label] = 1.0
            continue
        factor = distance_multiplier(
            distance_km, preferred,
            sigma_fraction=sigma_fraction,
            hard_cap_multiplier=hard_cap_multiplier,
        )
        if factor <= 0.0 and distance_km > preferred:
            return "not_eligible", [f"outside_{label}_flexible_distance_hard_cap"], 0.0, factors
        factors[label] = factor
    pair_factor = sqrt(float(factors["a"]) * float(factors["b"]))
    return "eligible", [], pair_factor, factors


def _directional_score(
    requester: UserProfile,
    candidate: UserProfile,
    feature_rules: Mapping[str, FeatureRule],
    category_weights: Mapping[str, float],
    *,
    importance_power: float,
) -> DirectionalResult:
    active_weight: Dict[str, float] = {}
    evaluable_weight: Dict[str, float] = {}
    weighted_score: Dict[str, float] = {}
    unresolved: List[str] = []
    evaluated: List[str] = []

    for feature_key, preference in requester.preferences.items():
        weight = _importance_weight(preference, power=importance_power)
        if weight <= 0:
            continue
        rule = feature_rules.get(feature_key)
        if rule is None:
            # Fail loudly: a feature must not disappear from scoring/coverage silently.
            raise KeyError(f"No FeatureRule configured for active preference: {feature_key}")
        if rule.category not in category_weights or category_weights[rule.category] <= 0:
            raise KeyError(f"No positive category weight configured for {rule.category!r} ({feature_key})")
        active_weight[rule.category] = active_weight.get(rule.category, 0.0) + weight
        score = evaluate_feature(preference, requester, candidate, rule)
        if score is None:
            unresolved.append(feature_key)
            continue
        evaluable_weight[rule.category] = evaluable_weight.get(rule.category, 0.0) + weight
        weighted_score[rule.category] = weighted_score.get(rule.category, 0.0) + weight * score
        evaluated.append(feature_key)

    category_scores: Dict[str, Optional[float]] = {}
    category_coverage: Dict[str, float] = {}
    for category, active in active_weight.items():
        available = evaluable_weight.get(category, 0.0)
        category_scores[category] = weighted_score[category] / available if available > 0 else None
        category_coverage[category] = available / active if active > 0 else 0.0

    active_categories = [c for c, w in active_weight.items() if w > 0]
    available_categories = [c for c in active_categories if category_scores.get(c) is not None]
    score_denominator = sum(category_weights[c] for c in available_categories)
    score: Optional[float] = None
    if score_denominator > 0:
        score = 100.0 * sum(
            category_weights[c] * float(category_scores[c]) for c in available_categories
        ) / score_denominator

    coverage_denominator = sum(category_weights[c] for c in active_categories)
    coverage = 0.0
    if coverage_denominator > 0:
        coverage = sum(
            category_weights[c] * category_coverage.get(c, 0.0) for c in active_categories
        ) / coverage_denominator

    return DirectionalResult(
        score=round(score, 2) if score is not None else None,
        coverage=round(coverage, 4),
        category_scores={k: round(v * 100.0, 2) if v is not None else None for k, v in category_scores.items()},
        category_coverage={k: round(v, 4) for k, v in category_coverage.items()},
        unresolved_features=tuple(sorted(set(unresolved))),
        evaluated_features=tuple(sorted(set(evaluated))),
        active_preference_weight=round(sum(active_weight.values()), 4),
        evaluable_preference_weight=round(sum(evaluable_weight.values()), 4),
        active_category_count=len(active_categories),
        evaluable_category_count=len(available_categories),
    )


def _directional_to_dict(result: DirectionalResult) -> Dict[str, Any]:
    return {
        "score": result.score,
        "coverage": result.coverage,
        "category_scores": dict(result.category_scores),
        "category_coverage": dict(result.category_coverage),
        "unresolved_features": list(result.unresolved_features),
        "evaluated_features": list(result.evaluated_features),
        "active_preference_weight": result.active_preference_weight,
        "evaluable_preference_weight": result.evaluable_preference_weight,
        "active_category_count": result.active_category_count,
        "evaluable_category_count": result.evaluable_category_count,
    }


def score_pair(
    a: UserProfile,
    b: UserProfile,
    *,
    distance_km: Optional[float] = None,
    feature_rules: Mapping[str, FeatureRule] = FEATURE_RULES,
    category_weights: Mapping[str, float] = CATEGORY_WEIGHTS,
    standard_coverage_threshold: float = .70,
    provisional_coverage_threshold: float = .40,
    minimum_sufficient_categories: int = 3,
    minimum_provisional_categories: int = 2,
    importance_power: float = IMPORTANCE_POWER,
    distance_sigma_fraction: float = .25,
    distance_hard_cap_multiplier: float = 1.40,
    calibration_factor_provider: Optional[Callable[[UserProfile, UserProfile], float]] = None,
    calibration_limit: float = .15,
) -> Dict[str, Any]:
    """Score a pair in both directions and return an explainable result.

    The calibration provider returns one pair-level delta, e.g. 0.05 for +5%.
    It is clamped to +/- calibration_limit and cannot alter eligibility.
    """
    if a.user_id == b.user_id:
        raise ValueError("A user cannot be matched with themselves")
    if not 0 <= provisional_coverage_threshold <= standard_coverage_threshold <= 1:
        raise ValueError("Coverage thresholds must satisfy 0 <= provisional <= standard <= 1")
    if minimum_provisional_categories < 1 or minimum_sufficient_categories < minimum_provisional_categories:
        raise ValueError("Category breadth thresholds must satisfy 1 <= provisional <= sufficient")
    if not 0 <= calibration_limit <= .15:
        raise ValueError("calibration_limit must be between 0 and 0.15")
    if importance_power <= 0 or not isfinite(importance_power):
        raise ValueError("importance_power must be finite and greater than zero")
    if distance_sigma_fraction <= 0 or distance_hard_cap_multiplier < 1:
        raise ValueError("Invalid distance decay configuration")

    def early_result(status: str, reasons: List[str], evidence: str) -> Dict[str, Any]:
        return {
            "user_a_id": a.user_id,
            "user_b_id": b.user_id,
            "model_version": MODEL_VERSION,
            "eligibility": {"status": status, "reason_codes": reasons},
            "directional_scores": {"a_to_b": None, "b_to_a": None},
            "mutual_profile_fit": None,
            "proximity_multiplier": 0.0 if status == "not_eligible" else None,
            "calibration_delta": 0.0,
            "final_match_score": None,
            "evidence_status": evidence,
            "compatibility_warnings": [],
        }

    # Structural eligibility checks first.
    if not a.active or not b.active:
        return early_result("not_eligible", ["inactive_account"], "not_applicable")
    if b.user_id in a.blocked_user_ids or a.user_id in b.blocked_user_ids:
        return early_result("not_eligible", ["blocked_pair"], "not_applicable")
    if not (a.min_preferred_age <= b.age <= a.max_preferred_age):
        return early_result("not_eligible", ["outside_a_age_range"], "not_applicable")
    if not (b.min_preferred_age <= a.age <= b.max_preferred_age):
        return early_result("not_eligible", ["outside_b_age_range"], "not_applicable")
    a_interested = "*" in a.interested_in_genders or b.gender in a.interested_in_genders
    b_interested = "*" in b.interested_in_genders or a.gender in b.interested_in_genders
    if not (a_interested and b_interested):
        return early_result("not_eligible", ["dating_preferences_not_mutual"], "not_applicable")

    distance_status, distance_reasons, proximity, per_user_distance = _distance_assessment(
        a, b, distance_km,
        sigma_fraction=distance_sigma_fraction,
        hard_cap_multiplier=distance_hard_cap_multiplier,
    )
    if distance_status != "eligible":
        result = early_result(distance_status, distance_reasons,
                              "not_applicable" if distance_status == "not_eligible" else "insufficient_information")
        result["distance"] = {"distance_km": distance_km, "per_user_multiplier": per_user_distance}
        return result

    # Explicit deal-breakers are evaluated independently in both directions.
    a_violations, a_warnings = _check_dealbreakers(a, b, feature_rules, "a_to_b")
    b_violations, b_warnings = _check_dealbreakers(b, a, feature_rules, "b_to_a")
    violations = a_violations + b_violations
    warnings = a_warnings + b_warnings
    if violations:
        result = early_result("not_eligible", violations, "not_applicable")
        result["compatibility_warnings"] = warnings
        result["distance"] = {"distance_km": distance_km, "per_user_multiplier": per_user_distance}
        return result

    ab = _directional_score(a, b, feature_rules, category_weights, importance_power=importance_power)
    ba = _directional_score(b, a, feature_rules, category_weights, importance_power=importance_power)
    if ab.score is None or ba.score is None:
        mutual = None
        evidence_status = "insufficient_information"
    else:
        mutual = round(sqrt(ab.score * ba.score), 2)
        min_coverage = min(ab.coverage, ba.coverage)
        min_evaluable_categories = min(ab.evaluable_category_count, ba.evaluable_category_count)
        if (min_coverage >= standard_coverage_threshold
                and min_evaluable_categories >= minimum_sufficient_categories):
            evidence_status = "sufficient"
        elif (min_coverage >= provisional_coverage_threshold
                and min_evaluable_categories >= minimum_provisional_categories):
            evidence_status = "provisional"
        else:
            evidence_status = "insufficient_information"

    calibration_delta = 0.0
    final_score: Optional[float] = None
    if mutual is not None:
        if calibration_factor_provider is not None:
            raw_delta = float(calibration_factor_provider(a, b))
            if not isfinite(raw_delta):
                raise ValueError("Calibration provider must return a finite number")
            calibration_delta = max(-calibration_limit, min(calibration_limit, raw_delta))
        # Distance and behavior modify recommendation ordering, never eligibility.
        adjusted = mutual * proximity * (1.0 + calibration_delta)
        final_score = round(max(0.0, min(100.0, adjusted)), 2)

    all_warnings = warnings + [f"a_to_b:{k}:unresolved" for k in ab.unresolved_features]
    all_warnings += [f"b_to_a:{k}:unresolved" for k in ba.unresolved_features]
    return {
        "user_a_id": a.user_id,
        "user_b_id": b.user_id,
        "model_version": MODEL_VERSION,
        "eligibility": {"status": "eligible", "reason_codes": []},
        "directional_scores": {"a_to_b": _directional_to_dict(ab), "b_to_a": _directional_to_dict(ba)},
        "mutual_profile_fit": mutual,
        "distance": {"distance_km": distance_km, "per_user_multiplier": per_user_distance},
        "proximity_multiplier": round(proximity, 6),
        "calibration_delta": round(calibration_delta, 6),
        "final_match_score": final_score,
        "evidence_status": evidence_status,
        "compatibility_warnings": sorted(set(all_warnings)),
    }


def mutual_score(a: UserProfile, b: UserProfile, **kwargs: Any) -> Optional[float]:
    """Convenience helper returning the unadjusted reciprocal profile-fit score."""
    return score_pair(a, b, **kwargs)["mutual_profile_fit"]


def rank_candidates(
    user: UserProfile,
    candidates: Iterable[UserProfile],
    *,
    distances_km: Optional[Mapping[str, float]] = None,
    distance_provider: Optional[Callable[[UserProfile, UserProfile], Optional[float]]] = None,
    top_n: Optional[int] = None,
    include_provisional: bool = False,
    **score_kwargs: Any,
) -> List[Dict[str, Any]]:
    """Rank candidates for one user using reciprocal pair scores.

    Distance lookup keys are candidate user IDs. This ranks candidates for one
    requester; it is not a global one-to-one allocation/fairness optimizer.
    """
    if distances_km is not None and distance_provider is not None:
        raise ValueError("Provide distances_km or distance_provider, not both")
    results: List[Dict[str, Any]] = []
    for candidate in candidates:
        if candidate.user_id == user.user_id:
            continue
        distance = distance_provider(user, candidate) if distance_provider else (
            distances_km.get(candidate.user_id) if distances_km is not None else None
        )
        result = score_pair(user, candidate, distance_km=distance, **score_kwargs)
        if result["eligibility"]["status"] != "eligible":
            continue
        allowed_evidence = {"sufficient", "provisional"} if include_provisional else {"sufficient"}
        if result["evidence_status"] not in allowed_evidence:
            continue
        if result["final_match_score"] is None:
            continue
        results.append(result)
    results.sort(key=lambda item: item["final_match_score"], reverse=True)
    if top_n is not None:
        if top_n < 0:
            raise ValueError("top_n cannot be negative")
        results = results[:top_n]
    return results


def example_profiles() -> Tuple[UserProfile, UserProfile]:
    """Return two synthetic profiles for a smoke test."""
    alice = UserProfile(
        user_id="alice", age=30, gender="female", interested_in_genders={"male"},
        min_preferred_age=28, max_preferred_age=40,
        attributes={
            "relationship_goal": "serious_long_term", "commitment_timeline": "within_1_year",
            "marriage_preference": "yes", "children_preference": "yes",
            "family_involvement": "shared", "financial_style": "balanced_planner",
            "independence_balance": "interdependent", "household_division": "flexible_by_schedule",
            "career_relationship_priority": "balanced_harmony",
            "communication_frequency": "moderate", "conflict_resolution_style": "reflect_then_talk",
            "social_style": "mixed", "shared_time_preference": "high", "routine_preference": "structured",
            "interests": ["hiking", "cooking", "music"],
            "offered_support_modes": ["listen", "talk"],
            "expressed_affection_modes": ["quality_time", "words"],
        },
        preferences={
            "relationship_goal": PreferenceAnswer("relationship_goal", AnswerStatus.ANSWERED, "serious_long_term", 5),
            "marriage_preference": PreferenceAnswer("marriage_preference", AnswerStatus.ANSWERED, "yes", 5, True),
            "children_preference": PreferenceAnswer("children_preference", AnswerStatus.ANSWERED, "yes", 5, True),
            "family_involvement": PreferenceAnswer("family_involvement", AnswerStatus.ANSWERED, "shared", 4),
            "financial_style": PreferenceAnswer("financial_style", AnswerStatus.ANSWERED, "balanced_planner", 4),
            "independence_balance": PreferenceAnswer("independence_balance", AnswerStatus.ANSWERED, "interdependent", 3),
            "household_division": PreferenceAnswer("household_division", AnswerStatus.ANSWERED, "flexible_by_schedule", 3),
            "career_relationship_priority": PreferenceAnswer("career_relationship_priority", AnswerStatus.ANSWERED, "balanced_harmony", 4),
            "communication_frequency": PreferenceAnswer("communication_frequency", AnswerStatus.ANSWERED, "moderate", 4),
            "conflict_resolution_style": PreferenceAnswer("conflict_resolution_style", AnswerStatus.ANSWERED, "reflect_then_talk", 4),
            "social_style_pair_fit": PreferenceAnswer("social_style_pair_fit", AnswerStatus.ANSWERED, None, 2),
            "shared_hobbies": PreferenceAnswer("shared_hobbies", AnswerStatus.ANSWERED, ["hiking", "cooking"], 2),
            "preferred_support_modes": PreferenceAnswer("preferred_support_modes", AnswerStatus.ANSWERED, ["listen", "talk"], 4),
            "preferred_affection_modes": PreferenceAnswer("preferred_affection_modes", AnswerStatus.ANSWERED, ["quality_time", "words"], 3),
        },
        max_distance_km=50, distance_mode="flexible",
    )
    bob = UserProfile(
        user_id="bob", age=32, gender="male", interested_in_genders={"female"},
        min_preferred_age=25, max_preferred_age=35,
        attributes={
            "relationship_goal": "serious_long_term", "commitment_timeline": "within_1_year",
            "marriage_preference": "yes", "children_preference": "yes",
            "family_involvement": "shared", "financial_style": "experience_investor",
            "independence_balance": "interdependent", "household_division": "flexible_by_schedule",
            "career_relationship_priority": "balanced_harmony",
            "communication_frequency": "high", "conflict_resolution_style": "take_space_return",
            "social_style": "social", "shared_time_preference": "high", "routine_preference": "somewhat_flexible",
            "interests": ["hiking", "photography", "music"],
            "offered_support_modes": ["listen", "practical_help"],
            "expressed_affection_modes": ["quality_time", "physical_affection"],
        },
        preferences={
            "relationship_goal": PreferenceAnswer("relationship_goal", AnswerStatus.ANSWERED, "serious_long_term", 5),
            "marriage_preference": PreferenceAnswer("marriage_preference", AnswerStatus.ANSWERED, "yes", 5, True),
            "children_preference": PreferenceAnswer("children_preference", AnswerStatus.ANSWERED, "yes", 5, True),
            "financial_style": PreferenceAnswer("financial_style", AnswerStatus.ANSWERED, "balanced_planner", 4),
            "communication_frequency": PreferenceAnswer("communication_frequency", AnswerStatus.ANSWERED, "moderate", 3),
            "social_style_pair_fit": PreferenceAnswer("social_style_pair_fit", AnswerStatus.ANSWERED, None, 2),
            "shared_hobbies": PreferenceAnswer("shared_hobbies", AnswerStatus.ANSWERED, ["hiking", "music"], 2),
            "preferred_support_modes": PreferenceAnswer("preferred_support_modes", AnswerStatus.ANSWERED, ["listen", "practical_help"], 3),
            "preferred_affection_modes": PreferenceAnswer("preferred_affection_modes", AnswerStatus.ANSWERED, ["quality_time", "physical_affection"], 3),
        },
        max_distance_km=60, distance_mode="flexible",
    )
    return alice, bob


if __name__ == "__main__":
    profile_a, profile_b = example_profiles()
    result = score_pair(profile_a, profile_b, distance_km=25)
    print(f"Model: {result['model_version']}")
    print(f"Eligibility: {result['eligibility']['status']}")
    print(f"Mutual profile fit: {result['mutual_profile_fit']}")
    print(f"Final match score: {result['final_match_score']}")
    print(f"Evidence status: {result['evidence_status']}")
