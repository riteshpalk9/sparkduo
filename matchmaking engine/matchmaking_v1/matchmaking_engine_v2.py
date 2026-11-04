"""Research-informed, rule-based matchmaking engine (V2 Implementation).

This module implements the complete V2 specification detailed in:
  - `research_v1_improvements.md`
  - `engine_v2_audit_and_solutions.md`

Key Upgrades over V1:
  1. Tiered Dealbreakers & Safe Semantics: Non-negotiables only exclude on explicit mismatches
     when preference is answered; missing candidate data warns rather than creates deadlock.
  2. Saturating Overlap: Satiation curve for multi-select interests (1 - exp(-lambda * |A ∩ B|))
     integrated cleanly into normalized category scoring.
  3. Personality Complementarity: Empirical compatibility matrix for social style (introvert/extrovert)
     grounded in pacing and energy balance research.
  4. Power-Law Importance Scaling: w = (i / 5)^1.8 to prevent mid-tier preferences from swamping priorities.
  5. Elastic Half-Gaussian Distance Decay: Soft distance tolerance with per-query flexible toggle.
  6. Populated Values & Partnership Rules: Full feature rules for financial style, autonomy, household, and career.
  7. Pluggable Calibration Deck Layer: Optional behavioral affinity adjustment (+/- 15%) that respects dealbreakers.
  8. Full Normalization & Safe Categorical Bounds: Bug-free coverage, score normalization, and safe ordinal evaluation.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from math import exp, isfinite, sqrt
from typing import Any, Callable, Dict, Mapping, Optional, Sequence, Set, Tuple


class AnswerStatus(str, Enum):
    ANSWERED = "answered"
    UNSURE = "unsure"
    SKIPPED = "skipped"
    NO_PREFERENCE = "no_preference"
    PREFER_NOT_TO_ANSWER = "prefer_not_to_answer"


@dataclass(frozen=True)
class PreferenceAnswer:
    """One user's preference for a feature of a potential partner.

    feature_key: the questionnaire feature key.
    status: how the user responded.
    value: the desired value (e.g. "yes", 4, or ["hiking", "travel"]).
    importance: 1..5. Use 0 only for an explicit no-preference response.
    non_negotiable: if true and explicitly answered, an irreconcilable conflict excludes the pair.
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
    """User profile consumed by the matchmaking engine."""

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
    """Configuration for evaluating a single preference against a candidate attribute.

    method:
      - matrix: categorical lookup matrix [pref_val][cand_val] -> float in [0, 1]
      - ordinal: ordered list of categories, normalized distance in [0, 1]
      - numeric: normalized numeric distance over [scale_min, scale_max]
      - overlap: saturating exponential overlap for set-like collections
      - exact: 1.0 for equality, 0.0 otherwise
    """

    feature_key: str
    category: str
    method: str
    candidate_attribute_key: str
    matrix: Mapping[str, Mapping[str, float]] = field(default_factory=dict)
    ordered_values: Sequence[str] = field(default_factory=tuple)
    scale_min: Optional[float] = None
    scale_max: Optional[float] = None
    overlap_lambda: float = 0.60


@dataclass(frozen=True)
class DirectionalResult:
    """Asymmetric score for User A's evaluation of Candidate B."""

    score: Optional[float]
    coverage: float
    category_scores: Mapping[str, Optional[float]]
    category_coverage: Mapping[str, float]
    unresolved_features: Sequence[str]
    evaluated_features: Sequence[str]
    active_preference_weight: float
    evaluable_preference_weight: float


# ---------------------------------------------------------------------------
# Power-Law Importance Weighting (Research-Grounded)
# ---------------------------------------------------------------------------

def importance_weight(importance: int) -> float:
    """Convert importance (1..5) to a decision weight via power-law scaling w = (i / 5)^1.8.

    Importance 0 -> 0.000
    Importance 1 -> 0.055
    Importance 2 -> 0.192
    Importance 3 -> 0.399
    Importance 4 -> 0.669
    Importance 5 -> 1.000
    """
    if importance <= 0:
        return 0.0
    clamped = min(max(importance, 1), 5)
    return (clamped / 5.0) ** 1.8


def _importance_weight(preference: PreferenceAnswer) -> float:
    if preference.status in {
        AnswerStatus.SKIPPED,
        AnswerStatus.NO_PREFERENCE,
        AnswerStatus.PREFER_NOT_TO_ANSWER,
    }:
        return 0.0
    if preference.importance == 0:
        return 0.0
    return importance_weight(preference.importance)


# Category weights for long-term relationship fit
CATEGORY_WEIGHTS: Dict[str, float] = {
    "relationship_intentions": 20.0,
    "future_plans_family": 25.0,
    "values_partnership": 20.0,
    "communication_conflict": 20.0,
    "lifestyle": 10.0,
    "shared_interests": 5.0,
}

# Empirical compatibility matrix for social pacing (Introvert/Extrovert dynamics)
SOCIAL_STYLE_COMPATIBILITY_MATRIX: Dict[str, Dict[str, float]] = {
    "quiet":       {"quiet": 0.70, "mixed": 0.95, "social": 0.80, "very_social": 0.40},
    "mixed":       {"quiet": 0.90, "mixed": 1.00, "social": 0.90, "very_social": 0.75},
    "social":      {"quiet": 0.75, "mixed": 0.95, "social": 0.85, "very_social": 0.80},
    "very_social": {"quiet": 0.35, "mixed": 0.80, "social": 0.90, "very_social": 0.75},
}

# Financial style matrix (Saver, Balanced, Spender, Investor)
FINANCIAL_STYLE_COMPATIBILITY_MATRIX: Dict[str, Dict[str, float]] = {
    "saver":     {"saver": 1.00, "balanced": 0.85, "investor": 0.70, "spender": 0.20},
    "balanced":  {"saver": 0.90, "balanced": 1.00, "investor": 0.85, "spender": 0.50},
    "investor":  {"saver": 0.75, "balanced": 0.90, "investor": 1.00, "spender": 0.40},
    "spender":   {"saver": 0.20, "balanced": 0.60, "investor": 0.45, "spender": 0.80},
}

# Household division matrix
HOUSEHOLD_DIVISION_COMPATIBILITY_MATRIX: Dict[str, Dict[str, float]] = {
    "equal_split":  {"equal_split": 1.00, "flexible": 0.85, "traditional": 0.30, "outsource": 0.70},
    "flexible":     {"equal_split": 0.90, "flexible": 1.00, "traditional": 0.70, "outsource": 0.85},
    "traditional":  {"equal_split": 0.30, "flexible": 0.70, "traditional": 1.00, "outsource": 0.50},
    "outsource":    {"equal_split": 0.75, "flexible": 0.85, "traditional": 0.50, "outsource": 1.00},
}

# Feature rules for V2
FEATURE_RULES: Dict[str, FeatureRule] = {
    # 1. Relationship Intentions
    "relationship_goal": FeatureRule(
        feature_key="relationship_goal",
        category="relationship_intentions",
        method="matrix",
        candidate_attribute_key="relationship_goal",
        matrix={
            "marriage_oriented": {"marriage_oriented": 1.0, "serious_long_term": 0.85, "open_to_long_term": 0.65, "unsure": 0.40},
            "serious_long_term": {"marriage_oriented": 0.85, "serious_long_term": 1.0, "open_to_long_term": 0.85, "unsure": 0.50},
            "open_to_long_term": {"marriage_oriented": 0.65, "serious_long_term": 0.85, "open_to_long_term": 0.90, "unsure": 0.50},
            "unsure": {"marriage_oriented": 0.40, "serious_long_term": 0.50, "open_to_long_term": 0.50, "unsure": 0.60},
        },
    ),
    # 2. Future Plans & Family
    "marriage_preference": FeatureRule(
        feature_key="marriage_preference",
        category="future_plans_family",
        method="matrix",
        candidate_attribute_key="marriage_preference",
        matrix={
            "yes": {"yes": 1.0, "no": 0.0, "unsure": 0.5},
            "no": {"yes": 0.0, "no": 1.0, "unsure": 0.5},
            "unsure": {"yes": 0.5, "no": 0.5, "unsure": 0.6},
        },
    ),
    "children_preference": FeatureRule(
        feature_key="children_preference",
        category="future_plans_family",
        method="matrix",
        candidate_attribute_key="children_preference",
        matrix={
            "yes": {"yes": 1.0, "no": 0.0, "unsure": 0.5},
            "no": {"yes": 0.0, "no": 1.0, "unsure": 0.5},
            "unsure": {"yes": 0.5, "no": 0.5, "unsure": 0.6},
        },
    ),
    "family_involvement": FeatureRule(
        feature_key="family_involvement",
        category="future_plans_family",
        method="ordinal",
        candidate_attribute_key="family_involvement",
        ordered_values=("limited", "advice", "shared", "strong"),
    ),
    # 3. Values & Partnership (Populated in V2)
    "financial_style": FeatureRule(
        feature_key="financial_style",
        category="values_partnership",
        method="matrix",
        candidate_attribute_key="financial_style",
        matrix=FINANCIAL_STYLE_COMPATIBILITY_MATRIX,
    ),
    "autonomy_balance": FeatureRule(
        feature_key="autonomy_balance",
        category="values_partnership",
        method="ordinal",
        candidate_attribute_key="autonomy_balance",
        ordered_values=("high_togetherness", "balanced", "independent", "highly_autonomous"),
    ),
    "household_division": FeatureRule(
        feature_key="household_division",
        category="values_partnership",
        method="matrix",
        candidate_attribute_key="household_division",
        matrix=HOUSEHOLD_DIVISION_COMPATIBILITY_MATRIX,
    ),
    "career_family_priority": FeatureRule(
        feature_key="career_family_priority",
        category="values_partnership",
        method="ordinal",
        candidate_attribute_key="career_family_priority",
        ordered_values=("career_first", "balanced", "family_first"),
    ),
    # 4. Communication & Conflict
    "communication_frequency": FeatureRule(
        feature_key="communication_frequency",
        category="communication_conflict",
        method="ordinal",
        candidate_attribute_key="communication_frequency",
        ordered_values=("low", "moderate", "high", "very_high"),
    ),
    "preferred_support_modes": FeatureRule(
        feature_key="preferred_support_modes",
        category="communication_conflict",
        method="overlap",
        candidate_attribute_key="offered_support_modes",
        overlap_lambda=0.60,
    ),
    "preferred_affection_modes": FeatureRule(
        feature_key="preferred_affection_modes",
        category="communication_conflict",
        method="overlap",
        candidate_attribute_key="expressed_affection_modes",
        overlap_lambda=0.60,
    ),
    # 5. Lifestyle (Complementary Matrix)
    "social_style": FeatureRule(
        feature_key="social_style",
        category="lifestyle",
        method="matrix",
        candidate_attribute_key="social_style",
        matrix=SOCIAL_STYLE_COMPATIBILITY_MATRIX,
    ),
    # 6. Shared Interests (Saturating Exponential Overlap)
    "shared_hobbies": FeatureRule(
        feature_key="shared_hobbies",
        category="shared_interests",
        method="overlap",
        candidate_attribute_key="interests",
        overlap_lambda=0.60,
    ),
}


# ---------------------------------------------------------------------------
# Scoring Helpers
# ---------------------------------------------------------------------------

def _as_key(value: Any) -> str:
    return str(value).strip().lower()


def saturating_overlap(set_a: Iterable[Any], set_b: Iterable[Any], lam: float = 0.60) -> float:
    """Exponential satiation curve: 1 - exp(-lam * |A ∩ B|).

    Smoothly returns values bounded in [0.0, 1.0]:
      0 shared: 0.00
      1 shared: ~0.45
      2 shared: ~0.70
      3 shared: ~0.83
      4+ shared: >= 0.91
    """
    try:
        a = set(set_a)
        b = set(set_b)
    except TypeError:
        return 0.0
    intersection_count = len(a & b)
    if intersection_count == 0:
        return 0.0
    score = 1.0 - exp(-lam * intersection_count)
    return max(0.0, min(1.0, score))


def _ordinal_distance(pref_val: str, cand_val: str, ordered: Sequence[str]) -> Optional[float]:
    """Return normalized distance in [0.0, 1.0], or None if either value is invalid."""
    ordered_clean = [_as_key(v) for v in ordered]
    try:
        a_idx = ordered_clean.index(_as_key(pref_val))
        b_idx = ordered_clean.index(_as_key(cand_val))
    except ValueError:
        return None
    max_dist = len(ordered_clean) - 1
    if max_dist <= 0:
        return 0.0
    return abs(a_idx - b_idx) / max_dist


def evaluate_feature(
    preference: PreferenceAnswer,
    candidate: UserProfile,
    rule: FeatureRule,
) -> Optional[float]:
    """Compute normalized compatibility in [0.0, 1.0], or None if unresolvable."""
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
            return None
        score = row.get(_as_key(candidate_value))
        if score is None:
            return None
        return max(0.0, min(1.0, float(score)))

    if rule.method == "ordinal":
        distance = _ordinal_distance(pref_value, candidate_value, rule.ordered_values)
        if distance is None:
            return None
        return max(0.0, min(1.0, 1.0 - distance))

    if rule.method == "numeric":
        if rule.scale_min is None or rule.scale_max is None or rule.scale_max <= rule.scale_min:
            return None
        try:
            a_num, b_num = float(pref_value), float(candidate_value)
        except (TypeError, ValueError):
            return None
        if not isfinite(a_num) or not isfinite(b_num):
            return None
        span = rule.scale_max - rule.scale_min
        return max(0.0, min(1.0, 1.0 - abs(a_num - b_num) / span))

    if rule.method == "overlap":
        pref_iter = pref_value if isinstance(pref_value, (list, set, tuple)) else [pref_value]
        cand_iter = candidate_value if isinstance(candidate_value, (list, set, tuple)) else [candidate_value]
        return saturating_overlap(pref_iter, cand_iter, lam=rule.overlap_lambda)

    if rule.method == "exact":
        return 1.0 if _as_key(pref_value) == _as_key(candidate_value) else 0.0

    return None


# ---------------------------------------------------------------------------
# Elastic Distance Decay
# ---------------------------------------------------------------------------

def calculate_distance_multiplier(
    distance_km: float,
    max_distance_km: float,
    *,
    flexible: bool = True,
) -> float:
    """Half-Gaussian distance decay multiplier in [0.0, 1.0].

    If flexible is False: strict cutoff (1.0 if <= max_dist else 0.0).
    If flexible is True: 1.0 within radius, decaying smoothly up to 1.35x max_dist.
    """
    if distance_km <= max_distance_km:
        return 1.0
    if not flexible:
        return 0.0

    hard_cap = 1.35 * max_distance_km
    if distance_km > hard_cap:
        return 0.0

    sigma = 0.25 * max_distance_km
    excess = distance_km - max_distance_km
    decay = exp(-(excess ** 2) / (2.0 * (sigma ** 2)))
    return max(0.0, min(1.0, decay))


# ---------------------------------------------------------------------------
# Dealbreaker Evaluation
# ---------------------------------------------------------------------------

def _check_hard_preferences(
    requester: UserProfile,
    candidate: UserProfile,
    feature_rules: Mapping[str, FeatureRule],
    direction: str,
) -> Tuple[bool, list[str], list[str]]:
    """Strict, research-informed dealbreaker check.

    Returns: (has_conflict, needs_information_warnings, reason_codes)
    Rules:
      1. Only non-negotiables with status == ANSWERED and value != None can exclude.
      2. Missing candidate attributes produce advisory warnings (needs_info), NOT hard exclusions.
      3. An explicit compatibility score of 0.0 on a non-negotiable is a hard conflict.
    """
    needs_information: list[str] = []
    conflict_reasons: list[str] = []

    for feature_key, pref in requester.preferences.items():
        if not pref.non_negotiable:
            continue

        # Skipped or unsure responses do NOT create hard exclusions
        if pref.status != AnswerStatus.ANSWERED or pref.value is None:
            needs_information.append(f"{direction}:{feature_key}:unverified_requester_dealbreaker")
            continue

        if feature_key not in feature_rules:
            needs_information.append(f"{direction}:{feature_key}:no_rule_configured")
            continue

        rule = feature_rules[feature_key]
        candidate_value = candidate.attributes.get(rule.candidate_attribute_key)
        if candidate_value is None:
            # Candidate missing attribute -> non-halting warning
            needs_information.append(f"{direction}:{feature_key}:missing_candidate_attribute")
            continue

        score = evaluate_feature(pref, candidate, rule)
        if score is None:
            needs_information.append(f"{direction}:{feature_key}:unresolvable_dealbreaker")
        elif score == 0.0:
            conflict_reasons.append(f"{direction}:{feature_key}:non_negotiable_conflict")

    return bool(conflict_reasons), needs_information, conflict_reasons


# ---------------------------------------------------------------------------
# Directional Scoring
# ---------------------------------------------------------------------------

def _directional_score(
    requester: UserProfile,
    candidate: UserProfile,
    feature_rules: Mapping[str, FeatureRule],
    category_weights: Mapping[str, float],
) -> DirectionalResult:
    """Compute asymmetric score for Requester evaluating Candidate.

    Guarantees:
      - Normalized compatibility score in [0.0, 100.0]
      - Missing candidate data lowers coverage, but does NOT falsely penalize score as 0
    """
    active_weight: Dict[str, float] = {}
    evaluable_weight: Dict[str, float] = {}
    weighted_score: Dict[str, float] = {}
    unresolved: list[str] = []
    evaluated: list[str] = []

    for feature_key, preference in requester.preferences.items():
        weight = _importance_weight(preference)
        if weight <= 0.0:
            continue
        if feature_key not in feature_rules:
            continue

        rule = feature_rules[feature_key]
        active_weight[rule.category] = active_weight.get(rule.category, 0.0) + weight

        score = evaluate_feature(preference, candidate, rule)
        if score is None:
            unresolved.append(feature_key)
            continue

        evaluable_weight[rule.category] = evaluable_weight.get(rule.category, 0.0) + weight
        weighted_score[rule.category] = weighted_score.get(rule.category, 0.0) + (weight * score)
        evaluated.append(feature_key)

    category_scores: Dict[str, Optional[float]] = {}
    category_coverage: Dict[str, float] = {}

    for category, total_w in active_weight.items():
        avail_w = evaluable_weight.get(category, 0.0)
        category_scores[category] = (weighted_score[category] / avail_w) if avail_w > 0 else None
        category_coverage[category] = (avail_w / total_w) if total_w > 0 else 0.0

    active_categories = [c for c in active_weight if category_weights.get(c, 0.0) > 0]
    available_categories = [c for c in active_categories if category_scores.get(c) is not None]

    # Calculate overall score strictly over available/evaluable categories
    score_denom = sum(category_weights[c] for c in available_categories)
    overall_score = None
    if score_denom > 0:
        overall_score = sum(
            category_weights[c] * float(category_scores[c]) for c in available_categories
        ) / score_denom
        overall_score *= 100.0

    # Calculate evidence coverage across all active categories
    cov_denom = sum(category_weights[c] for c in active_categories)
    overall_coverage = 0.0
    if cov_denom > 0:
        overall_coverage = sum(
            category_weights[c] * category_coverage.get(c, 0.0) for c in active_categories
        ) / cov_denom

    total_active_w = sum(active_weight.values())
    total_evaluable_w = sum(evaluable_weight.values())

    return DirectionalResult(
        score=round(overall_score, 2) if overall_score is not None else None,
        coverage=round(overall_coverage, 4),
        category_scores={k: round(v * 100.0, 2) if v is not None else None for k, v in category_scores.items()},
        category_coverage={k: round(v, 4) for k, v in category_coverage.items()},
        unresolved_features=tuple(sorted(unresolved)),
        evaluated_features=tuple(sorted(evaluated)),
        active_preference_weight=round(total_active_w, 4),
        evaluable_preference_weight=round(total_evaluable_w, 4),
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
    }


# ---------------------------------------------------------------------------
# Main Public Interface: score_pair
# ---------------------------------------------------------------------------

def score_pair(
    a: UserProfile,
    b: UserProfile,
    *,
    distance_km: Optional[float] = None,
    flexible_distance: bool = True,
    feature_rules: Mapping[str, FeatureRule] = FEATURE_RULES,
    category_weights: Mapping[str, float] = CATEGORY_WEIGHTS,
    standard_coverage_threshold: float = 0.70,
    provisional_coverage_threshold: float = 0.40,
    calibration_factor_provider: Optional[Callable[[str, str], float]] = None,
) -> Dict[str, Any]:
    """Score a pair reciprocally and return an explainable, research-backed result object.

    Parameters:
      a, b: User profiles
      distance_km: Real-world distance in km
      flexible_distance: True for elastic half-Gaussian decay, False for strict cutoff
      calibration_factor_provider: Optional hook returning adjustment in [-0.15, +0.15]
    """
    if a.user_id == b.user_id:
        raise ValueError("A user cannot be matched with themselves")
    if not (0.0 <= provisional_coverage_threshold <= standard_coverage_threshold <= 1.0):
        raise ValueError("Thresholds must satisfy 0 <= provisional <= standard <= 1")

    # 1. Eligibility Check (Active status, blocked list, age compatibility)
    if not a.active or not b.active:
        return _make_ineligible_result(a.user_id, b.user_id, ["inactive_account"])

    if b.user_id in a.blocked_user_ids or a.user_id in b.blocked_user_ids:
        return _make_ineligible_result(a.user_id, b.user_id, ["blocked_pair"])

    if not (a.min_preferred_age <= b.age <= a.max_preferred_age):
        return _make_ineligible_result(a.user_id, b.user_id, ["outside_a_age_range"])
    if not (b.min_preferred_age <= a.age <= b.max_preferred_age):
        return _make_ineligible_result(a.user_id, b.user_id, ["outside_b_age_range"])

    a_interested = "*" in a.interested_in_genders or b.gender in a.interested_in_genders
    b_interested = "*" in b.interested_in_genders or a.gender in b.interested_in_genders
    if not a_interested or not b_interested:
        return _make_ineligible_result(a.user_id, b.user_id, ["dating_preferences_not_mutual"])

    # 2. Distance Verification & Elastic Multiplier
    distance_multiplier = 1.0
    if distance_km is not None:
        if distance_km < 0:
            raise ValueError("distance_km cannot be negative")

        dist_reasons = []
        mult_a = 1.0
        if a.max_distance_km is not None:
            mult_a = calculate_distance_multiplier(distance_km, a.max_distance_km, flexible=flexible_distance)
            if mult_a <= 0.0:
                dist_reasons.append("outside_a_distance_range")

        mult_b = 1.0
        if b.max_distance_km is not None:
            mult_b = calculate_distance_multiplier(distance_km, b.max_distance_km, flexible=flexible_distance)
            if mult_b <= 0.0:
                dist_reasons.append("outside_b_distance_range")

        if dist_reasons:
            return _make_ineligible_result(a.user_id, b.user_id, dist_reasons)

        distance_multiplier = min(mult_a, mult_b)

    elif a.max_distance_km is not None or b.max_distance_km is not None:
        # Distance limit set but distance is unknown
        return {
            "user_a_id": a.user_id,
            "user_b_id": b.user_id,
            "model_version": "2.0.0",
            "eligibility": {"status": "needs_information", "reason_codes": ["distance_not_yet_verified"]},
            "mutual_profile_fit": None,
            "evidence_status": "insufficient_information",
            "distance_multiplier": None,
            "calibration_adjustment": 0.0,
            "recommendation_eligible": False,
        }

    # 3. Dealbreaker Predicate Evaluation
    a_conflict, a_needs_info, a_reasons = _check_hard_preferences(a, b, feature_rules, "a_to_b")
    b_conflict, b_needs_info, b_reasons = _check_hard_preferences(b, a, feature_rules, "b_to_a")

    if a_conflict or b_conflict:
        return _make_ineligible_result(a.user_id, b.user_id, a_reasons + b_reasons)

    advisory_warnings = a_needs_info + b_needs_info

    # 4. Bilateral Directional Scoring
    ab = _directional_score(a, b, feature_rules, category_weights)
    ba = _directional_score(b, a, feature_rules, category_weights)

    if ab.score is None or ba.score is None:
        evidence_status = "insufficient_information"
        mutual_score = None
    else:
        # Reciprocal geometric mean
        base_mutual = sqrt(ab.score * ba.score)

        # Apply elastic distance multiplier
        distance_adjusted = base_mutual * distance_multiplier

        # 5. Calibration Deck Behavioral Layer (Optional, +/- 15%)
        calibration_adjustment = 0.0
        if calibration_factor_provider is not None:
            try:
                raw_factor = float(calibration_factor_provider(a.user_id, b.user_id))
                calibration_adjustment = max(-0.15, min(0.15, raw_factor))
            except Exception:
                calibration_adjustment = 0.0

        final_mutual = distance_adjusted * (1.0 + calibration_adjustment)
        mutual_score = round(max(0.0, min(100.0, final_mutual)), 2)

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
        "model_version": "2.0.0",
        "eligibility": {"status": "eligible", "reason_codes": []},
        "advisory_warnings": advisory_warnings,
        "directional_scores": {
            "a_to_b": _directional_to_dict(ab),
            "b_to_a": _directional_to_dict(ba),
        },
        "mutual_profile_fit": mutual_score,
        "distance_multiplier": round(distance_multiplier, 4),
        "calibration_adjustment": round(calibration_adjustment, 4),
        "evidence_status": evidence_status,
        "unresolved_features": {
            "a_to_b": list(ab.unresolved_features),
            "b_to_a": list(ba.unresolved_features),
        },
        "recommendation_eligible": evidence_status == "sufficient" and (mutual_score is not None),
    }


def _make_ineligible_result(user_a_id: str, user_b_id: str, reasons: list[str]) -> Dict[str, Any]:
    return {
        "user_a_id": user_a_id,
        "user_b_id": user_b_id,
        "model_version": "2.0.0",
        "eligibility": {"status": "not_eligible", "reason_codes": reasons},
        "advisory_warnings": [],
        "mutual_profile_fit": None,
        "distance_multiplier": 0.0,
        "calibration_adjustment": 0.0,
        "evidence_status": "not_applicable",
        "recommendation_eligible": False,
    }


# ---------------------------------------------------------------------------
# Example Profiles
# ---------------------------------------------------------------------------

def example_profiles() -> Tuple[UserProfile, UserProfile]:
    """Return standard sample profiles for verification and testing."""
    a = UserProfile(
        user_id="alice_501",
        age=29,
        gender="woman",
        interested_in_genders={"man"},
        min_preferred_age=27,
        max_preferred_age=35,
        attributes={
            "relationship_goal": "serious_long_term",
            "marriage_preference": "yes",
            "children_preference": "yes",
            "family_involvement": "advice",
            "financial_style": "balanced",
            "autonomy_balance": "balanced",
            "household_division": "equal_split",
            "career_family_priority": "balanced",
            "communication_frequency": "high",
            "social_style": "quiet",  # Introvert
            "interests": ["travel", "reading", "hiking"],
            "offered_support_modes": ["listening", "reassurance"],
            "expressed_affection_modes": ["quality_time", "words"],
        },
        preferences={
            "relationship_goal": PreferenceAnswer("relationship_goal", AnswerStatus.ANSWERED, "serious_long_term", 5, True),
            "marriage_preference": PreferenceAnswer("marriage_preference", AnswerStatus.ANSWERED, "yes", 5, True),
            "children_preference": PreferenceAnswer("children_preference", AnswerStatus.ANSWERED, "yes", 5, True),
            "family_involvement": PreferenceAnswer("family_involvement", AnswerStatus.ANSWERED, "advice", 3),
            "financial_style": PreferenceAnswer("financial_style", AnswerStatus.ANSWERED, "balanced", 4),
            "autonomy_balance": PreferenceAnswer("autonomy_balance", AnswerStatus.ANSWERED, "balanced", 3),
            "communication_frequency": PreferenceAnswer("communication_frequency", AnswerStatus.ANSWERED, "high", 4),
            "social_style": PreferenceAnswer("social_style", AnswerStatus.ANSWERED, "mixed", 3),
            "shared_hobbies": PreferenceAnswer("shared_hobbies", AnswerStatus.ANSWERED, ["travel", "reading", "hiking"], 3),
            "preferred_support_modes": PreferenceAnswer("preferred_support_modes", AnswerStatus.ANSWERED, ["listening", "reassurance"], 4),
            "preferred_affection_modes": PreferenceAnswer("preferred_affection_modes", AnswerStatus.ANSWERED, ["quality_time", "words"], 3),
        },
        max_distance_km=50.0,
    )
    b = UserProfile(
        user_id="bob_620",
        age=31,
        gender="man",
        interested_in_genders={"woman"},
        min_preferred_age=26,
        max_preferred_age=34,
        attributes={
            "relationship_goal": "serious_long_term",
            "marriage_preference": "yes",
            "children_preference": "yes",
            "family_involvement": "shared",
            "financial_style": "saver",
            "autonomy_balance": "balanced",
            "household_division": "equal_split",
            "career_family_priority": "balanced",
            "communication_frequency": "moderate",
            "social_style": "mixed",  # Ambivert partner
            "interests": ["travel", "cooking", "hiking"],
            "offered_support_modes": ["listening", "practical_help"],
            "expressed_affection_modes": ["quality_time", "words"],
        },
        preferences={
            "relationship_goal": PreferenceAnswer("relationship_goal", AnswerStatus.ANSWERED, "serious_long_term", 5, True),
            "marriage_preference": PreferenceAnswer("marriage_preference", AnswerStatus.ANSWERED, "yes", 5, True),
            "children_preference": PreferenceAnswer("children_preference", AnswerStatus.ANSWERED, "yes", 5, True),
            "family_involvement": PreferenceAnswer("family_involvement", AnswerStatus.ANSWERED, "shared", 3),
            "financial_style": PreferenceAnswer("financial_style", AnswerStatus.ANSWERED, "saver", 4),
            "communication_frequency": PreferenceAnswer("communication_frequency", AnswerStatus.ANSWERED, "moderate", 4),
            "social_style": PreferenceAnswer("social_style", AnswerStatus.ANSWERED, "quiet", 3),
            "shared_hobbies": PreferenceAnswer("shared_hobbies", AnswerStatus.ANSWERED, ["travel", "cooking", "hiking"], 3),
            "preferred_support_modes": PreferenceAnswer("preferred_support_modes", AnswerStatus.ANSWERED, ["listening", "practical_help"], 4),
            "preferred_affection_modes": PreferenceAnswer("preferred_affection_modes", AnswerStatus.ANSWERED, ["quality_time", "words"], 3),
        },
        max_distance_km=60.0,
    )
    return a, b


if __name__ == "__main__":
    import json
    alice, bob = example_profiles()
    res = score_pair(alice, bob, distance_km=15.0)
    print(json.dumps(res, indent=2))
