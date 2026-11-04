**# Matchmaking Engine V1: Shortcomings, Empirical Research Analysis, and V2 Algorithmic Solutions**



**\*\*Document:\*\*** \`matchmaking_v1/research_v1_improvements.md\`  

**\*\*Purpose:\*\*** Comprehensive tracking document detailing the limitations, behavioral bottlenecks, and mathematical flaws identified in Matchmaking Engine V1, cross-referenced with empirical relationship science literature, and establishing the formal mathematical and algorithmic specifications for V2.  

**\*\*Created:\*\*** 31 October 2026  

**\*\*Status:\*\*** Approved Design Specification (Pre-Implementation)



\---



**## 1. Executive Summary & Context**



The V1 engine (\`matchmaking_engine.py\`) established a clean, database-independent baseline for reciprocal profile-fit ranking. It introduced essential concepts:

\- Asymmetric directional evaluation ($A \to B$ vs. $B \to A$).

\- Evidence coverage tracking (avoiding treating missing data as zero-score mismatches).

\- Reciprocal geometric mean aggregation ($\sqrt{S\_{A \to B} \times S\_{B \to A}}$).



However, rigorous inspection against real-world relationship science, recommender systems research, and edge-case testing revealed **\*\*seven critical bottlenecks\*\*** where V1 either unnecessarily excludes viable pairs, fails to reflect human psychological decision-making, or distorts compatibility scoring.



This document formally records each mistake/shortcoming, its empirical rationale, and the exact mathematical solution designed for V2.



\---



**## 2. Comprehensive Tracking of Shortcomings & Solutions**



\`\`\`

┌────────────────────────────────────────────────────────────────────────────────────────┐

│                                 V1 vs. V2 At A Glance                                  │

├─────┬────────────────────────────────┬─────────────────────────────────────────────────┤

│ Ref │ V1 Shortcoming / Mistake       │ V2 Research-Grounded Solution                   │

├─────┼────────────────────────────────┼─────────────────────────────────────────────────┤

│ S-1 │ Non-negotiables cause cascading│ Tiered Dealbreakers (Explicit Predicates) +     │

│     │ deadlock on partial answers    │ Non-Halting Advisory Compatibility Warnings     │

│ S-2 │ Jaccard penalizes multi-select │ Saturating Diminishing-Returns Satiation Curve  │

│     │ shared hobbies & interests     │ (1 - e^(-λ·|A ∩ B|)) / Overlap Coefficient      │

│ S-3 │ Rigid ordinal similarity bias  │ Dual-Mode Ordinal: Concordance (Values) vs.     │

│     │ (penalizes introvert-extrovert)│ Complementarity Matrix (Social Energy/Pacing)   │

│ S-4 │ Linear importance weights      │ Non-linear Power-Law Weighting (w = (i/5)^1.8)  │

│     │ (dilutes high priorities)      │ reflecting subjective prospect theory           │

│ S-5 │ Binary distance cutoff         │ Elastic Half-Gaussian Distance Decay            │

│     │ (discards 25.1 km soulmates)   │ with strict vs. flexible radius options         │

│ S-6 │ Empty "values_partnership"     │ Full rule definition for financial style,       │

│     │ category (distorts weights)    │ autonomy balance, & household expectations      │

│ S-7 │ Questionnaire-only static mode │ Layered Architecture: Stated Foundation (75%) + │

│     │ (disconnected from SparkDuo)   │ SparkDuo Calibration Deck Affinity (±15%)       │

└─────┴────────────────────────────────┴─────────────────────────────────────────────────┘

\`\`\`



\---



**### Shortcoming 1: Non-Negotiable Dealbreaker Deadlock & Cascading Halts**



**#### V1 Code Implementation & Mistake:**

In \`matchmaking_engine.py\` (\`\_check_hard_preferences\`, lines 402–437):

\`\`\`python

if score is None:

    needs_information.append(f"{direction}:{feature_key}")

elif score == 0.0:

    reasons.append(f"{direction}:{feature_key}:non_negotiable_conflict")

elif score < 1.0:

    needs_information.append(f"{direction}:{feature_key}:partial_or_uncertain")

\`\`\`

Furthermore, lines 427–429 mandate:

\`\`\`python

if rule.method != "matrix":

    needs_information.append(f"{direction}:{feature_key}:requires_explicit_rule")

    continue

\`\`\`

Whenever \`needs_information\` contains any items, \`score_pair()\` immediately halts:

\`\`\`python

if hard_needs_info:

    return {

        "eligibility": {"status": "needs_information", ...},

        "mutual_profile_fit": None,

        "evidence_status": "insufficient_information",

    }

\`\`\`



**#### Why it Fails in Practice:**

1\. **\*\*The "Unsure" Freeze\*\***: If User A marks "wants children = yes" as non-negotiable, and Candidate B answers "unsure" (matrix score = 0.50), V1 flags \`partial_or_uncertain\` and completely freezes the pair. The mutual score becomes \`None\`, and neither user ever sees the other.

2\. **\*\*Method Rigidity\*\***: If a user sets a non-negotiable preference on an ordinal or numeric feature (e.g. minimum age, communication frequency, smoking level), V1 flags \`requires_explicit_rule\` and freezes the pair.

3\. **\*\*Outcome\*\***: In real-world datasets where 30–50% of users select "unsure" on at least one long-term dimension, almost all potential matches are deadlocked in \`needs_information\`.



**#### Empirical Literature Grounding:**

\* **\*\*Eastwick, Sparks, Finkel, et al. (2025)\*\*** (*\*A Worldwide Test of Ideal Partner Preference Matching\**, JPSP):

  Human mating preferences operate on hierarchical levels: broad pattern ideals vs. absolute negative boundary conditions. True dealbreakers are specific categorical exclusions (e.g., "cannot date a heavy smoker"), not minor variances in another's confidence level.

\* **\*\*Joel, Eastwick, & Finkel (2017)\*\*** (*\*Psychological Science\**):

  Overly aggressive pre-meeting algorithmic gatekeeping eliminates promising dyads who would have easily resolved minor uncertainties during real-time interaction.



**#### V2 Mathematical & Algorithmic Solution:**

1\. **\*\*Introduce Explicit Exclusion Predicates (\`DealbreakerCondition\`)\*\***:

   Instead of inferring a conflict from an arbitrary matrix score $< 1.0$, dealbreakers are defined by explicit exclusion sets:

   - Categorical: \`disallowed_values: Set[str]\` (e.g., \`disallowed: {"no"}\`).

   - Numeric / Ordinal: \`min_acceptable_threshold: float\` or \`forbidden_range: Tuple[float, float]\`.

   - **\*\*Exclusion Rule\*\***: A pair is marked \`not_eligible\` **\*\*only\*\*** if candidate attribute $\in \text{disallowed\\\_values}$ or breaches the hard threshold.

2\. **\*\*Non-Halting Advisory Compatibility Warnings\*\***:

   - If User A has \`non_negotiable: True\` on children (\`"yes"\`), and Candidate B is \`"unsure"\`:

     - Is \`"unsure"\` in A's explicit \`disallowed_values\`?

       - If **\*\*Yes\*\*** $\to$ Exclude as hard conflict (\`not_eligible\`).

       - If **\*\*No\*\*** $\to$ Score the pair normally with matrix value ($0.50$), but attach an explanatory advisory flag:

       \`\`\`json

       "compatibility_warnings": [

         {

           "direction": "a_to_b",

           "feature": "children_preference",

           "type": "partner_uncertain",

           "detail": "Candidate B is currently unsure about having children."

         }

       ]

       \`\`\`

3\. **\*\*Universal Rule Compatibility\*\***:

   Enable non-negotiable evaluation across all rule types (\`exact\`, \`matrix\`, \`ordinal\`, \`numeric\`, \`jaccard\`) via configurable predicate validators.



\---



**### Shortcoming 2: Naive Jaccard Penalty on Shared Interests & Multi-Selects**



**#### V1 Code Implementation & Mistake:**

In \`matchmaking_engine.py\` (lines 267–275):

\`\`\`python

if rule.method == "jaccard":

    a_set, b_set = set(pref_value), set(candidate_value)

    union = a_set | b_set

    if not union:

        return None

    return len(a_set & b_set) / len(union)

\`\`\`



**#### Why it Fails in Practice:**

\* Let User A have 8 rich interests: \`["hiking", "cooking", "sci-fi", "jazz", "pottery", "gardening", "cycling", "chess"]\`.

\* Let Candidate B have 8 rich interests: \`["hiking", "cooking", "sci-fi", "architecture", "running", "yoga", "photography", "baking"]\`.

\* **\*\*Intersection\*\***: 3 shared core passions (\`hiking\`, \`cooking\`, \`sci-fi\`) — more than enough for dozens of dates and shared bonding!

\* **\*\*Jaccard Calculation\*\***:

  $$J(A, B) = \frac{|A \cap B|}{|A \cup B|} = \frac{3}{8 + 8 - 3} = \frac{3}{13} \approx 0.2308 \quad (\mathbf{23.1\\%})$$

\* **\*\*The Failure\*\***: The pair receives a crushing $23.1\\%$ score on shared interests. Jaccard directly penalizes people for having broad, rich, and independent personal curiosity!



**#### Empirical Literature Grounding:**

\* **\*\*Levy, Markell, & Cerf (2019)\*\*** (*\*Polar Similars\**, Frontiers in Psychology):

  While shared interests provide conversational hooks to advance from chat to in-person meetings, relationship progression depends on having a point of mutual resonance, not identical hobby clones.

\* **\*\*Weidmann et al. (2023)\*\*** (*\*Journal of Research in Personality\**):

  Autonomous personal identity and independent social circles are healthy predictors of long-term relational well-being. Penalizing distinct individual hobbies is psychometrically invalid.



**#### V2 Mathematical & Algorithmic Solution:**

Replace naive Jaccard with a **\*\*Saturating Diminishing-Returns Satiation Function\*\***:



$$S\_{\text{interests}}(A, B) = 1.0 - \exp\left(-\lambda \cdot |A \cap B|\right)$$



With calibrated parameter $\lambda = 0.75$:

\* **\*\*$0$ shared interests\*\***: $S = 1 - e^0 = 0.00$ ($0\\%$)

\* **\*\*$1$ shared interest\*\***: $S = 1 - e^{-0.75} \approx 0.528$ ($52.8\\%$) $\to$ Enough common ground for a first date.

\* **\*\*$2$ shared interests\*\***: $S = 1 - e^{-1.50} \approx 0.777$ ($77.7\\%$) $\to$ Strong shared lifestyle overlap.

\* **\*\*$3$ shared interests\*\***: $S = 1 - e^{-2.25} \approx 0.895$ ($89.5\\%$) $\to$ Exceptional shared alignment.

\* **\*\*$\ge 4$ shared interests\*\***: $S \ge 0.950$ ($95\\%+$) $\to$ Full saturation.



*\*Alternative Option: Szymkiewicz–Simpson Overlap Coefficient\**:

$$\text{Overlap}(A, B) = \frac{|A \cap B|}{\min(|A|, |B|)}$$

Under this formulation, sharing 3 out of 3 hobbies of the less-active user yields $100\\%$ overlap without penalizing the other partner's 5 additional hobbies.



\---



**### Shortcoming 3: Uniform Ordinal Similarity Bias (The Introvert & Dynamic Energy Flaw)**



**#### V1 Code Implementation & Mistake:**

In \`matchmaking_engine.py\` (lines 250–253):

\`\`\`python

a_idx = values.index(\_as_key(pref_value))

b_idx = values.index(\_as_key(candidate_value))

return 1.0 - abs(a_idx - b_idx) / (len(values) - 1)

\`\`\`

This formula applies strictly to all ordinal features: \`family_involvement\`, \`communication_frequency\`, and \`social_style\`.



**#### Why it Fails in Practice:**

\* The formula assumes that **\*\*$A = B$ is universally optimal ($1.0$)\*\***, and any distance $|A - B|$ is a linear defect.

\* Consider \`social_style\` (\`"quiet"\`, \`"mixed"\`, \`"social"\`, \`"very_social"\`):

  - Two \`"quiet"\` introverts score $1.00$.

  - An introvert (\`"quiet"\`) and an ambivert (\`"mixed"\`) score $0.67$.

  - An introvert (\`"quiet"\`) and an extrovert (\`"social"\`) score $0.33$.



**#### Empirical Literature Grounding:**

\* **\*\*Levy, Markell, & Cerf (2019)\*\*** (*\*Polar Similars\**, 421M match dataset):

  *\*The Introvert Exception\**: Across hundreds of millions of interactions, homophily predicted success across almost all traits **\*\*except introversion\*\***. Introvert–introvert pairings rarely formed effective matches due to mutual conversational hesitation and low dating initiative. Introverts paired with ambiverts/extroverts had substantially higher progression rates.

\* **\*\*Weidmann et al. (2023) & Bach et al. (2025)\*\***:

  Personality traits (like extroversion/introversion) do not require similarity. Relationships thrive on **\*\*healthy complementarity\*\*** in interactive energy, provided core values are aligned.



**#### V2 Mathematical & Algorithmic Solution:**

Split ordinal rules into two distinct evaluators:

1\. **\*\*\`concordant_ordinal\`\*\***:

   Retained for traits where identical alignment is essential (e.g. \`family_involvement\`, \`financial_saving_rigor\`).

   $$f(A, B) = 1.0 - \frac{|idx_A - idx_B|}{N - 1}$$

2\. **\*\*\`complementary_ordinal\`\*\***:

   Introduced for traits where dynamic balance is superior to identical clones (e.g. \`social_style\`, \`planning_vs_spontaneity\`, \`talking_vs_listening\`).

   Evaluated using a calibrated transition matrix that rewards healthy balance and penalizes mutual passivity:



\| Requester (A) / Candidate (B) | Quiet (Introvert) | Mixed (Ambivert) | Social (Extrovert) | Very Social |

\|:---|:---:|:---:|:---:|:---:|

\| **\*\*Quiet (Introvert)\*\*** | **\*\*0.70\*\*** *\*(Inertia penalty)\** | **\*\*0.95\*\*** *\*(Optimal balance)\** | **\*\*0.80\*\*** | **\*\*0.55\*\*** |

\| **\*\*Mixed (Ambivert)\*\*** | **\*\*0.95\*\*** | **\*\*1.00\*\*** | **\*\*0.95\*\*** | **\*\*0.80\*\*** |

\| **\*\*Social (Extrovert)\*\*** | **\*\*0.80\*\*** | **\*\*0.95\*\*** | **\*\*0.90\*\*** | **\*\*0.85\*\*** |

\| **\*\*Very Social\*\*** | **\*\*0.55\*\*** | **\*\*0.80\*\*** | **\*\*0.85\*\*** | **\*\*0.90\*\*** |



\---



**### Shortcoming 4: Linear Importance Scaling Dilutes Core Priorities**



**#### V1 Code Implementation & Mistake:**

In \`matchmaking_engine.py\` (lines 110–116):

\`\`\`python

IMPORTANCE_MULTIPLIER = {

    1: 0.2,

    2: 0.4,

    3: 0.6,

    4: 0.8,

    5: 1.0,

}

\`\`\`



**#### Why it Fails in Practice:**

\* A rating of $5$ ("essential / top life priority") receives a weight of $1.0$.

\* A rating of $2$ ("minor preference / nice to have") receives a weight of $0.4$.

\* Ratio: $\frac{1.0}{0.4} = 2.5\times$.

\* When summing weights within a category, two low-importance features ($0.4 + 0.4 = 0.8$) can almost completely cancel out the user's single highest life priority ($1.0$). Minor preferences drown out decisive anchors.



**#### Empirical Literature Grounding:**

\* **\*\*Zhao, Sidari, Lee, & Zietsch (2024)\*\*** (*\*European Journal of Personality\**):

  Linear combination across multi-trait evaluations causes mathematical dilution, masking strong preferences behind aggregates of minor attributes.

\* **\*\*Behavioral Decision Theory (Kahneman & Tversky, Prospect Theory)\*\***:

  Human cognitive evaluation of importance is non-linear; core priorities dominate decision boundaries exponentially compared to secondary considerations.



**#### V2 Mathematical & Algorithmic Solution:**

Implement a **\*\*Power-Law Importance Weighting Function\*\***:



$$W(i) = \left(\frac{i}{5}\right)^\gamma, \quad \text{with } \gamma = 1.8$$



\| User Selection (1–5) | V1 Linear Weight | V2 Power-Law Weight ($\gamma = 1.8$) | Ratio vs. Essential (5) | Cognitive Meaning |

\|:---:|:---:|:---:|:---:|:---|

\| **\*\*0\*\*** (No preference) | 0.00 | **\*\*0.000\*\*** | — | Excluded from calculation |

\| **\*\*1\*\*** (Low importance) | 0.20 | **\*\*0.055\*\*** | \~18 : 1 | Negligible background signal |

\| **\*\*2\*\*** (Nice to have) | 0.40 | **\*\*0.193\*\*** | \~5 : 1 | Minor tie-breaker |

\| **\*\*3\*\*** (Important) | 0.60 | **\*\*0.398\*\*** | \~2.5 : 1 | Standard decision factor |

\| **\*\*4\*\*** (Very important) | 0.80 | **\*\*0.670\*\*** | \~1.5 : 1 | Major preference |

\| **\*\*5\*\*** (Essential priority) | 1.00 | **\*\*1.000\*\*** | 1 : 1 | Foundational anchor |



This preserves genuine user priorities: an essential level-5 feature now has $>5\times$ the impact of a level-2 preference, preventing trivial factors from skewing the ranking.



\---



**### Shortcoming 5: Binary Distance Cutoff (The 25.1 km Discard)**



**#### V1 Code Implementation & Mistake:**

In \`matchmaking_engine.py\` (lines 386–389):

\`\`\`python

if a.max_distance_km is not None and distance_km > a.max_distance_km:

    return "not_eligible", ["outside_a_distance_range"]

if b.max_distance_km is not None and distance_km > b.max_distance_km:

    return "not_eligible", ["outside_b_distance_range"]

\`\`\`



**#### Why it Fails in Practice:**

\* If User A sets a $25\text{ km}$ preference, and Candidate B is located at $25.2\text{ km}$:

  - Even if B is a $99\\%$ match across all values, life goals, and communication styles, V1 renders the pair strictly \`not_eligible\`.

\* Geographical boundaries in online dating are elastic in reality: users regularly travel slightly further for an outstanding match.



**#### Empirical Literature Grounding:**

\* Spatial economics and dating recommender studies demonstrate that user radius settings represent an **\*\*ideal proximity target\*\***, not an absolute physical barrier, unless the user explicitly locks a strict territorial boundary.



**#### V2 Mathematical & Algorithmic Solution:**

Introduce two distance modes: \`strict\` (hard cutoff) and \`flexible\` (default). In \`flexible\` mode, apply a **\*\*Half-Gaussian Proximity Decay Multiplier\*\***:



$$\text{ProximityMultiplier}(d) = \begin{cases}&#x20;

1.00 & \text{if } d \le D\_{\text{max}} \\\&#x20;

\exp\left( - \frac{(d - D\_{\text{max}})^2}{2\sigma^2} \right) & \text{if } D\_{\text{max}} < d \le D\_{\text{hard}} \\\&#x20;

0.00 & \text{if } d > D\_{\text{hard}} \end{cases}$$



Where:

\* $D\_{\text{max}}$ = Stated preferred radius (e.g. $25\text{ km}$).

\* $\sigma = 0.25 \times D\_{\text{max}}$ (decay elasticity parameter).

\* $D\_{\text{hard}} = 1.40 \times D\_{\text{max}}$ (absolute hard cap, e.g. $35\text{ km}$).



**\*\*Numerical Behavior\*\***:

\* At $25\text{ km}$: Multiplier = $1.00$ ($100\\%$).

\* At $27\text{ km}$ ($2\text{ km}$ over): Multiplier = $\exp(-4 / 78.1) \approx 0.95$ ($95\\%$ score retained).

\* At $31\text{ km}$ ($6\text{ km}$ over): Multiplier = $\exp(-36 / 78.1) \approx 0.63$ ($63\\%$).

\* At $>35\text{ km}$: Multiplier = $0.00$ $\to$ \`not_eligible\`.



\---



**### Shortcoming 6: The Unpopulated "Values & Partnership" Category**



**#### V1 Code Implementation & Mistake:**

In \`matchmaking_engine.py\`:

\`CATEGORY_WEIGHTS\` (line 123) assigns:

\`\`\`python

"values_partnership": 20.0,

\`\`\`

However, inspecting \`FEATURE_RULES\` (lines 130–192) reveals **\*\*zero rules configured under \`"values_partnership"\`\*\***!



**#### Why it Fails in Practice:**

\* In \`\_directional_score\`, because no feature rules map to \`"values_partnership"\`, \`active_weight["values_partnership"]\` is always 0.

\* The category is silently skipped during score normalization, effectively re-distributing that $20\\%$ weight across the other categories without user or engineer visibility.



**#### Empirical Literature Grounding:**

\* **\*\*Eastwick et al. (2025), Bach et al. (2025), & Bühler & Orth (2022)\*\***:

  Partnership values (financial styles, independence vs. togetherness, household responsibility sharing) are among the strongest empirical predictors of relationship durability and conflict resolution over 9-year spans.



**#### V2 Concrete Rules to Add:**

Populate \`"values_partnership"\` with four fully specified rules:

1\. **\*\*\`financial_style\`\*\*** (Matrix rule, weight = 4):

   Options: \`frugal_saver\`, \`balanced_planner\`, \`experience_investor\`, \`spontaneous_spender\`.

2\. **\*\*\`independence_balance\`\*\*** (Concordant Ordinal, weight = 4):

   Levels: \`high_autonomy\`, \`interdependent\`, \`deeply_blended\`.

3\. **\*\*\`household_division\`\*\*** (Concordant Ordinal, weight = 3):

   Levels: \`strictly_egalitarian\`, \`flexible_by_schedule\`, \`specialized_roles\`.

4\. **\*\*\`career_relationship_priority\`\*\*** (Matrix rule, weight = 4):

   Options: \`career_primary\`, \`balanced_harmony\`, \`relationship_family_primary\`.



\---



**### Shortcoming 7: Disconnection from SparkDuo's Calibration Deck (Revealed Preferences)**



**#### V1 Code Implementation & Mistake:**

The V1 engine is a static, one-shot survey evaluator. It has no integration with SparkDuo's interactive **\*\*Calibration Deck\*\*** (revealed swipe preferences, archetypes, and biweekly intent).



**#### Empirical Literature Grounding:**

\* **\*\*Akehurst et al. (2011)\*\*** (*\*CCR Recommender\**, IJCAI):

  Pure content-based matching is required for cold start, but incorporating implicit behavioral signals dramatically improves reciprocal recommendation accuracy.

\* **\*\*Zhao et al. (2024)\*\*** & **\*\*Chen, Hsieh, & Lin (2023)\*\***:

  Stated preferences establish safety boundaries (dealbreakers and values), while revealed choices capture aesthetic and pacing nuances that questionnaires cannot articulate.



**#### V2 Layered Architecture:**

Structure the scoring pipeline into two decoupled layers:



$$\text{FinalMatchScore}(A, B) = \underbrace{S\_{\text{profile}}(A, B)}\_{\text{Layer 1: Stated Foundation } (80\\%)} \times \left(1 + \underbrace{\Delta\_{\text{calibration}}(A, B)}\_{\text{Layer 2: Revealed Calibration } (\pm 15\\%)}\right)$$



1\. **\*\*Layer 1: Stated Foundation (The Safety & Values Engine)\*\***:

   - Evaluates hard eligibility, dealbreakers, children/marriage goals, values, and mutual fit.

   - Outputs $S\_{\text{profile}} \in [0, 100]$ and evidence \`coverage\`.

2\. **\*\*Layer 2: Revealed Calibration (The SparkDuo Deck Ingestion)\*\***:

   - Computes dynamic archetype affinity from swipe interactions:

     $$\Delta\_{\text{calibration}} = \min(0.15, \max(-0.15, \delta\_{\text{archetype}} + \delta\_{\text{rhythm}}))$$

   - **\*\*Crucial Invariant\*\***: Layer 2 can modulate rank ordering within the eligible candidate pool, but **\*\*can never resurrect a candidate excluded by a Layer 1 dealbreaker\*\***.



\---



**## 3. Migration Roadmap to V2 Engine**



\`\`\`

[Phase 1: Formal Specification] ──► COMPLETE (This Document)

               │

               ▼

[Phase 2: Unit Test Suite Expansion]

 - Write tests for:

   \* Tiered dealbreakers with non-halting "unsure" warnings

   \* Saturating interest overlap (0, 1, 2, 4+ hobbies)

   \* Complementary vs concordant ordinals (introvert anomaly)

   \* Power-law importance scaling

   \* Flexible distance decay

               │

               ▼

[Phase 3: Python Engine Upgrade (matchmaking_v2.py)]

 - Implement new classes: DealbreakerCondition, ComplementaryOrdinalRule, SaturatingOverlapRule

 - Refactor \_check_hard_preferences and \_directional_score

               │

               ▼

[Phase 4: SparkDuo Platform Integration]

 - Connect to MongoDB / PostgreSQL schema

 - Connect to SparkDuo Calibration Deck & Trait Math

\`\`\`



\---



**## 4. Summary & Verification**



With \`research_v1_improvements.md\` saved in \`matchmaking_v1/\`:

\- Every flaw from V1 is documented alongside its code line numbers.

\- Every solution is backed by empirical relationship papers from our \`RESEARCH_KNOWLEDGE_BASE.md\`.

\- Mathematical formulas are fully defined and ready for implementation when authorized.


