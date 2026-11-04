# Matchmaking Engine — Research Knowledge Base & Memory Bank
**Document:** `matchmaking engine/RESEARCH_KNOWLEDGE_BASE.md`  
**Purpose:** Canonical, persistent memory bank synthesizing empirical relationship science, recommender system theory, and mathematical matchmaking models. This knowledge base serves as the foundational reference for all current and future matchmaking algorithm iterations.

---

## 1. Core Psychological & Mathematical Axioms

1. **The Three Variances of Romantic Desire (Social Relations Model)**:
   - $\text{Desire}(A \to B) = \text{Actor Effect}_A + \text{Partner Effect}_B + \text{Dyadic Relationship Effect}_{A \times B} + \epsilon$
   - Pre-meeting questionnaires and static profiles can only predict modest portions of **Actor Variance** ($4\text{--}18\%$) and **Partner Variance** ($7\text{--}27\%$).
   - **Dyadic Relationship Variance (the unique "spark" between $A$ and $B$) is fundamentally unpredictable ($0\%$) from pre-meeting self-report surveys alone.** It is an emergent property discovered only in real-time interaction.
   - *Engine Implication:* Never market compatibility scores as "probabilities of attraction" or "soulmate certainty." Matchmaking engines rank **profile-fit, goal-concordance, and non-negotiable compatibility**, not romantic chemistry.

2. **The Stated vs. Revealed Preference Discrepancy**:
   - What users *say* they want on questionnaires frequently diverges from what they swipe on or choose in speed-dating.
   - However, this is not just user delusion: when partner selection involves evaluating 10–30 traits simultaneously, single-trait statistical correlations mathematically collapse towards near-zero.
   - Stated preferences provide valid pattern-matching signals ($\beta = 0.11\text{--}0.19$) across holistic multi-trait profiles, but individual trait weights are fragile.
   - *Engine Implication:* Stated preferences should form the initial candidate-filtering scaffolding; revealed interaction behaviors (swipes, calibration decks, conversation continuation) provide dynamic calibration over time without completely overriding declared dealbreakers.

3. **The Personality Similarity Myth ("Birds of a feather" does NOT apply to Big Five)**:
   - Across large couple studies ($N = 2,588$; 9-year longitudinal cohorts), **Big Five personality similarity has near-zero correlation with relationship satisfaction or longevity**.
   - An individual's baseline personality (Actor effect)—specifically low Neuroticism and high Agreeableness/Conscientiousness—predicts relationship satisfaction, but pairing two identical extroverts or two identical open thinkers does not produce happier relationships.
   - *Introvert Exception:* In mobile dating, introverts rarely form effective matches with other introverts (Levy et al., 2019).
   - *Engine Implication:* Big Five personality similarity must **not** dominate the matching score. Instead, focus on **goal alignment, family planning, core values, communication expectations, and lifestyle harmony**.

4. **Two-Sided Recommendation Inequality & Congestion**:
   - Recommending user $B$ to $A$ without considering $B$'s capacity, preferences, and incoming demand causes severe platform congestion: the top $5\%$ of users receive $80\%$ of all inbound likes, leading to message burnout, non-response, and market failure.
   - Two-sided matching theory (Gale-Shapley, reciprocal collaborative filtering, exposure-capping) reduces Gini inequality, increases mutual likes, and maximizes successful couples.
   - *Engine Implication:* Compatibility must be strictly reciprocal: $\text{MutualFit}(A, B) = \sqrt{\text{Fit}(A \to B) \times \text{Fit}(B \to A)}$, coupled with exposure-balancing recommendation allocation.

5. **Evidence Coverage vs. Zero-Score Penalization**:
   - An unanswered or skipped preference is **missing information**, not a mismatch.
   - Assigning a score of 0 for unknown candidate attributes produces catastrophic false-negative exclusions.
   - *Engine Implication:* Score only evaluable features, renormalize weights dynamically, and report **`coverage`** as a distinct, orthogonal metric.

---

## 2. Deep Synthesis of Foundational Research Papers

### Paper 1: The Predictability Ceiling of Romantic Chemistry
- **Citation:** Joel, S., Eastwick, P. W., & Finkel, E. J. (2017). *Is Romantic Desire Predictable? Machine Learning Applied to Initial Romantic Attraction.* Psychological Science, 28(10), 1478–1489. [DOI: 10.1177/0956797617714580](https://doi.org/10.1177/0956797617714580)
- **Methodology:** 2 speed-dating studies, >100 self-report measures (traits, values, mate preferences), random forest ensemble regression on 4-minute speed-date encounters.
- **Key Findings:**
  - Machine learning successfully predicted:
    - **Actor variance:** $4\%\text{--}18\%$ (how broadly eager/picky a person is).
    - **Partner variance:** $7\%\text{--}27\%$ (how universally attractive/desirable a person is).
  - Machine learning **completely failed ($0\%$)** to predict relationship variance (unique dyadic desire between person $A$ and person $B$).
- **Algorithmic Rule:** Do not claim the engine can compute pair chemistry. Algorithmic scores are profile-fit filters that eliminate non-starters and surface high-potential partners for real-world chemistry tests.

---

### Paper 2: Homophily in Initial Mobile Dating Progressions
- **Citation:** Levy, J., Markell, D., & Cerf, M. (2019). *Polar Similars: Using Massive Mobile Dating Data to Predict Synchronization and Similarity in Dating Preferences.* Frontiers in Psychology, 10, 2010. [DOI: 10.3389/fpsyg.2019.02010](https://doi.org/10.3389/fpsyg.2019.02010)
- **Methodology:** 421 million potential matches analyzed on a major mobile dating app. Defined an "effective match" as advancing from chat to exchanging contact info / planning to meet offline.
- **Key Findings:**
  - Overall homophily (similarity) correlated with higher likelihood of advancing to contact exchange across lifestyle, height, education, and relationship goals.
  - **The Introversion Anomaly:** Introvert-introvert dyads were significantly less likely to reach effective match status than introvert-extrovert or extrovert-extrovert dyads, likely due to conversation inertia.
  - Initial decision-making occurs in under 11 seconds, indicating coarse initial filtering followed by conversational convergence.
- **Algorithmic Rule:** Distinguish between *goals/values* (where similarity is critical) and *interaction pacing/social energy* (where complementary balance prevents conversation stagnation).

---

### Paper 3: The Personality Similarity Rejection
- **Citation:** Weidmann, R., Purol, M. F., Alabdullah, A., Ryan, S. M., Wright, E. G., Oh, J., & Chopik, W. J. (2023). *Trait and facet personality similarity and relationship and life satisfaction in romantic couples.* Journal of Research in Personality, 104, 104378. [DOI: 10.1016/j.jrp.2023.104378](https://doi.org/10.1016/j.jrp.2023.104378)
- **Methodology:** 1,294 heterosexual couples ($N = 2,588$). Measured 5 broad Big Five domains + 15 specific facet scores, using Actor-Partner Interdependence Models (APIM) and Polynomial Response Surface Analysis.
- **Key Findings:**
  - Neither broad domain similarity nor granular facet similarity had any robust statistical relationship with relationship satisfaction or life satisfaction.
  - Individual partner traits (e.g. Agreeableness, Emotional Stability) matter independently, but matching two people with identical scores has virtually zero effect.
- **Algorithmic Rule:** Big Five personality similarity gets **0% weight** in core compatibility scoring. Do not penalize couples for having different personality facets.

---

### Paper 4: Validating Ideal Partner Preference Matching
- **Citation:** Eastwick, P. W., Sparks, J., Finkel, E. J., et al. (2025 / 2024 online). *A worldwide test of the predictive validity of ideal partner preference matching.* Journal of Personality and Social Psychology, 128(1), 123–146. [DOI: 10.1037/pspp0000524](https://doi.org/10.1037/pspp0000524)
- **Methodology:** Massive multi-lab study (Psychological Science Accelerator) across 10,358 participants, 43 countries, 22 languages. Tested pattern-metric and level-metric preference matching.
- **Key Findings:**
  - Corrected pattern metric (holistic 35-trait profile matching) yielded a real, robust preference-matching effect of $\beta = 0.19$ ($\beta = 0.11$ controlling for normative desirability).
  - Single-trait level-metric interactions averaged only $\beta = 0.04$.
  - Gender discrepancies: both men and women underestimated how much physical attractiveness mattered in real evaluations; men underestimated earning potential importance while women overestimated it.
- **Algorithmic Rule:** Stated partner preferences are statistically valid **when evaluated as an integrated pattern across multiple domains**, rather than evaluating traits in isolation.

---

### Paper 5: Solving the Stated vs. Revealed Preference Paradox
- **Citation:** Zhao, A. A. Z., Sidari, M. J., Lee, A. J., & Zietsch, B. P. (2025 / 2024 online). *Speed-dating and simulation data explain the discrepancy between stated and revealed mate preferences.* European Journal of Personality. [DOI: 10.1177/08902070241286254](https://doi.org/10.1177/08902070241286254)
- **Methodology:** 1,145 speed-dating participants + large-scale computational agent simulations analyzing multi-trait decision trade-offs.
- **Key Findings:**
  - Only 4 of 9 traits showed naive correlation between stated and revealed preferences.
  - Mathematical simulations proved that when humans evaluate potential partners holistically across $k$ traits, the statistical correlation between an individual trait's stated importance and the resulting binary choice asymptotically approaches zero.
  - Omnibus distance metrics frequently exhibit statistical artifacts if not properly normalized.
- **Algorithmic Rule:** Never assume a user's single swipe contradicts their stated values. A swipe is a holistic choice influenced by visual presentation and mood; the engine must blend stated foundational preferences with revealed patterns through structured calibration (e.g. SparkDuo Calibration Deck).

---

### Paper 6: Two-Sided Matching Markets and Congestion Reduction
- **Citation:** Chen, K.-M., Hsieh, Y.-W., & Lin, M.-J. (2023). *Reducing Recommendation Inequality via Two-Sided Matching: A Field Experiment of Online Dating.* International Economic Review, 64(3), 1201–1221. [DOI: 10.1111/iere.12631](https://doi.org/10.1111/iere.12631)
- **Methodology:** Randomized controlled field experiment on an active dating platform with 690,857 accounts. Compared one-sided greedy recommendation against a two-sided matching algorithm.
- **Key Findings:**
  - One-sided greedy recommendation creates extreme Gini inequality and inbox congestion for attractive users.
  - Two-sided matching:
    1. Drastically reduced recommendation inequality (lower Gini coefficient).
    2. Improved predictive conversion accuracy.
    3. Generated significantly more total mutual matches across the platform.
- **Algorithmic Rule:** Directional scores must be reciprocal. Post-scoring candidate allocation must account for user inbox capacity and reciprocal interest likelihood.

---

### Paper 7: Content-Collaborative Reciprocal (CCR) Recommender Systems
- **Citation:** Akehurst, J., Koprinska, I., Yacef, K., Pizzato, L. A. S., Kay, J., & Rej, T. (2011). *CCR — A Content-Collaborative Reciprocal Recommender for Online Dating.* Proceedings of IJCAI, 2199–2203. [DOI: 10.5591/978-1-57735-516-8/IJCAI11-367](https://doi.org/10.5591/978-1-57735-516-8/IJCAI11-367)
- **Methodology:** Evaluated reciprocal dating recommendations combining content-based attributes with collaborative user-interaction graphs.
- **Key Findings:**
  - Top-10 mutual match success rate reached $69.26\%$ vs. $35.19\%$ baseline.
  - Solved the **cold-start problem** by bootstrapping new users via content attributes, transitioning smoothly to collaborative signals as messaging history accumulated.
- **Algorithmic Rule:** Maintain a clean separation between the rule-based profile engine (cold-start baseline) and future interaction/calibration layers.

---

### Paper 8: Validated Personality Measurement Standards (BFI-2)
- **Citation:** Soto, C. J., & John, O. P. (2017). *The Next Big Five Inventory (BFI-2): Developing and Assessing a Hierarchical Model With 15 Facets to Enhance Bandwidth, Fidelity, and Predictive Power.* Journal of Personality and Social Psychology, 113(1), 117–143. [DOI: 10.1037/pspp0000096](https://doi.org/10.1037/pspp0000096)
- **Key Findings:**
  - 60-item full form, with 30-item (BFI-2-S) and 15-item (BFI-2-XS) validated short forms.
  - Ad-hoc home-brewed Likert questionnaires have poor psychometric construct validity and cannot legally or scientifically be branded as "Big Five."
- **Algorithmic Rule:** Prototypes using exploratory statements must remain clearly marked as self-descriptions. Any formal personality dimension must use an officially licensed, validated instrument or be framed transparently as conversational self-expression.

---

### Paper 9: 9-Year Longitudinal Trajectories of Couple Satisfaction
- **Citation:** Bach, K., Koch, M., & Spinath, F. M. (2025 / 2024 online). *Relationship satisfaction and the Big Five – Utilizing longitudinal data covering 9 years.* Personality and Individual Differences, 233, 112887. [DOI: 10.1016/j.paid.2024.112887](https://doi.org/10.1016/j.paid.2024.112887)
- **Methodology:** 9-year longitudinal panel study (Pairfam), 972 couples.
- **Key Findings:**
  - Neuroticism (negative emotionality) consistently predicted satisfaction decline over 9 years.
  - Conscientiousness and Agreeableness positively covaried with relationship stability.
  - Partner personality effects were weak compared to an individual's own trait disposition.
- **Algorithmic Rule:** Relationship success over time is driven by emotional regulation and constructive conflict resolution, not matching hobbies or identical Myers-Briggs/Big-5 labels.

---

### Paper 10: Rank-Order Stability of Romantic Relationship Satisfaction
- **Citation:** Bühler, J. L., & Orth, U. (2022). *Rank-order stability of relationship satisfaction: A meta-analysis of longitudinal studies.* Psychological Science, 123(5), 1138–1165. [DOI: 10.1037/pspp0000430](https://doi.org/10.1037/pspp0000430)
- **Methodology:** Meta-analysis of 148 longitudinal samples ($N = 153,396$).
- **Key Findings:**
  - High rank-order stability ($r = .76$ over 2.3 years). Individuals maintain their relative satisfaction rank over time.
  - Stability is lowest during young adulthood and during the first 1–3 formative years of a relationship, stabilizing as couples navigate major milestones.
- **Algorithmic Rule:** Post-match feedback metrics must track separate chronological stages (Profile Viewed $\to$ Match $\to$ Chat $\to$ First Date $\to$ 30-day $\to$ 6-month check-in).

---

## 3. Extensible Research Registry

*When new papers or articles are reviewed, append them here using this standard schema:*

| ID | Title & Authors | Year | Source / DOI | Core Finding | Engine Implication |
|:---|:---|:---:|:---|:---|:---|
| R01 | *Is Romantic Desire Predictable?* (Joel et al.) | 2017 | Psych Science / 10.1177/0956797617714580 | Dyadic attraction unpredictable pre-meeting | Keep scores as profile-fit ranking, not chemistry oracle |
| R02 | *Polar Similars* (Levy et al.) | 2019 | Front Psychol / 10.3389/fpsyg.2019.02010 | Homophily advances chats; introverts need extrovert balance | Reward value similarity; balance social pacing |
| R03 | *Trait & Facet Personality Similarity* (Weidmann et al.) | 2023 | JRP / 10.1016/j.jrp.2023.104378 | Big Five similarity does not predict satisfaction | Personality similarity weight = 0% in core score |
| R04 | *Worldwide Test of Ideal Partner Matching* (Eastwick et al.) | 2025 | JPSP / 10.1037/pspp0000524 | Preference pattern matching is valid ($\beta = 0.19$) | Evaluate multi-trait profiles holistically |
| R05 | *Stated vs Revealed Mate Preferences* (Zhao et al.) | 2024 | EJP / 10.1177/08902070241286254 | Multi-trait choice collapses single-trait stats | Blend stated anchors with calibration deck swipes |
| R06 | *Two-Sided Matching in Online Dating* (Chen et al.) | 2023 | IER / 10.1111/iere.12631 | Two-sided matching reduces inequality & boosts couples | Reciprocal scoring + capacity-aware recommendation |
| R07 | *CCR Reciprocal Recommender* (Akehurst et al.) | 2011 | IJCAI / 10.5591/978-1-57735-516-8/IJCAI11-367 | Content + collaborative fusion achieves 69% top-10 | Pure content baseline for cold start; collaborative later |
| R08 | *BFI-2 Hierarchical Model* (Soto & John) | 2017 | JPSP / 10.1037/pspp0000096 | Validated 15-facet Big Five standard | Do not mislabel exploratory traits as clinical tests |
| R09 | *9-Year Longitudinal Big Five* (Bach et al.) | 2025 | PAID / 10.1016/j.paid.2024.112887 | Neuroticism harms stability; conscientiousness helps | Prioritize emotional regulation & conflict style |
| R10 | *Rank-Order Stability Meta-Analysis* (Bühler & Orth) | 2022 | Psych Science / 10.1037/pspp0000430 | Satisfaction rank-order is stable ($r = 0.76$) | Measure staged post-match feedback longitudinally |

---

## 4. Architectural Rules for SparkDuo's Next-Generation Engine (V2)

Based on the empirical synthesis above, any improvements to the matchmaking engine must adhere to these mathematical invariants:

1. **Two-Sided Reciprocal Evaluation**: $S(A, B) = \sqrt{S(A \to B) \times S(B \to A)}$.
2. **Explicit Dealbreaker Isolation**: Non-negotiables (e.g. kids, relocation, marriage timeline) are evaluated in a strict constraint layer that excludes incompatible pairs *without stalling on partial/uncertain answers*.
3. **Saturating Overlap for Hobbies & Interests**: Replace naive Jaccard with overlap coefficients or diminishing-returns saturation: having 2–3 shared core passions with independent personal hobbies is ideal.
4. **Concordance vs. Complementarity Partition**:
   - *Concordant (High Similarity Required)*: Life goals, family plans, marriage timeline, core moral values, financial philosophies.
   - *Complementary (Dynamic Balance Permitted)*: Social energy rhythm, planner vs. spontaneous, talking vs. listening dynamics.
5. **Non-Linear Importance Multipliers**: Power-law weighting ($w^{1.5}$ or exponential scale) so level-5 non-negotiables are not diluted by low-importance preferences.
6. **Soft Boundary Distance Decay**: Replace hard distance cliffs with smooth decay functions (e.g., sigmoid or half-normal) for near-boundary high-fit matches.
7. **Coverage Preservation**: Always preserve `coverage` alongside the fit score. Never penalize missing answers as zero-compatibility.

