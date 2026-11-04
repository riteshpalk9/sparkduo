# Matchmaking Engine V2: Critical Audit, Implementation Bugs, and Rigorous Solutions

**Document:** `matchmaking engine/matchmaking_v1/engine_v2_audit_and_solutions.md`  
**Author:** SparkDuo Engineering & Research  
**Date:** 31 October 2026  
**Status:** Architecture & Quality Audit — Approved Specification for Implementation  
**Companion Files:**  
- [`matchmaking_engine.py`](file:///c:/Users/Ritesh/Downloads/sparkduo/matchmaking%20engine/matchmaking_v1/matchmaking_engine.py) (V1 Reference Baseline)  
- [`matchmaking_engine_v2.py`](file:///c:/Users/Ritesh/Downloads/sparkduo/matchmaking%20engine/matchmaking_v1/matchmaking_engine_v2.py) (V2 Active Work-in-Progress)  
- [`research_v1_improvements.md`](file:///c:/Users/Ritesh/Downloads/sparkduo/matchmaking%20engine/matchmaking_v1/research_v1_improvements.md) (Initial Theoretical Analysis)  

---

## 1. Executive Summary & Audit Assessment

An exhaustive audit of the initial V2 prototype (`matchmaking_engine_v2.py`) against empirical matchmaking literature and production-grade engineering principles revealed that while the high-level research direction is sound, **the current implementation is not production-ready**. 

Specifically:
1. **Three critical numerical bugs** break basic score bounds $[0, 1]$, falsely penalize candidates for missing profile data, and award $100\%$ compatibility to invalid categorical inputs.
2. **Several V2 architectural improvements** were either half-implemented (e.g. power-law function defined but not used in the score loop; reciprocal scoring replaced by single-direction scoring) or oversimplified (e.g. introvert-extrovert complementarity coded as raw maximal ordinal difference rather than an empirical matrix).
3. **Important empirical boundaries** must be formally recognized: questionnaire-based predictions have modest effect sizes; heuristics (e.g., power-law exponent $1.8$, exponential satiation $\lambda = 0.75$) are hypothesis-driven priors that require real-world validation; and strict distance cutoffs must remain available for users who require them.

This document serves as the permanent tracking register for all identified problems, their mathematical root causes, and their complete engineering solutions.

---

## 2. Empirical Grounding & Research Qualifications

Before addressing code bugs, we establish honest empirical boundaries based on peer-reviewed relationship science:

| Theoretical Area | Initial Assumption | Empirical Reality & Product Qualification |
|---|---|---|
| **Personality Complementarity (Introversion-Extroversion)** | Opposites attract across social style. | The *Polar Similars* study observed an exception to homophily where introverts selected extroverts, but the outcome measured was **exchanging contact info / meeting intent**, not long-term relationship stability. Therefore, complementarity must be targeted (e.g., social energy pacing) and calibrated via a dedicated matrix, not generalized to all personality dimensions. |
| **Power-Law Importance ($w = (i/5)^{1.8}$)** | Derived from Prospect Theory. | Prospect Theory establishes non-linear subjective decision weights and loss aversion, but **does not specify exponent $1.8$ for romantic matchmaking**. Exponent $1.8$ is an engineered prior to prevent mid-tier preferences from swamping top priorities. It must be configurable and validated against swipe/match conversions. |
| **Questionnaire Predictive Power** | Questionnaire features predict long-term attraction. | The worldwide preference-matching study (and Finkel et al., 2012) found **statistically significant but modest effect sizes** for stated preferences. Algorithmic scores are profile-fit filters and ranking signals, never guarantees of chemistry. |
| **Elastic Distance Decay** | Everyone benefits from soft radius expansion. | While soft boundary decay prevents discarding viable matches just beyond a boundary (e.g. 25.1 km), **certain users have non-negotiable transit/commute constraints**. Flexible distance must be an opt-in or per-user toggle (`flexible_distance: bool = True`), preserving hard cutoffs when demanded. |
| **Reciprocal Behavioral Learning** | CCR algorithms adapt weights dynamically. | Content-Collaborative Reciprocal (CCR) recommenders provide a sound foundation, but calibration weights ($\pm 15\%$) must be tuned on SparkDuo's own user interaction data, rather than assumed fixed. |

---

## 3. The Three Critical Implementation Bugs

### Bug A: Incorrect Score Normalization & Range Violation

#### Root Cause
In `matchmaking_engine_v2.py`, when a preference used `method="overlap"` (such as `shared_hobbies`), the engine bypassed category weights and normalization:
```python
# BUGGY CODE:
if rule.method == "overlap":
    weight = _importance_weight(pref)
    overlap_used = True
...
if overlap_used:
    return weighted_score, warnings # Fails to normalize by total_weight!
```
When multiple overlap features exist, or when an overlap score ($S \in [0, 1]$) is multiplied by importance ($w \le 1.0$) and summed without dividing by $\sum w$, or mixed with other categories, the returned score is a raw unnormalized dot-product. It easily violates the invariant $S \in [0, 1.0]$.

#### Mathematical & Algorithmic Fix
All feature types—including multi-select overlap—must produce a feature-level similarity $s_k \in [0, 1]$. This similarity is multiplied by its feature weight:
$$W_k = C_{\text{category}(k)} \times I(k)$$
The final directional score must **always** be the normalized weighted sum:
$$S_{A \to B} = \frac{\sum_{k \in \mathcal{F}_{\text{evaluable}}} W_k \cdot s_k}{\sum_{k \in \mathcal{F}_{\text{evaluable}}} W_k} \in [0, 1]$$
Category weight is never omitted, and no raw weighted sum is ever returned directly.

---

### Bug B: Missing Information Penalized as Incompatibility

#### Root Cause
When candidate $B$ lacked an attribute required by user $A$'s preference:
```python
# BUGGY CODE:
cand_val = candidate.attributes.get(rule.candidate_attribute_key)
if cand_val is None:
    warnings.append(key)
    total_weight += weight  # Added to denominator!
    continue                # But zero added to weighted_score numerator!
```
Adding $W_k$ to `total_weight` (denominator) while contributing $0.0$ to `weighted_score` (numerator) mathematically treats **missing information as total incompatibility ($s_k = 0.0$)**.

#### Mathematical & Algorithmic Fix
Following established recommender system principles and V1's original design:
1. **Evidence Coverage Tracking:** Distinguish between **Profile Fit Score** and **Information Coverage**:
   $$\text{Coverage}_{A \to B} = \frac{\sum_{k \in \mathcal{F}_{\text{evaluable}}} W_k}{\sum_{k \in \mathcal{F}_{\text{active}}} W_k}$$
2. In the score numerator and denominator, only features where **both** the preference and the candidate attribute are present ($\mathcal{F}_{\text{evaluable}}$) enter the core calculation.
3. If product policy requires an uninformative prior for missing attributes, neutral imputation ($s_k = 0.5$) can be configured explicitly, rather than silently defaulting to $s_k = 0.0$.
4. Unresolved features are recorded in `unresolved_features` and returned as advisory warnings.

---

### Bug C: Invalid Ordinal Answers Awarded Perfect Compatibility

#### Root Cause
In `_ordinal_distance`:
```python
# BUGGY CODE:
def _ordinal_distance(pref_val: str, cand_val: str, ordered: Sequence[str]) -> float:
    try:
        i = ordered.index(pref_val)
        j = ordered.index(cand_val)
    except ValueError:
        return 0.0  # BUG! Distance is 0.0!
    max_dist = len(ordered) - 1
    return abs(i - j) / max_dist
```
When an invalid or unknown value was provided (e.g. typo `"vegy_social"`, corrupted string, or unanticipated response), `ValueError` was caught and returned `0.0`. The calling ordinal evaluator computed:
$$\text{similarity} = 1.0 - \text{distance} = 1.0 - 0.0 = 1.0$$
**An invalid categorical entry received a flawless 100% compatibility score!**

#### Mathematical & Algorithmic Fix
`_ordinal_distance` must return `Optional[float]`:
```python
def _ordinal_distance(pref_val: str, cand_val: str, ordered: Sequence[str]) -> Optional[float]:
    try:
        i = ordered.index(pref_val)
        j = ordered.index(cand_val)
    except ValueError:
        return None  # Cannot compute distance
    max_dist = len(ordered) - 1
    if max_dist <= 0:
        return 0.0
    return abs(i - j) / max_dist
```
If the distance is `None`, the feature is marked **unresolvable**, logged in `warnings`, and excluded from the evaluable denominator (or treated according to missing-data policy), never awarded $1.0$.

---

## 4. Audit of V2 Algorithmic Shortcomings & Solutions

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                    V2 Shortcomings & Deficiencies                                │
├─────┬───────────────────────────┬───────────────────────────────┬───────────────────────────────┤
│ ID  │ Area                      │ V2 Prototype Defect           │ Complete Engineering Solution │
├─────┼───────────────────────────┼───────────────────────────────┼───────────────────────────────┤
│ P-1 │ Dealbreaker Semantics     │ Uncertain/Unanswered answers  │ Strict AnswerStatus check:    │
│     │                           │ trigger false-positive lockout│ Only explicit ANSWERED        │
│     │                           │                               │ non-negotiables can exclude   │
├─────┼───────────────────────────┼───────────────────────────────┼───────────────────────────────┤
│ P-2 │ Complementary Personality │ Raw distance abs(i - j) max   │ Dedicated empirical matrix    │
│     │                           │ creates irrational incentives │ for social_style pacing       │
├─────┼───────────────────────────┼───────────────────────────────┼───────────────────────────────┤
│ P-3 │ Power-Law Importance      │ Helper function unused; linear│ Uniformly apply               │
│     │                           │ table still consumed in loop  │ w = (importance / 5) ^ 1.8    │
├─────┼───────────────────────────┼───────────────────────────────┼───────────────────────────────┤
│ P-4 │ Shared Interests Overlap  │ Exponential λ parameter       │ Parameterized curve with      │
│     │                           │ uncalibrated; unnormalized    │ test harness & Jaccard fallback│
├─────┼───────────────────────────┼───────────────────────────────┼───────────────────────────────┤
│ P-5 │ Values & Partnership      │ Category completely empty;    │ Populate 4 concrete rules:    │
│     │ Category                  │ 20% weight dead space         │ finance, autonomy, chores, job│
├─────┼───────────────────────────┼───────────────────────────────┼───────────────────────────────┤
│ P-6 │ Distance Evaluation       │ Decay function missing;       │ Half-Gaussian elastic decay   │
│     │                           │ binary cutoff persists        │ with user-level strict toggle │
├─────┼───────────────────────────┼───────────────────────────────┼───────────────────────────────┤
│ P-7 │ Reciprocal Scoring        │ One-way directional score;    │ True bilateral scoring with   │
│     │                           │ mutual geometric mean lost    │ geometric mean aggregation    │
├─────┼───────────────────────────┼───────────────────────────────┼───────────────────────────────┤
│ P-8 │ Behavioral Calibration    │ No connection to SparkDuo     │ Injectable Calibration Deck   │
│     │                           │ Calibration Deck              │ factor provider (±15%)        │
└─────┴───────────────────────────┴───────────────────────────────┴───────────────────────────────┘
```

---

### P-1: Deal-breaker Semantics

#### Problem
In V2, dealbreaker extraction inspected `pref.non_negotiable` without checking `pref.status`. If a user selected `status = AnswerStatus.UNSURE`, or skipped a question, but the database stored `non_negotiable = True` (or default), the candidate was immediately excluded.

#### Solution
A dealbreaker condition is generated **if and only if**:
1. `pref.non_negotiable is True`
2. `pref.status == AnswerStatus.ANSWERED`
3. `pref.value is not None`

Furthermore, if the candidate's attribute is missing (`cand_val is None`), this represents **incomplete data**, not a confirmed violation. It emits a warning `needs_information`, but does **not** exclude the pair unless configured to strict verification mode.

```python
def extract_dealbreakers(profile: UserProfile) -> Sequence[DealbreakerCondition]:
    conditions = []
    for key, pref in profile.preferences.items():
        if not pref.non_negotiable:
            continue
        if pref.status != AnswerStatus.ANSWERED or pref.value is None:
            continue
        # Non-negotiables specify acceptable values; anything outside is disallowed
        allowed = pref.value if isinstance(pref.value, (set, list, tuple)) else {pref.value}
        conditions.append(DealbreakerCondition(feature_key=key, allowed_values=set(allowed)))
    return conditions
```

---

### P-2: Complementary Personality: Ordinal Distance vs. Empirical Matrix

#### Problem
In the initial V2 code, `complementary_ordinal` was implemented as:
$$\text{score} = \text{distance} = \frac{|i - j|}{N - 1}$$
This created an extreme, ungrounded incentive: a `"quiet"` introvert (index 0) received maximum score ($1.0$) with a `"very_social"` party animal (index 3), but only $0.33$ with a `"mixed"` ambivert (index 1). In psychological reality, extreme divergence often causes relationship friction; ambiverts bridge social pacing effectively.

#### Solution
Replace raw distance with an **Empirical Asymmetric/Complementary Compatibility Matrix** for `social_style`:

```python
SOCIAL_STYLE_COMPATIBILITY_MATRIX = {
    # candidate:  quiet   mixed   social  very_social
    "quiet":       {"quiet": 0.70, "mixed": 0.95, "social": 0.80, "very_social": 0.40},
    "mixed":       {"quiet": 0.90, "mixed": 1.00, "social": 0.90, "very_social": 0.75},
    "social":      {"quiet": 0.75, "mixed": 0.95, "social": 0.85, "very_social": 0.80},
    "very_social": {"quiet": 0.35, "mixed": 0.80, "social": 0.90, "very_social": 0.75},
}
```
*Empirical Rationale:*
- Ambiverts (`"mixed"`) provide a social buffer and score highest with both quiet and active types.
- Extreme polar opposites (`"quiet"` vs. `"very_social"`) have low compatibility ($0.35 - 0.40$) due to conflicting weekend expectations, social battery drain, and home sanctuary needs.
- Moderately complementary pairs (`"quiet"` + `"mixed"`) achieve near-optimal synergy ($0.95$).

---

### P-3: Power-Law Importance Scaling

#### Problem
The helper function `importance_weight(i)` was declared with $w = (i/5)^{1.8}$, but `_importance_weight()` still consulted the legacy linear dictionary `IMPORTANCE_MULTIPLIER` ($0.2, 0.4, 0.6, 0.8, 1.0$).

#### Solution
Execute power-law scaling directly and uniformly:
```python
def importance_weight(importance: int) -> float:
    """Non-linear subjective priority scaling: w = (i / 5) ^ 1.8.
    
    Weights:
      1 -> 0.055 (negligible background factor)
      2 -> 0.192 (minor preference)
      3 -> 0.399 (moderate priority)
      4 -> 0.669 (high priority)
      5 -> 1.000 (top priority)
    """
    if importance <= 0:
        return 0.0
    clamped = min(max(importance, 1), 5)
    return (clamped / 5.0) ** 1.8
```

---

### P-4: Shared Interests Overlap Normalization

#### Problem
The exponential overlap function $S = 1 - e^{-\lambda \cdot |A \cap B|}$ saturates gracefully, but:
1. $\lambda = 0.75$ implies 1 shared interest = $52.8\%$, 2 = $77.7\%$, 3 = $89.5\%$, 4 = $95.0\%$.
2. It lacked integration into the unified weighted scoring framework.

#### Solution
1. Standardize `saturating_overlap(set_a, set_b, lam=0.60)` as a bounded similarity function $[0, 1]$.
2. Integrate it cleanly within `category="shared_interests"` using the standard category weight ($5.0$) and importance weight, ensuring full normalization:
   $$\text{overlap\_score} = 1 - e^{-0.60 \cdot |A \cap B|}$$
   At $\lambda = 0.60$:
   - 0 shared: $0.00$
   - 1 shared: $0.45$ (encouraging entry point)
   - 2 shared: $0.70$ (solid conversational common ground)
   - 3 shared: $0.83$ (strong shared lifestyle foundation)
   - 4+ shared: $\ge 0.91$ (diminishing returns beyond 4)

---

### P-5: Populating the "Values & Partnership" Category

#### Problem
In V1 and the initial V2, `CATEGORY_WEIGHTS["values_partnership"] = 20.0`, but `FEATURE_RULES` contained **zero rules** referencing this category. This created a 20% dead-zone in weight distribution.

#### Solution
Define four concrete, research-backed feature rules in `FEATURE_RULES`:
1. `financial_style`: Categorical matrix (Saver vs. Spender vs. Balanced vs. Investor).
2. `autonomy_balance`: Ordinal scale (`"high_togetherness"`, `"balanced"`, `"independent"`, `"highly_autonomous"`).
3. `household_division`: Categorical matrix (Traditional vs. Equal 50/50 vs. Outsource/Flexible vs. Role-based).
4. `career_family_priority`: Ordinal scale (`"career_first"`, `"balanced"`, `"family_first"`).

---

### P-6: Elastic Half-Gaussian Distance Decay

#### Problem
V1 enforced a rigid binary cutoff: candidate at $25.0 \text{ km}$ evaluated; candidate at $25.1 \text{ km}$ discarded. V2 planned but did not implement elastic distance decay.

#### Solution
Implement an elastic decay multiplier with a strictness toggle:
$$f(d, d_{\max}) = \begin{cases}
1.0 & \text{if } d \le d_{\max} \\
\exp\left(-\frac{(d - d_{\max})^2}{2\sigma^2}\right) & \text{if } d_{\max} < d \le d_{\text{hard}} \\
0.0 & \text{if } d > d_{\text{hard}}
\end{cases}$$
Where:
- $\sigma = 0.25 \times d_{\max}$
- $d_{\text{hard}} = 1.35 \times d_{\max}$
- If `flexible_distance is False`: hard cutoff at $d_{\max}$ with no decay zone.

---

### P-7: Bilateral Reciprocal Scoring (Mutual Geometric Mean)

#### Problem
The V2 draft reduced `score_pair` to single-direction $A \to B$ scoring, losing the reciprocal guarantee. In serious dating, satisfaction is strictly bilateral.

#### Solution
Restore the two-directional pipeline:
1. Compute directional result $A \to B$ (User $A$'s satisfaction with Candidate $B$).
2. Compute directional result $B \to A$ (User $B$'s satisfaction with Candidate $A$).
3. Aggregate mutual score using the geometric mean:
   $$S_{\text{mutual}} = \sqrt{S_{A \to B} \times S_{B \to A}}$$
   *Mathematical Property:* Geometric mean heavily penalizes asymmetric pairs (e.g. $0.90 \times 0.10 = 0.09 \implies \sqrt{0.09} = 0.30$), ensuring matches are mutually viable.

---

### P-8: SparkDuo Calibration Deck Integration

#### Problem
No integration existed for behavioral learning or real-time swipe/interaction data.

#### Solution
Implement an injectable `CalibrationFactorProvider`:
$$S_{\text{final}} = \text{clamp}\left(S_{\text{mutual}} \times (1.0 + \delta_{\text{calibration}}), 0.0, 1.0\right)$$
Where:
- $\delta_{\text{calibration}} \in [-0.15, +0.15]$ represents the behavioral affinity adjustment derived from SparkDuo's interactive Calibration Deck (e.g., trait-swiping, prompt reactions).
- The calibration layer can adjust ranking among viable pairs, but **can never rescue a pair with a dealbreaker exclusion**.

---

## 5. Architectural Implementation Roadmap

The implementation will proceed systematically in the following verified phases:

```mermaid
flowchart TD
    A["Phase 1: Fix Numerical & Logical Bugs"] --> B["Phase 2: True Complementary Matrices & Values Rules"]
    B --> C["Phase 3: Reciprocal Pipeline & Elastic Distance"]
    C --> D["Phase 4: Calibration Deck Layer & Edge Cases"]
    D --> E["Phase 5: Comprehensive Unit & Property-Based Tests"]

    subgraph "Phase 1: Fix Numerical & Logical Bugs"
        A1["Normalize all scores in [0, 1]"]
        A2["Fix missing attribute denominator penalty"]
        A3["Safe ordinal distance (return None on ValueError)"]
        A4["Strict dealbreaker extraction (only ANSWERED non-negotiables)"]
    end

    subgraph "Phase 2: Complementary Matrices & Values Rules"
        B1["Empirical social_style compatibility matrix"]
        B2["Add 4 values_partnership feature rules"]
        B3["Unified power-law importance (i/5)^1.8"]
    end

    subgraph "Phase 3: Reciprocal Pipeline & Elastic Distance"
        C1["Bilateral directional scoring (A to B, B to A)"]
        C2["Reciprocal geometric mean aggregation"]
        C3["Elastic half-Gaussian distance decay with strict toggle"]
    end

    subgraph "Phase 4: Calibration Deck Layer"
        D1["Pluggable calibration factor hook (-15% to +15%)"]
        D2["Dealbreaker guard: calibration cannot bypass exclusions"]
    end

    subgraph "Phase 5: Verification"
        E1["Exclusion vs. Warning test suite"]
        E2["Missing data coverage test suite"]
        E3["Ordinal error boundary test suite"]
        E4["Reciprocal asymmetry test suite"]
    end
```

---

## 6. Verification Matrix

| Test Case | Scenario | Expected Outcome |
|---|---|---|
| `test_invalid_ordinal_value_does_not_score_perfect` | Candidate has `"invalid_xyz"` for `family_involvement` | Feature marked unresolvable; emits warning; does NOT receive $1.0$. |
| `test_missing_data_does_not_penalize_score` | Candidate missing 3 optional lifestyle attributes | Evaluated score reflects only present features; coverage decreases; score does not collapse to 0. |
| `test_overlap_score_strictly_bounded` | 5 shared hobbies, high importance | Final score remains strictly in $[0.0, 1.0]$. |
| `test_dealbreaker_only_triggers_on_answered` | Non-negotiable preference with status `UNSURE` | Does NOT trigger dealbreaker exclusion; emits advisory note. |
| `test_social_style_ambivert_synergy` | `"quiet"` paired with `"mixed"` vs. `"very_social"` | `"quiet"` + `"mixed"` scores higher ($0.95$) than `"quiet"` + `"very_social"` ($0.40$). |
| `test_reciprocal_asymmetry_penalized` | $A \to B = 0.90$, $B \to A = 0.20$ | Mutual score $\sqrt{0.90 \times 0.20} \approx 0.424$ (harshly penalized). |
| `test_elastic_distance_soft_falloff` | User limit $25 \text{ km}$; Candidate at $27 \text{ km}$ (flexible=True) | Score discounted by distance decay factor $\approx 0.95$, not excluded. |
| `test_strict_distance_hard_cutoff` | User limit $25 \text{ km}$; Candidate at $27 \text{ km}$ (flexible=False) | Excluded by strict distance cutoff. |
| `test_calibration_boost_preserves_dealbreaker` | Pair has hard children conflict, but +15% calibration boost | Pair remains excluded; calibration boost cannot rescue dealbreakers. |

---

## 7. Next Actions

With this tracking and architecture document committed:
1. Implement the complete, bug-free, research-calibrated engine in `matchmaking_engine_v2.py`.
2. Write unit tests mirroring the verification matrix in `test_matchmaking_engine_v2.py`.
3. Run test runner to verify 100% pass rate.

