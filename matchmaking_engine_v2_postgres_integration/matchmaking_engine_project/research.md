# Research and Product Specification: Serious Relationship Matchmaking Engine

**Project:** Rule-based matchmaking engine for serious, long-term relationships  
**Document version:** 1.0  
**Prepared:** 31 October 2026  
**Status:** Research-informed product/engineering specification; not a scientifically validated predictor of relationship success

---

## How to read this document

This document consolidates the decisions, research papers, questionnaire design, database model, scoring concepts, testing principles, and implementation status discussed while designing the matchmaking engine.

Recommended reading order:

1. Read **Executive summary and product objective** to understand what the engine is intended to do.
2. Read **Research review** to understand what psychology and dating-recommender studies support—and what they do not support.
3. Read **Questionnaire design** to see what information is collected and why.
4. Read **Database design** to understand how questions and individual answers are stored.
5. Read **Scoring specification** to understand eligibility, feature scoring, importance, missing answers, and reciprocal compatibility.
6. Read **Evaluation and implementation status** to understand what is in the Python V1 code and what remains to be built.

The research cited here is a focused reading list, not an exhaustive systematic review of all relationship-science literature. The numerical weights and compatibility matrices are initial product hypotheses unless explicitly identified as empirical research findings.

---

# 1. Executive summary

The project is a dating/matchmaking application with two possible use cases:

- Serious, long-term relationships.
- Casual dating.

**Product decision:** Build and validate serious, long-term matching first. Keep relationship intention as a first-class feature in the data model so casual dating can be supported later, but do not try to optimize both objectives with one set of weights in the first release.

The initial engine is rule-based because the new platform will not initially have enough of its own interaction and outcome data to train and validate a useful machine-learning model. A rule-based baseline is transparent, testable, controllable, and works for new users. Data collection should nevertheless be designed from day one so that future models can be trained and compared against the baseline.

The engine's initial goal is:

> Recommend eligible people whose stated relationship intentions, important life plans, values, expectations, and lifestyles appear mutually compatible, while accounting for both people's preferences and clearly reporting when information is incomplete.

The engine should **not** claim to predict with certainty:

- Whether two people will feel romantic chemistry.
- Whether both people will swipe right.
- Whether a first date will go well.
- Whether a relationship will last or be satisfying over many years.

Those are different outcomes and require interaction data and, for long-term relationship claims, appropriate follow-up data.

The proposed V1 is a **reciprocal profile-fit ranking system**. It calculates how well B fits A's preferences and how well A fits B's preferences, then combines the two directional scores. It is not a compatibility oracle and not a probability model.

---

# 2. Product objective and scope

## 2.1 Why serious/long-term first?

A serious-relationship product has a relatively clear initial recommendation objective: help people discover other people with compatible relationship intentions and important future expectations. It allows us to focus the first questionnaire, scoring rules, and evaluation plan.

Casual dating has different priorities. Initial attraction, short-term intentions, discovery, and interaction behavior may be weighted differently. Trying to optimize both at once would make it harder to interpret the results and learn whether the algorithm is actually helping.

**Architecture decision:** Store a user's relationship intention independently from other profile and personality information. When casual dating is introduced, create a separate scoring configuration/objective (or model version) rather than silently changing the serious-relationship weights for everyone.

## 2.2 V1 goals

V1 should:

1. Enforce mutual eligibility and explicit non-negotiable requirements.
2. Compare each person's stated partner preferences with the other person's profile answers.
3. Treat the two directions separately.
4. Weight preferences according to how important the user says they are.
5. Distinguish missing, skipped, uncertain, private, and no-preference answers.
6. Return explainable scores and evidence coverage.
7. Provide a baseline that can be tested with synthetic profiles and later compared against real outcomes.

## 2.3 V1 non-goals

V1 will not:

- Diagnose personality or mental-health conditions.
- Infer sexual orientation, religion, health, or other sensitive attributes from photos or unrelated behavior.
- Treat popularity as compatibility.
- Claim that a numerical score is a probability of romantic success.
- Use self-reported kindness, honesty, trustworthiness, or emotional maturity as verified facts.
- Automatically reward similar Big Five scores.
- Use an ML model trained on swipes alone as a predictor of long-term relationship satisfaction.

---

# 3. Research review: What does existing research tell us?

The central lesson from the literature is that **romantic attraction, partner preferences, mutual interest, and long-term relationship satisfaction are related but distinct outcomes**. A paper measuring one of these should not be used as proof about the others.

## 3.1 Is romantic desire predictable from questionnaires?

**Joel, Eastwick, and Finkel (2017), “Is Romantic Desire Predictable? Machine Learning Applied to Initial Romantic Attraction,” Psychological Science.**  
[PubMed](https://pubmed.ncbi.nlm.nih.gov/28853645/) · [DOI](https://doi.org/10.1177/0956797617714580)

The researchers used two speed-dating studies. Participants completed more than 100 self-report measures about traits and preferences, then met participants for four-minute speed dates. Random-forest models predicted some general tendencies: approximately 4–18% of actor variance (how much a person tends to desire others) and 7–27% of partner variance (how much a person tends to be desired). The models did not predict the unique desire for a specific partner beyond those general tendencies.

**Meaning for this product:** A questionnaire can provide useful information about a person's general preferences and traits, but it cannot be assumed to reveal the unique chemistry between two particular people. Keep these concepts separate:

- Actor tendency: how readily A tends to like potential partners.
- Partner tendency: how often B tends to be liked by others.
- Pair-specific/relationship effect: the unique attraction between A and B.

The initial questionnaire-based engine mainly estimates stated profile fit. Pair-specific attraction requires actual interaction signals and may remain difficult to predict.

## 3.2 Do people choose partners who resemble them?

**Levy, Markell, and Cerf (2019), “Polar Similars: Using Massive Mobile Dating Data to Predict Synchronization and Similarity in Dating Preferences,” Frontiers in Psychology.**  
[Full paper](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2019.02010/full) · [DOI](https://doi.org/10.3389/fpsyg.2019.02010)

The paper analyzed more than 421 million potential matches from a mobile dating application. Its definition of an “effective match” involved exchanging contact information with the likely intent to meet in person. Across many attributes, similarity was associated with a greater likelihood of finding each other desirable and proceeding toward a meeting. The paper reported an exception involving introversion in its dataset.

**Meaning for this product:** Similarity can be useful as one candidate feature, particularly for shared choices, preferences, and experiences. But this result is about early dating-app selection and progression toward meeting—not proof that similar personalities produce better or longer-lasting relationships.

**Important limitation:** The data came from one platform and its user population. The study itself discusses possible selection and recommendation effects. Its findings should not be converted into universal rules about all people or cultures.

## 3.3 Does personality similarity predict relationship satisfaction?

**Weidmann et al. (2023), “Trait and facet personality similarity and relationship and life satisfaction in romantic couples,” Journal of Research in Personality.**  
[Full paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC10312100/) · [DOI](https://doi.org/10.1016/j.jrp.2023.104378)

The researchers studied 1,294 female–male couples and assessed Big Five traits, facets, relationship satisfaction, and life satisfaction. Similarity in personality traits and facets was not robustly associated with either relationship or life satisfaction. Individual and partner personality effects were more informative than the similarity effect in these analyses.

**Meaning for this product:** Do not give a large automatic bonus to two people just because their Big Five profiles are alike. Personality information may be useful to describe people, tailor questions, or support future models, but personality similarity should not dominate the V1 compatibility score.

**Limitations:** The study's sample was specific (female–male couples and relatively older participants on average, with long average relationship duration); its results are not a universal law for every population or relationship context.

## 3.4 Do stated ideal-partner preferences have predictive value?

**Eastwick et al. (2025 issue; first published online 31 October 2024), “A Worldwide Test of the Predictive Validity of Ideal Partner Preference-Matching,” Journal of Personality and Social Psychology.**  
[PubMed](https://pubmed.ncbi.nlm.nih.gov/39480282/) · [Full paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC12622239/) · [DOI](https://doi.org/10.1037/pspp0000524)

This registered report used a large, international sample of 10,358 participants across 43 countries and 22 languages. It found evidence that ideal-partner preferences can predict evaluations of partners who match those ideals. However, effect sizes depended on the analytical definition of matching. The paper reports, among other results, a pattern-metric effect of β = .19 before and β = .11 when considered alongside a normative preference-matching metric; specific-trait level-metric effects averaged around β = .04.

**Meaning for this product:** Asking what a user wants in a partner is worthwhile. But the engine should distinguish a person's distinctive preferences from qualities many people generally value. The study supports preference matching as a signal—not as a complete prediction of compatibility or relationship success.

**Population note:** Although the sample was international and multilingual, the paper discusses limits in generalizing to relationship contexts where people have less freedom in partner choice. Validate the product's questionnaire with the actual target users and culture(s) rather than assuming that an international sample makes local validation unnecessary.

## 3.5 Do stated preferences match actual attraction?

**Zhao, Sidari, Lee, and Zietsch (first published online 14 October 2024; journal issue 2025), “Speed-dating and simulation data explain the discrepancy between stated and revealed mate preferences,” European Journal of Personality.**  
[Full paper](https://journals.sagepub.com/doi/10.1177/08902070241286254) · [DOI](https://doi.org/10.1177/08902070241286254)

Study 1 used a speed-dating sample of 1,145 people. Four of nine individual traits showed evidence of correspondence between stated and revealed preferences under the studied analyses. The authors also examined simulations and different ways of combining traits. They warn that apparent associations in some omnibus measures can be statistical artefacts and that correspondence is difficult to detect when people evaluate partners on many traits at once.

**Meaning for this product:** User answers are useful but imperfect. Do not assume that a person will always behave exactly as their questionnaire says. Use answers to create an initial candidate ranking, then learn cautiously from explicit interaction and feedback. A swipe should not automatically overwrite a declared preference; it may reflect photos, context, curiosity, or a temporary choice.

## 3.6 Why reciprocal recommendation matters

**Chen, Hsieh, and Lin (2023), “Reducing Recommendation Inequality via Two-Sided Matching: A Field Experiment of Online Dating,” International Economic Review.**  
[Article](https://onlinelibrary.wiley.com/doi/10.1111/iere.12631) · [DOI](https://doi.org/10.1111/iere.12631)

The researchers evaluated a two-sided matching recommender on a dating platform in Taiwan. The experiment randomly divided 690,857 platform accounts among recommendation approaches. A match was defined as mutual likes. The two-sided matching approach reduced recommendation inequality, improved predictive accuracy in the reported setting, and generated more mutual matches than competing algorithms.

**Meaning for this product:** A dating recommender is not a one-sided item recommender. Recommending B to A is not enough; the system should consider whether A also fits B's preferences. Track both sides' response rates and how recommendation opportunities are distributed.

**Important limitation:** The study's outcome was mutual likes and recommendation-system performance, not long-term relationship satisfaction.

## 3.7 Hybrid reciprocal recommendation and cold start

**Akehurst, Koprinska, Yacef, Pizzato, Kay, and Rej (2011), “CCR: A Content-Collaborative Reciprocal Recommender for Online Dating,” IJCAI.**  
[Proceedings paper](https://ijcai.org/proceedings/2011/367) · [DOI](https://doi.org/10.5591/978-1-57735-516-8/IJCAI11-367)

CCR combines profile-based similarity with interaction history from similar users to produce reciprocal recommendations. The paper reports a 69.26% success rate for the top ten recommendations in one evaluation, compared with a 35.19% baseline in that dataset and setting. It also discusses producing recommendations for new users from profile information before enough behavioral history exists.

**Meaning for this product:** This supports a future hybrid direction: use profile content for cold-start users, then cautiously incorporate like/dislike and reciprocity patterns as interaction history grows.

**Limitations:** It is an older platform-specific dataset and its success definition relates to positive reciprocal expressions of interest, not long-term relationships. Its reported percentages must not be treated as expected performance for this app.

## 3.8 Personality measurement: use a validated instrument if needed

**Soto and John (2017), “The Next Big Five Inventory (BFI-2): Developing and Assessing a Hierarchical Model with 15 Facets to Enhance Bandwidth, Fidelity, and Predictive Power,” Journal of Personality and Social Psychology.**  
[PubMed](https://pubmed.ncbi.nlm.nih.gov/27055049/) · [DOI](https://doi.org/10.1037/pspp0000096) · [Berkeley Personality Lab information](https://www.ocf.berkeley.edu/~johnlab/bfi.html)

The BFI-2 was developed and evaluated as a personality measure with five broad domains and 15 facets. Its full form contains 60 items; 30-item and 15-item short forms have also been studied. The authors' lab states that the instrument is copyrighted and that commercial use requires permission.

**Meaning for this product:** The 15 illustrative personality statements previously drafted for our questionnaire are not the BFI-2 and are not a validated psychological scale. If the product wants to report Big Five scores, investigate the relevant instrument, translation, scoring instructions, and commercial permissions. Otherwise, keep the prototype statements clearly labeled as exploratory self-description and do not call their results validated personality scores.

## 3.9 Longitudinal evidence about personality and relationship satisfaction

**“Relationship satisfaction and The Big Five – Utilizing longitudinal data covering 9 years,” Personality and Individual Differences (2025 issue).**  
[DOI](https://doi.org/10.1016/j.paid.2024.112887)

This study used longitudinal data from three cohorts and 972 heterosexual couples. It reported associations between individuals' own personality and relationship satisfaction over time, including negative association with neuroticism and positive association with conscientiousness, while the estimated partner effects were not significant in that analysis.

**Meaning for this product:** Long-term relationship outcomes may relate to individual characteristics, but the results do not establish that a dating app should rank people by these traits or that personality causes relationship success. This reinforces the need to keep individual traits, partner effects, and pairwise fit distinct.

## 3.10 Relationship satisfaction changes over time

**Bühler and Orth (2022), “Rank-order stability of relationship satisfaction: A meta-analysis of longitudinal studies,” Psychological Science.**  
[PubMed](https://pubmed.ncbi.nlm.nih.gov/35878099/) · [DOI](https://doi.org/10.1037/pspp0000430)

This meta-analysis synthesized 148 samples with 153,396 participants reporting relationship satisfaction over time. It is relevant because relationship satisfaction is not a one-time, fixed label.

**Meaning for this product:** If we eventually evaluate long-term outcomes, we need repeated, voluntary follow-up measurements and a clear time horizon—not just one post-date rating.

---

# 4. Psychological concepts used in the design

## 4.1 Attraction is not the same as compatibility

A person may look compatible on paper but not feel attraction after meeting. Another person may initially attract them but have conflicting future plans. The engine should measure separate stages and outcomes rather than compress everything into one score.

## 4.2 Stated versus revealed preferences

- **Stated preference:** What a person says they want.
- **Observed/revealed preference:** What a person actually chooses or responds to in a real interaction.
- **Post-interaction feedback:** What the person reports after a conversation or meeting.

All three are informative but imperfect. A swipe is weak evidence about a particular attribute unless the reason is known. A like may be driven by a photo or a first impression. A reported good conversation is not proof of long-term compatibility.

## 4.3 Actor, partner, and pair-specific effects

- **Actor effect:** A's general tendency to like people or report satisfaction.
- **Partner effect:** How B's characteristics are associated with others' evaluations.
- **Pair-specific effect:** What is unique about A and B together.

Questionnaires may capture some actor and partner information; they are much less able to predict pair-specific chemistry before interaction.

## 4.4 Similarity versus complementarity

- **Similarity:** The two users share a characteristic or preference.
- **Complementarity/accommodation:** Their differences can work together because each understands or accommodates the other's needs.
- **Goal alignment:** Their important future plans are compatible.

Do not assume “opposites attract” or “similarity always wins.” Test a particular feature and outcome. For instance, different social-energy levels might be workable if both people agree on how much time they spend together.

## 4.5 Values and goals need more attention than superficial similarity

For a serious-relationship product, the questionnaire should clearly capture marriage expectations, children, family involvement, location flexibility, career priorities, financial expectations, household responsibilities, personal independence, and desired time together. Whether a difference is a deal-breaker depends on the user's explicit preference—not a universal assumption made by the engine.

## 4.6 Self-report is not verified behavior

“I am honest,” “I am kind,” or “I am emotionally mature” are self-descriptions. They may be useful for a profile but should not be treated as verified measurements of conduct. The same principle applies to self-reported communication and conflict styles: they describe how a person sees themselves, not necessarily how they behave in every relationship.

---

# 5. Questionnaire design

The questionnaire has two essential kinds of information:

1. **About me:** the user's own attributes, values, relationship intentions, habits, and self-descriptions.
2. **What I want in a partner:** desired attributes, importance, flexibility, and non-negotiable requirements.

Do not collapse these into one field. A user being introverted does not mean they want an introverted partner.

## 5.1 Questionnaire modules

| Module | Purpose | Initial status |
|---|---|---|
| 1. Profile and eligibility | Age, gender, dating preferences, preferred age range, location and distance | Required for matching |
| 2. Relationship intentions | Serious relationship, marriage, commitment timeline, children and future plans | Core |
| 3. Values and life priorities | Family, career, independence, finance, cultural expectations and responsibilities | Core |
| 4. Personality | Exploratory Big Five-style self-description or validated instrument later | Optional until validated |
| 5. Communication and relationship expectations | Communication, conflict, emotional support, affection and boundaries | Core |
| 6. Lifestyle and attraction | Routines, social habits, hobbies, fitness/travel interests and user-controlled attraction preferences | Mostly optional |
| 7. Partner preferences and deal-breakers | Desired partner traits, importance, flexibility and trade-offs | Core |
| 8. Post-match feedback | Mutual interest, conversation quality, meeting feedback and follow-up | Collected later |

The question count discussed earlier was approximately 40–60 required or conditionally required questions, with additional optional items. This is a product hypothesis, not a proven optimal questionnaire length. Track completion and abandonment, and test whether each question improves recommendations enough to justify the friction.

## 5.2 Module 1 — Profile and eligibility

| ID | Question | Answer type / feature |
|---|---|---|
| EL01 | What is your date of birth? | Date; preferably derive the age needed for matching and restrict access to the full date |
| EL02 | How do you describe your gender? | Self-description; `gender_identity` |
| EL03 | Which genders are you interested in dating? | Multi-select; `dating_preferences` |
| EL04 | What age range would you prefer in a partner? | Min/max; `preferred_age_range` |
| EL05 | What is your current city or general location? | City/region; `location` |
| EL06 | What is the maximum distance you are comfortable dating within? | Distance; `max_distance` |
| EL07 | Would you consider relocating for a serious relationship? | Yes / No / Maybe; `relocation_flexibility` |

These fields support eligibility. They are not personality compatibility scores. Dating preferences must be stated by the user and never inferred from other fields.

## 5.3 Module 2 — Relationship intentions and future plans

| ID | Question | Feature |
|---|---|---|
| INT01 | What are you ultimately looking for? | `relationship_goal` |
| INT02 | When would you ideally like a relationship to become serious? | `commitment_timeline` |
| INT03 | What does a committed relationship mean to you? | `commitment_definition` |
| INT04 | Would you like to get married someday? | `marriage_preference` |
| INT05 | Do you want children in the future? | `children_preference` |
| INT06 | How important is it that your partner shares your views about having children? | `children_importance` |
| INT07 | How flexible are you about where you live in the future? | `future_location_flexibility` |
| INT08 | How involved would you like your families to be in major relationship decisions? | `family_involvement_preference` |
| INT09 | How would you like to balance career ambitions and time for your relationship? | `career_relationship_balance` |

INT01 choices: serious long-term relationship; marriage-oriented relationship; open to exploring with long-term potential; unsure. These choices are not necessarily mutually incompatible. Compare actual expectations and explicit constraints rather than labels alone.

## 5.4 Module 3 — Values and life priorities

| ID | Question | Feature |
|---|---|---|
| VAL01 | How important is maintaining your independence within a relationship? | `independence_value` |
| VAL02 | How important is spending regular, meaningful time together? | `shared_time_value` |
| VAL03 | How important is maintaining your own friendships and hobbies? | `individual_social_life_value` |
| VAL04 | How important is financial stability when planning your future? | `financial_stability_value` |
| VAL05 | How do you generally approach saving and spending? | `financial_style` |
| VAL06 | How would you prefer household responsibilities to be shared? | `household_responsibility_preference` |
| VAL07 | How important is it that your partner shares your religious, spiritual, or cultural practices? | `cultural_alignment_importance` (optional/sensitive) |
| VAL08 | What are your three most important personal values? | `core_values` |
| VAL09 | Which life-goal differences would be difficult for you to accept? | `life_goal_constraints` |

Do not infer religion, culture, or sensitive beliefs. Ask only if needed, make the question optional, explain its use, and provide privacy controls.

## 5.5 Module 4 — Personality (exploratory items only)

The initial prototype included 15 example statements across five broad Big Five dimensions. They are not a validated instrument and should not be called a validated personality test.

**Response scale:** 1 = strongly disagree; 2 = disagree; 3 = neither agree nor disagree; 4 = agree; 5 = strongly agree.

| ID | Statement | Proposed dimension |
|---|---|---|
| PER01 | I enjoy exploring unfamiliar ideas and experiences. | Openness |
| PER02 | I prefer familiar routines over trying new things. | Openness (reverse-scored) |
| PER03 | I enjoy thinking about complex or abstract ideas. | Openness |
| PER04 | I plan ahead to complete important tasks. | Conscientiousness |
| PER05 | I usually follow through on my commitments. | Conscientiousness |
| PER06 | I often leave important tasks until the last minute. | Conscientiousness (reverse-scored) |
| PER07 | I gain energy from spending time with groups of people. | Extraversion |
| PER08 | I am comfortable starting conversations with new people. | Extraversion |
| PER09 | I prefer quiet activities to large social gatherings. | Extraversion (reverse-scored) |
| PER10 | I try to understand another person's perspective during disagreements. | Agreeableness |
| PER11 | I make an effort to consider how my actions affect others. | Agreeableness |
| PER12 | I can be blunt without thinking much about how it affects others. | Agreeableness (reverse-scored) |
| PER13 | I can usually remain calm when plans change unexpectedly. | Emotional stability |
| PER14 | I generally recover fairly quickly after a stressful experience. | Emotional stability |
| PER15 | I often feel overwhelmed by everyday stress. | Emotional stability (reverse-scored) |

The items can be stored as exploratory self-report features. Do not use their scores to diagnose a user or automatically match people based on similar scores. If a validated instrument is used, follow its actual scoring and licensing/translation conditions.

## 5.6 Module 5 — Communication and relationship expectations

| ID | Question | Feature |
|---|---|---|
| COM01 | When something is bothering you, how do you prefer to handle it? | `conflict_timing_style` (self) |
| COM02 | During disagreements, what matters most to you? | `conflict_priority` (self) |
| COM03 | How do you prefer to receive emotional support? | `support_preference` |
| COM04 | How much communication do you generally prefer during the day? | `communication_frequency` |
| COM05 | How do you usually express affection? | `affection_expression` (self) |
| COM06 | If your partner needs time alone after an argument, how comfortable are you with that? | `space_after_conflict_tolerance` |
| COM07 | How important is it that your partner can discuss difficult subjects respectfully? | `difficult_conversation_importance` |
| COM08 | How important is it that your partner respects your personal boundaries? | `boundary_respect_importance` |

**Required questionnaire refinement:** A self-description is not sufficient for reciprocal comparison. Add partner-side questions:

- What conflict-resolution approach would you prefer from your partner?
- How willing are you to accommodate a partner who needs time before discussing an issue?
- How do you prefer to receive affection?
- How do you usually express affection?
- How do you prefer to receive emotional support?
- How do you usually offer emotional support?

These fields allow A's preferences to be compared with B's corresponding behavior/style, and vice versa. Do not compare a person's way of expressing affection with their own way of receiving it and assume that makes them compatible.

## 5.7 Module 6 — Lifestyle

| ID | Question | Feature |
|---|---|---|
| LIFE01 | How do you prefer to spend most weekends? | `weekend_style` |
| LIFE02 | How often do you enjoy socializing with friends? | `social_frequency` |
| LIFE03 | How important is maintaining a predictable daily routine? | `routine_importance` |
| LIFE04 | How important is travel to your lifestyle? | `travel_importance` |
| LIFE05 | How important is physical activity or fitness in your daily life? | `fitness_importance` |
| LIFE06 | How important is having shared hobbies with your partner? | `shared_hobbies_importance` |
| LIFE07 | How flexible are you about a partner having a different daily or work schedule? | `schedule_flexibility` |

Optional habit questions (for example smoking or alcohol preferences) should be explicit, relevant, and user-controlled. Do not infer them from other profile signals.

## 5.8 Module 7 — Partner preferences

Ask the user how important each of the following is in a long-term partner:

- Kindness and consideration (`partner_kindness`).
- Dependability and keeping commitments (`partner_dependability`).
- Communication fit (`partner_communication_fit`).
- Emotional openness (`partner_emotional_openness`).
- Support for personal and professional goals (`partner_goal_support`).
- Similar approach to saving and spending (`partner_financial_style`).
- Shared approach to family responsibilities (`partner_family_alignment`).
- Cultural/religious alignment where the user opts in (`partner_cultural_alignment`).
- Similar balance between social activity and quiet time (`partner_social_style`).
- Intellectual curiosity (`partner_intellectual_curiosity`).
- Shared activities (`partner_shared_interests`).
- Importance of physical attraction (`partner_attraction_importance`; keep outside profile fit score).
- Similar preference for planning versus spontaneity (`partner_planning_style`).
- Respect for the user's need for independence (`partner_independence_respect`).

For each relevant quality, collect:

1. Importance: 1–5.
2. Flexibility: essential / strong preference / nice to have / no preference.
3. Optional explanation or acceptable range if the feature needs it.

The importance rating and non-negotiable status are separate. A feature can be very important but flexible, or explicitly non-negotiable.

## 5.9 Module 8 — Deal-breakers and trade-offs

- DB01: Which differences would make you unwilling to pursue a serious relationship?
- DB02: Are there any preferences the system should never compromise on?
- DB03: When two potential partners meet most of your requirements, which qualities would help you choose between them?

Trade-off examples: shared interests versus communication; shared social habits versus complementary social habits; career ambition versus more time together; familiar routines versus new experiences.

Use trade-offs sparingly. They help prioritize preferences when users rate almost every positive quality as important.

## 5.10 Module 9 — Post-match feedback

Collect these events only when relevant and with appropriate transparency/consent:

- FB01: Did you find this recommendation relevant?
- FB02: Did you choose to express interest?
- FB03: Was that interest reciprocated?
- FB04: Did a conversation take place?
- FB05: Did the conversation feel comfortable and engaging?
- FB06: Would you like to interact with this person again?
- FB07: Did you discover an important incompatibility?
- FB08: After meeting, would you voluntarily describe the experience as positive?

These are separate labels for different stages. Do not combine them into one generic “successful match” label. Do not use private message contents as model training data by default.

---

# 6. Database design

The agreed approach is relational: store the questionnaire once, and store each user's answer as a separate row. **Do not create a separate question table for every user and do not put all answers into a multivalued cell.**

## 6.1 Core tables

| Table | Responsibility |
|---|---|
| `users` | User/account identity and core profile reference |
| `questions` | One row per question definition, including key, module, prompt, type, feature key and version |
| `question_options` | Available answer options for single- and multi-choice questions |
| `user_answers` | One row per user per question response/status |
| `user_answer_options` | One row per selected option for multi-select or option-based answers |
| `user_question_exposures` (recommended) | Optional record of whether/when a question was shown, useful for distinguishing not-shown from shown-but-skipped |
| `scoring_model_versions` | Version and goal of a scoring model |
| `scoring_category_config` | Category weights per model version |
| `scoring_feature_config` | Feature-to-category mapping, comparison method, candidate field, importance and missing-data policy |
| `scoring_compatibility_rules` | Versioned categorical matrices and other rule parameters |
| `user_match_scores` | Pairwise score, directional scores, coverage, reason codes, model version and calculation timestamp |

## 6.2 Example questionnaire tables

`questions`:

| question_id | question_key | prompt | answer_type |
|---:|---|---|---|
| 101 | INT05 | Do you want children in the future? | single_choice |
| 102 | LIFE01 | How do you prefer to spend weekends? | multi_choice |
| 103 | PER07 | I gain energy from spending time with groups of people. | scale |

`question_options` for question 101:

| option_id | question_id | option_value |
|---:|---:|---|
| 1 | 101 | yes |
| 2 | 101 | no |
| 3 | 101 | unsure |
| 4 | 101 | prefer_not_to_answer |

`user_answers`:

| user_id | question_id | response_status | numeric_value |
|---:|---:|---|---:|
| 501 | 101 | answered | NULL |
| 501 | 102 | answered | NULL |
| 501 | 103 | answered | 4 |
| 502 | 101 | skipped | NULL |

`user_answer_options`:

| user_id | question_id | option_id |
|---:|---:|---:|
| 501 | 101 | 1 |
| 501 | 102 | 10 |
| 501 | 102 | 12 |

This means User 501 selected “yes” for children, selected two weekend activities, and rated the personality item as 4. User 502 skipped the children question.

In a normalized physical schema, `user_answer_options` should reference `user_answer_id` (the primary key of `user_answers`) and `option_id`; the simplified table above is for readability.

## 6.3 Answer states: keep them distinct

A clean database convention is:

- `answered`: user provided an answer; the value may be yes/no/unsure/no_preference or another option.
- `skipped`: question was shown but not answered.
- `prefer_not_to_answer`: user deliberately declined to answer.
- Not shown: no answer row; use exposure tracking if you need to distinguish “not shown” from “not yet completed.”

“Unsure” and “no preference” are usually semantic answer values/options, not the same thing as a missing response. The existing Python V1 code models them as `AnswerStatus` enum values; a database adapter can map the database representation into that code contract, or the code can later be refactored to separate response status from answer value.

**Do not collapse these cases:**

| Case | Meaning | Matching implication |
|---|---|---|
| Explicit yes | Known preference/position | Evaluate normally |
| Explicit no | Known preference/position | Evaluate normally |
| Unsure | User's actual uncertainty | Use a feature-specific uncertainty rule or request clarification |
| No preference | User says the feature should not influence matching | Zero preference weight |
| Skipped | No answer supplied | Unknown; do not score as mismatch |
| Prefer not to answer | User declines disclosure | Do not infer; don't score as mismatch |
| Not shown | User has not seen the question | Not an answer; possibly track exposure |

For numeric scales, `1` is a real answer, not missing. Use null/absence plus an explicit response status for missing data.

## 6.4 Important database constraints and versioning

Recommended constraints:

- Foreign keys from answer rows to users and questions.
- Foreign keys from selected options to the question's allowed options.
- Unique current answer per `(user_id, question_id, question_version)` or a separate answer-history table.
- A composite key/unique constraint preventing duplicate selection of the same option for one answer.
- Validate that a selected option belongs to the question being answered.
- Validate numeric values against the question's configured range.
- Version question wording/options. Do not silently change the meaning of historical answers when a question is edited.
- Version scoring rules independently from question versions.

---

# 7. Scoring specification

## 7.1 Inputs for one user

For user A, keep these separate:

- `attributes`: A's own profile answers/attributes (for example relationship goal, children preference, communication pattern, offered support modes, interests).
- `preferences`: what A wants in a partner, including target value, importance and whether the feature is non-negotiable.

When evaluating A → B, compare A's partner preference against B's corresponding candidate attribute. Then evaluate B → A separately.

## 7.2 Step 1: Eligibility filtering

Eligibility is a gate, not a weighted score.

Check:

- Both accounts are active.
- Users have not blocked each other.
- Each user's age falls within the other's permitted age range.
- Each person's explicitly stated dating preferences include the other.
- Both users' distance constraints are met, when distance is supplied.
- Explicit non-negotiable requirements are satisfied.

Return statuses such as:

- `eligible`
- `not_eligible`
- `needs_information`

If a user has a strict distance limit but distance is unknown, the pair should be `needs_information`, not silently accepted.

The engine must not invent deal-breakers. For example, wanting children versus being unsure is not automatically the same as wanting children versus not wanting children. Whether an uncertain answer is allowed depends on each user's stated flexibility.

## 7.3 Step 2: Feature compatibility

For each active preference of A, calculate a feature score against B:

`f_Ak(B) ∈ [0, 1]`

- `1.0`: full fit under the feature rule.
- `0.0`: complete mismatch under the feature rule.
- Between 0 and 1: partial fit, only where that feature's defined rule supports it.
- `None`/not evaluable: missing candidate information or undefined comparison; do not convert to zero.

Do not use one generic distance formula for all answer types. The V1 methods are:

1. **Matrix:** explicit compatibility lookup for categorical values.
2. **Ordinal:** normalized distance between ordered options.
3. **Numeric:** normalized numeric difference on a defined scale.
4. **Jaccard:** overlap of multi-select sets.
5. **Exact:** 1 for equality and 0 otherwise (only for features where exact equality is meaningful).

### Matrix examples

Marriage and children use the following provisional matrix:

| A's preference / B's answer | Yes | No | Unsure |
|---|---:|---:|---:|
| Yes | 1.0 | 0.0 | 0.5 |
| No | 0.0 | 1.0 | 0.5 |
| Unsure | 0.5 | 0.5 | 0.6 |

Relationship-goal matrix currently configured in code:

| A / B | Marriage-oriented | Serious long-term | Open to long-term | Unsure |
|---|---:|---:|---:|---:|
| Marriage-oriented | 1.00 | 0.85 | 0.65 | 0.40 |
| Serious long-term | 0.85 | 1.00 | 0.85 | 0.50 |
| Open to long-term | 0.65 | 0.85 | 0.90 | 0.50 |
| Unsure | 0.40 | 0.50 | 0.50 | 0.60 |

These values are proposed product rules, not empirically estimated probabilities. They should be reviewed with product research and user feedback. A non-negotiable mismatch is handled separately by the hard-constraint logic.

### Ordinal example

For four ordered categories, such as `quiet`, `mixed`, `social`, `very_social`:

`f(A,B) = 1 - abs(index(A) - index(B)) / (number_of_levels - 1)`

This assumes that order is meaningful and the gaps are treated as equal for a first approximation. It is not suitable for arbitrary unordered categories.

### Numeric example

For a common 1–5 scale:

`f(A,B) = max(0, 1 - abs(A - B) / 4)`

Only compare values if both questions measure the same construct in the same direction. For target ranges or minimum thresholds, define a range/threshold rule instead.

### Shared interests (Jaccard)

`J(A,B) = |A ∩ B| / |A ∪ B|`

If both sets are empty, the result is undefined, not zero. The user must also say shared hobbies matter for this factor to carry weight.

### Emotional support and affection

Compare A's preferred receiving modes with B's offered modes; then reverse for B → A. A multi-select overlap is a possible baseline, but a future version may need an expert-reviewed compatibility matrix because two differently worded options may be compatible even when they are not identical.

## 7.4 Step 3: Importance weights

The initial conversion from a 1–5 importance rating to a 0–1 multiplier is:

| Importance | Multiplier |
|---:|---:|
| 1 | 0.2 |
| 2 | 0.4 |
| 3 | 0.6 |
| 4 | 0.8 |
| 5 | 1.0 |
| No preference | 0.0 |

This is a simple engineering convention. A non-negotiable requirement is separate from the importance multiplier and is evaluated by the constraint layer.

A question can be rated 5 (very important) but flexible. Another can be lower importance but marked as a specific non-negotiable requirement. Preserve both fields.

## 7.5 Step 4: Category weights

The latest proposed V1 weights are:

| Category | Weight |
|---|---:|
| Relationship intentions | 20% |
| Future plans and family | 25% |
| Values and partnership expectations | 20% |
| Communication and conflict | 20% |
| Lifestyle | 10% |
| Shared interests | 5% |
| **Total** | **100%** |

These are the latest product assumptions and supersede earlier illustrative weight tables discussed during brainstorming. They are not scientific constants. Keep them configurable and evaluate alternative weight sets.

Big Five personality similarity, self-rated kindness/honesty/trustworthiness, and photo-based attractiveness are deliberately assigned zero weight in the initial profile-fit score. Physical attraction can be represented by the user's own interaction choice as a separate behavioral signal.

## 7.6 Step 5: Directional score

For one category `g`, A's category score against B is the importance-weighted average across evaluable preferences in that category:

`C_(A→B,g) = Σ(importance_i × feature_fit_i) / Σ(importance_i)`

Only evaluable preferences are included in this category-score denominator. Missing candidate data is not a zero score.

Then combine the categories for which A has active, evaluable preferences:

`S_(A→B) = 100 × Σ(category_weight_g × C_(A→B,g)) / Σ(category_weight_g)`

The category weights are renormalized over the relevant categories for that directional calculation. The same computation is performed in the other direction for `S_(B→A)`.

This is a profile-fit ranking score, not an attraction probability.

## 7.7 Step 6: Evidence coverage

Coverage is reported separately from the compatibility score.

For each category:

`category_coverage_g = evaluable_active_preference_weight_g / total_active_preference_weight_g`

Overall directional coverage is a category-weighted average of category coverage across categories in which the user has active preferences.

This means:

- If A has no preference for shared hobbies, shared hobbies do not reduce A's coverage.
- If A has an active preference but B has not answered the corresponding attribute, the feature is unresolved and reduces coverage.
- If A skipped their own partner-preference question, that preference is not active in the current code; questionnaire completion should be measured separately.

Coverage is not the same as how many total questions the user answered.

Initial operational thresholds in code:

| Minimum directional coverage | Evidence status | Recommendation behavior |
|---:|---|---|
| ≥ 0.70 | `sufficient` | May be normally ranked |
| ≥ 0.40 and < 0.70 | `provisional` | Score is returned, but do not include in normal recommendations by default |
| < 0.40 | `insufficient_information` | Do not normally recommend |

These thresholds are product assumptions, not research findings. The engine currently marks `recommendation_eligible = true` only when evidence is `sufficient`.

## 7.8 Step 7: Hard constraints

Hard constraints override numerical scores.

In current V1 code:

- A clear matrix score of `0.0` for a non-negotiable preference excludes the pair.
- Missing, private, or partially/uncertain evaluated information for a non-negotiable preference returns `needs_information`.
- A non-negotiable preference using a non-matrix method currently needs a dedicated explicit rule; the engine does not guess.

This is intentionally conservative. A 95/100 result must not override a confirmed fundamental disagreement.

## 7.9 Step 8: Mutual score

The pair-level mutual profile-fit score uses a geometric mean:

`M(A,B) = sqrt(S_(A→B) × S_(B→A))`

Example:

- A → B = 90.
- B → A = 40.
- Mutual score = `sqrt(90 × 40) = 60`.

This penalizes a strongly one-sided profile fit compared with a pair where both directions are reasonably high. It is an engineering ranking choice, not a scientifically validated formula for romantic success.

## 7.10 Important implementation detail: the written formula versus current code

An earlier conceptual suggestion discussed shrinking a score toward 50 based on coverage. That adjustment is **not implemented in the current Python V1 engine**.

The current code:

- Calculates category scores from evaluable features.
- Renormalizes configured category weights across categories that have an evaluable score.
- Calculates coverage separately.
- Returns the score together with the coverage/evidence status.
- Sets recommendation eligibility only when coverage is sufficient.

This is the behavior to treat as the current code contract. Do not assume the score has been coverage-adjusted toward 50. If we decide to add such an adjustment later, it must be implemented, tested, versioned, and clearly documented as a product heuristic.

---

# 8. Initial scoring configuration

The model configuration should be stored separately from user answers so it can be changed and versioned without rewriting historical answers.

Example configuration:

```json
{
  "model_version": "1.0.0",
  "goal": "serious_long_term",
  "category_weights": {
    "relationship_intentions": 20,
    "future_plans_family": 25,
    "values_partnership": 20,
    "communication_conflict": 20,
    "lifestyle": 10,
    "shared_interests": 5
  },
  "importance_mapping": {
    "1": 0.2,
    "2": 0.4,
    "3": 0.6,
    "4": 0.8,
    "5": 1.0
  },
  "coverage_thresholds": {
    "standard": 0.70,
    "provisional": 0.40
  },
  "personality_similarity_weight": 0,
  "physical_attraction_weight": 0,
  "missing_answer_policy": "exclude_from_score_reduce_coverage",
  "mutual_scoring_method": "geometric_mean"
}
```

The configuration also needs feature-level definitions: `feature_key`, `category`, `scoring_method`, `candidate_attribute_key`, categorical matrix or scale parameters, importance field, hard-constraint support, and missing-answer policy.

---

# 9. Recommendation and ranking after pair scoring

Pair scoring and recommendation allocation are separate jobs.

1. Retrieve eligible candidate pairs.
2. Apply hard filters.
3. Calculate both directional scores.
4. Calculate mutual profile fit and coverage.
5. Exclude low-evidence/blocked/ineligible pairs from normal recommendation lists.
6. Rank remaining candidates for each user.
7. Allocate exposure so the same small group of profiles does not receive a disproportionate share of all recommendations.
8. Record what was actually shown; exposure is necessary to interpret later likes and passes.

Do not add a person's raw popularity to the pair compatibility score. A popular user is not automatically a compatible user for A.

Recommendation allocation can later consider exposure counts, candidate capacity/availability, response likelihood, and matching-market constraints. The two-sided matching field experiment cited above shows why recommendation coverage and concentration should be measured, not just click/like prediction.

---

# 10. Evaluation plan

A scoring formula is not validated just because it produces plausible numbers. It must be tested against user outcomes.

## 10.1 Separate labels by stage

| Outcome | What it measures | Is it evidence of long-term relationship success? |
|---|---|---|
| Profile viewed | Exposure/attention | No |
| Like sent | One-sided stated interest | No |
| Mutual likes | Reciprocal initial interest | No |
| Conversation started | Initial engagement | No |
| Conversation continues | Engagement over time | Not by itself |
| Both users want to meet | Mutual intention to meet | No; still early-stage |
| Voluntary post-date feedback | Reported experience | A useful intermediate outcome |
| Continued relationship interest | Continued interest | More relevant, but not the same as satisfaction |
| Repeated relationship satisfaction measures | Self-reported relationship quality over time | A more relevant long-term outcome, subject to follow-up and response bias |

## 10.2 Metrics to track

- Recommendation coverage: proportion of eligible users receiving recommendations.
- Recommendation concentration: how many recommendations are received by each user; examine distribution and Gini/inequality measures.
- Like rate: likes per profile impression.
- Reciprocal-like rate: reciprocated likes per received like or another clearly defined denominator.
- Mutual-match rate: mutual likes per eligible recommendation pair.
- Conversation-start rate.
- Conversation continuation rate.
- Both-want-to-meet rate, if collected.
- Voluntary post-date satisfaction.
- User-reported recommendation relevance.
- Calibration for any model that outputs probabilities.
- Fairness/coverage audits across appropriate user groups, with privacy-safe handling of sensitive data.

Do not optimize only for swipes, messages, or time in app. More engagement is not necessarily better relationship outcomes.

## 10.3 Testing methodology

- Use synthetic profiles for deterministic unit tests and edge cases.
- Once real data exists, split training and evaluation by time, not only randomly, to reduce leakage from future interactions.
- Record impressions/exposure so a “no like” is not confused with a user never seeing the profile.
- Use carefully controlled experiments when ethically and operationally appropriate.
- Evaluate recommendation quality for both sides.
- For long-term claims, use voluntary follow-ups over defined time periods and report attrition/non-response.

---

# 11. Privacy, fairness, and user trust

Dating profiles can contain sensitive personal information. The system should:

- Collect only information necessary for the declared matching purposes.
- Explain why sensitive or optional questions are asked.
- Allow users to skip or decline sensitive questions without inferring an answer.
- Limit employee/system access to intimate profile data.
- Protect data at rest and in transit, define retention periods, and support account/data deletion according to applicable law and policy.
- Avoid inferring sensitive traits from photos, names, location patterns, or unrelated answers.
- Avoid using private chat content for model training by default.
- Explain major recommendation reasons without exposing another user's private answers.
- Audit for feedback loops and recommendation concentration.
- Make clear that the score is a ranking aid, not a judgement of a person's worth.

---

# 12. The initial Python implementation (V1)

The project currently contains a framework- and database-independent Python reference implementation.

## 12.1 Files

| File | Purpose |
|---|---|
| `matchmaking_engine.py` | Data classes, feature rules, eligibility, hard-preference checks, directional scoring, evidence coverage and mutual score |
| `test_matchmaking_engine.py` | Unit tests for representative behaviors |
| `sample_result.json` | Example output |
| `README.md` | Run instructions and integration notes |
| `research.md` | This project research and specification document |

## 12.2 Current implemented feature rules

The current `FEATURE_RULES` dictionary contains these nine feature rules:

1. `relationship_goal` — categorical matrix.
2. `marriage_preference` — categorical matrix.
3. `children_preference` — categorical matrix.
4. `family_involvement` — ordinal comparison.
5. `communication_frequency` — ordinal comparison.
6. `social_style` — ordinal comparison.
7. `shared_hobbies` — Jaccard overlap.
8. `preferred_support_modes` — Jaccard overlap against candidate `offered_support_modes`.
9. `preferred_affection_modes` — Jaccard overlap against candidate `expressed_affection_modes`.

**Important:** This is only a representative subset. The complete questionnaire fields and every proposed compatibility rule are not yet implemented. Values, finance, household responsibilities, relocation, career balance, several conflict/communication features, and partner-quality preferences still need final feature definitions and rules.

## 12.3 Current data contracts

`UserProfile` currently contains:

- `user_id`
- `age`
- `gender`
- `interested_in_genders`
- `min_preferred_age`
- `max_preferred_age`
- `attributes` (candidate-side user facts/preferences)
- `preferences` (what this user wants in a partner)
- `max_distance_km`
- `blocked_user_ids`
- `active`

`PreferenceAnswer` currently contains:

- `feature_key`
- `status`
- `value`
- `importance` from 0 to 5
- `non_negotiable`

The current enum contains `ANSWERED`, `UNSURE`, `SKIPPED`, `NO_PREFERENCE`, and `PREFER_NOT_TO_ANSWER`.

The current `FeatureRule` contains:

- `feature_key`
- `category`
- comparison `method`
- `candidate_attribute_key`
- optional categorical `matrix`
- optional `ordered_values`
- optional numeric scale bounds

## 12.4 Current eligibility behavior

The engine currently checks:

- Active status.
- Mutual block status.
- Both age-range directions.
- Both users' gender/dating-preference directions (including a wildcard option).
- Both distance limits when distance is supplied.
- Returns `needs_information` when a strict distance constraint exists but distance is unavailable.

## 12.5 Current missing-data behavior

- Skipped and prefer-not-to-answer preferences contribute no active weight.
- No preference contributes zero weight.
- Missing candidate attributes are unresolved and reduce evidence coverage for an active preference.
- `UNSURE` can be evaluated using a matrix row if configured.
- A non-negotiable categorical score of 0 is a conflict.
- A non-negotiable partial/uncertain or unavailable value currently returns `needs_information`.
- Non-matrix hard constraints need dedicated explicit rules and are not guessed.

The database representation and Python enum should be aligned deliberately when the repository is integrated with PostgreSQL.

## 12.6 Current output

The `score_pair()` function returns:

- User IDs and model version.
- Eligibility status and reason codes.
- A → B directional score and coverage.
- B → A directional score and coverage.
- Category scores and category coverage.
- Evaluated and unresolved feature keys.
- Mutual Profile Fit score.
- Evidence status (`sufficient`, `provisional`, or `insufficient_information`).
- `recommendation_eligible` flag.

The function is deterministic for a fixed configuration and fixed profile inputs. Database access, candidate retrieval, recommendation allocation, and feedback-event pipelines are intentionally outside this scoring module.

## 12.7 Test status verified while preparing this document

The test command was run in `/mnt/data/matchmaking_v1`:

```bash
python -m unittest -v
```

**Result: 8 tests passed.** Current tests cover:

1. Smoke test returns a mutual score.
2. Non-negotiable children conflict excludes the pair.
3. Missing candidate data reduces coverage rather than being scored as zero.
4. No-preference answer contributes no score.
5. Age eligibility is mutual.
6. Missing distance with a distance limit returns needs-information.
7. A blocked pair is excluded.
8. Unsure is not treated as an unanswered question.

This verifies only these implemented behaviors; it does not validate the psychological assumptions, score weights, or real-world matchmaking quality.

## 12.8 Current sample result

The current sample profiles (user IDs `501` and `620`) produce:

- A → B: 81.21
- B → A: 81.21
- Mutual Profile Fit: 81.21
- Coverage in both directions: 100%
- Evidence status: `sufficient`
- Recommendation eligible: `true`

This is a deterministic synthetic smoke-test example. It is not evidence that the score predicts a successful relationship.

---

# 13. What remains before a production V1

The project is not production-complete. Recommended order:

## Phase 1 — Finish feature definitions

- Add partner-side questions for support, affection, conflict, family/finance and household expectations.
- Confirm exactly which candidate attribute maps to each partner preference.
- Define allowed values and compatibility matrices for every categorical feature.
- Decide which features can be hard constraints and what “non-negotiable” means for each.
- Decide whether a feature measures the user's behavior, preference, or partner expectation.
- Remove ambiguous or duplicated questions.

## Phase 2 — Complete and validate the scoring configuration

- Implement all approved V1 feature rules.
- Review the numerical matrix values with product research.
- Test no-preference, skipped, private, unsure, unknown, and conflicting hard requirements.
- Add tests for asymmetric directional scores, category normalization, and evidence coverage.
- Keep score weights and thresholds versioned and configurable.

## Phase 3 — Integrate PostgreSQL

- Create migrations for users, questions, options, answers, selected options, exposures, scoring configuration and match results.
- Build a repository/adapter that converts database rows into `UserProfile` and `PreferenceAnswer` objects.
- Add validation so users cannot answer a retired or mismatched question option.
- Version questionnaire and scoring configuration.

## Phase 4 — Candidate generation and recommendation allocation

- Retrieve candidate pool by eligibility.
- Avoid evaluating every possible pair if the user base grows; use database filtering and efficient candidate generation.
- Calculate pair scores for eligible candidates.
- Rank using mutual profile fit, evidence status, and policy constraints.
- Track impressions and control recommendation concentration.
- Avoid repeatedly showing unavailable, blocked, already-passed or already-matched profiles according to product rules.

## Phase 5 — Feedback and measurement

- Record impressions, likes, passes, reciprocal likes, conversation starts, and voluntary later feedback as separate events.
- Keep event timestamps and model version.
- Measure recommendation coverage and outcome rates.
- Consider an ML model only after there is sufficient, representative, consented data and well-defined labels.

---

# 14. Future machine-learning path

Rule-based does not mean machine learning is rejected. The rule-based engine is the baseline and safety/control layer.

Possible progression:

1. **Rule-based baseline:** Explicit preferences, constraints and transparent scoring.
2. **Behavioral analytics:** Understand which recommendations users view, like, pass, reciprocate and report as useful.
3. **Directional interest prediction:** Estimate P(A likes B) and P(B likes A) separately from pair/profile features and observed histories.
4. **Hybrid reciprocal recommender:** Combine profile-based cold-start recommendations with interaction-history patterns, inspired by work such as CCR.
5. **Allocation/matching layer:** Consider both-sided interest and exposure/capacity constraints, informed by two-sided matching research.
6. **Long-term outcome research:** Only attempt to predict satisfaction or continuation after collecting appropriate voluntary longitudinal outcomes. Do not use likes as a proxy for long-term success.

Use temporal holdouts, calibration, exposure-aware evaluation, and group/coverage audits. Be cautious about feedback loops: users can only respond to candidates they were shown, so exposure changes the data the model learns from.

---

# 15. Final decisions log

| Decision | Current position | Reason |
|---|---|---|
| Initial product focus | Serious/long-term first | Clearer objective and questionnaire; casual objective can be added later |
| Initial algorithm | Rule-based | No platform interaction/outcome data yet; transparent baseline |
| Matching direction | Reciprocal | Both users' preferences matter |
| User preference vs own traits | Stored separately | Being a trait does not imply wanting the same trait in a partner |
| Personality similarity | Not scored in V1 | Evidence does not support a universal similarity bonus for relationship satisfaction |
| Self-rated virtues | Not treated as verified compatibility | Self-report is not behavioral verification |
| Hard constraints | Separate from weighted score | Essential requirements must not be compensated for by unrelated high scores |
| Missing answers | Unknown, not mismatch | Avoid inventing preferences or candidate attributes |
| No preference | Zero preference weight | User explicitly says the factor should not affect ranking |
| Mutual score | Geometric mean of directional scores | Simple baseline that penalizes one-sided profile fit |
| Coverage | Report separately | A high score on limited evidence should not look equally strong |
| Category weights | 20/25/20/20/10/5 | Initial product hypothesis, configurable and testable |
| Numerical score meaning | Profile-fit ranking signal | Not a chance of attraction or relationship success |
| Casual dating | Later, separate objective/config | Different product objective should not silently alter long-term matching |

---

# 16. Research references

1. Joel, S., Eastwick, P. W., & Finkel, E. J. (2017). *Is Romantic Desire Predictable? Machine Learning Applied to Initial Romantic Attraction.* Psychological Science, 28(10), 1478–1489. https://doi.org/10.1177/0956797617714580
2. Levy, J., Markell, D., & Cerf, M. (2019). *Polar Similars: Using Massive Mobile Dating Data to Predict Synchronization and Similarity in Dating Preferences.* Frontiers in Psychology, 10, 2010. https://doi.org/10.3389/fpsyg.2019.02010
3. Weidmann, R., Purol, M. F., Alabdullah, A., Ryan, S. M., Wright, E. G., Oh, J., & Chopik, W. J. (2023). *Trait and facet personality similarity and relationship and life satisfaction in romantic couples.* Journal of Research in Personality, 104, 104378. https://doi.org/10.1016/j.jrp.2023.104378
4. Eastwick, P. W., Sparks, J., Finkel, E. J., et al. (2025). *A worldwide test of the predictive validity of ideal partner preference matching.* Journal of Personality and Social Psychology, 128(1), 123–146. https://doi.org/10.1037/pspp0000524
5. Zhao, A. A. Z., Sidari, M. J., Lee, A. J., & Zietsch, B. P. (2025 issue; first online 2024). *Speed-dating and simulation data explain the discrepancy between stated and revealed mate preferences.* European Journal of Personality. https://doi.org/10.1177/08902070241286254
6. Chen, K.-M., Hsieh, Y.-W., & Lin, M.-J. (2023). *Reducing Recommendation Inequality via Two-Sided Matching: A Field Experiment of Online Dating.* International Economic Review, 64(3), 1201–1221. https://doi.org/10.1111/iere.12631
7. Akehurst, J., Koprinska, I., Yacef, K., Pizzato, L. A. S., Kay, J., & Rej, T. (2011). *CCR — A Content-Collaborative Reciprocal Recommender for Online Dating.* Proceedings of IJCAI, 2199–2203. https://doi.org/10.5591/978-1-57735-516-8/IJCAI11-367
8. Soto, C. J., & John, O. P. (2017). *The Next Big Five Inventory (BFI-2): Developing and Assessing a Hierarchical Model With 15 Facets to Enhance Bandwidth, Fidelity, and Predictive Power.* Journal of Personality and Social Psychology, 113(1), 117–143. https://doi.org/10.1037/pspp0000096
9. *Relationship satisfaction and The Big Five – Utilizing longitudinal data covering 9 years.* (2025 issue). Personality and Individual Differences, 233, 112887. https://doi.org/10.1016/j.paid.2024.112887
10. Bühler, J. L., & Orth, U. (2022). *Rank-order stability of relationship satisfaction: A meta-analysis of longitudinal studies.* Psychological Science, 123(5), 1138–1165. https://doi.org/10.1037/pspp0000430

---

## Closing note

The safest and most useful interpretation of this project is: **a research-informed reciprocal recommendation system that organizes stated preferences and observed interactions—not a machine that can scientifically certify two people as soulmates.**

The quality of the final product will depend less on making the formula complicated and more on asking meaningful questions, treating answers honestly, collecting the right outcome data, protecting users, and validating every scoring assumption against the people who actually use the app.

---

# 17. V2 implementation addendum (31 October 2026)

The project now contains a separate `matchmaking_engine_v2.py`; the original `matchmaking_engine.py` and its tests remain as the V1 baseline.

## Implemented changes

- Importance weighting now uses the configured power law `(importance / 5) ** 1.8` (with 0 mapped to 0). This is a tunable engineering hypothesis, not a coefficient established by Prospect Theory.
- Missing candidate attributes and invalid feature values are not assigned a compatibility score of zero. They are excluded from the evaluated score and reduce evidence coverage. The explicit answer `unsure` remains scoreable in categorical matrices; it is not conflated with missing information.
- Deal-breakers are explicit. A non-negotiable answer generates an automatic exclusion only when the feature's rule defines explicit conflicting candidate values. Direct user-defined deal-breakers can specify disallowed categorical values or numeric thresholds. Missing/unsure candidate values are advisory unless the user explicitly lists them as disallowed.
- Shared interests and multi-select preferences use the exponential saturation function `1 - exp(-lambda * number_of_shared_items)`, rather than Jaccard. This intentionally avoids penalizing users for maintaining many independent interests, but lambda requires empirical calibration.
- Social-style complementarity is implemented as an optional pair-level matrix using the requester's own social-style attribute and the candidate's own attribute. The matrix is explicitly experimental; it must not be described as a universal rule that introverts should date extroverts.
- The previously empty `values_partnership` category now includes financial style, independence balance, household division, and career/relationship priority.
- Compatibility is calculated in both directions and combined through a geometric mean. The mutual score is a profile-fit ranking signal, not a probability.
- Distance can be strict or flexible. Flexible mode keeps the pair within a configured hard cap and applies a half-Gaussian multiplier beyond the preferred radius.
- An optional Calibration Deck callback can adjust the final ranking score by at most ±15%. It is invoked only after eligibility and cannot revive an excluded pair. Actual platform event ingestion/model training is not included.
- A per-requester `rank_candidates()` helper sorts eligible, sufficiently evidenced candidates.

## Verification

The V2 implementation currently has 36 scoring-engine unit tests. The current combined project test suite has 57 passing tests (36 V2 engine, 16 questionnaire/catalogue and repository-adapter contract, and 5 service tests). A deterministic data generator creates 30 synthetic profiles and a demo ranks eligible candidates for one synthetic requester. The tests cover directional scoring, normalization, missing data, unsure answers, explicit deal-breakers, values features, overlap saturation, strict/flexible distance, bounded calibration, and candidate ranking.

## Still not complete

The engine is still a pure Python module. The synthetic profiles are software fixtures only; they are not real-user evidence and cannot validate relationship-science claims. It is not connected to PostgreSQL/MongoDB, the live questionnaire, SparkDuo's Calibration Deck, a global two-sided allocation system, or a production event/analytics pipeline. The complete active questionnaire feature catalog must be mapped to `FEATURE_RULES`; V2 deliberately raises an error for any active preference without a configured rule.

The exact category weights, feature matrices, overlap lambda, social-style matrix, distance decay parameters, coverage thresholds, and calibration limit are provisional product parameters. They require validation on the application's own consented and representative user data. Do not market the score as a scientifically validated compatibility percentage or a prediction of relationship success.

---

# 18. Questionnaire and PostgreSQL integration addendum (1 November 2026)

The project has advanced from a database-independent scoring engine to a local integration prototype. The new files are documented in `POSTGRES_INTEGRATION.md`.

## 18.1 Questionnaire catalogue mapped to V2

`questionnaire_catalog_v2.json` contains 49 versioned questions:

- 17 self-attribute questions. Their answers populate `UserProfile.attributes` and describe the user's own goals, preferences or ways of behaving.
- 17 partner-preference questions. Their answers populate `UserProfile.preferences`, including importance and non-negotiable information. These keys map one-to-one to the 17 active V2 `FEATURE_RULES` entries.
- 15 exploratory Big Five-style self-report items. They are persisted but deliberately excluded from V2 scoring; they are not presented as a validated psychological test.

This is the feature-mapped V2 questionnaire catalogue, not every question considered in the broader discovery questionnaire. Age, gender, dating preferences, age range and location are stored in `matchmaking.profiles`. Additional factors should not enter the V2 score until there is a defined candidate attribute, partner-preference question, comparison rule and test coverage.

## 18.2 Why self-attributes and partner preferences are separate

For a pair A and B, `A → B` compares A's desired partner feature against B's self-reported attribute. `B → A` is evaluated independently. Examples:

- A's partner communication preference is compared with B's communication attribute.
- A's preferred support modes are compared with B's offered support modes.
- A's preferred affection modes are compared with B's expressed affection modes.
- Social-style pairing uses both users' self-reported `social_style` attributes via the experimental `social_style_pair_fit` rule.

This avoids treating a person's own characteristic as proof that they prefer the same characteristic in a partner.

## 18.3 PostgreSQL schema

The migration `migrations/001_matchmaking_schema.sql` creates an isolated `matchmaking` schema. The main tables are:

- `profiles`: profile/eligibility fields and private matching coordinates, keyed by a stringified host-application user ID.
- `questions` and `question_options`: versioned questionnaire content and allowed options.
- `user_answers` and `user_answer_options`: one current answer row per user/question version, with normalized multi-select rows.
- `user_dealbreakers` and `user_blocks`: explicit exclusion conditions and blocks.
- `scoring_model_versions`: model version, category weights and scoring parameters.
- `user_match_scores`: canonical pair key, model version, score fields and complete JSON result.
- `match_events`: impressions and interaction outcome events without private chat contents.

`user_id` is `TEXT` to bridge to the host application's user identifier without assuming or replacing the app's existing authentication schema.

## 18.4 Answer-state mapping

The persisted statuses are distinct: `answered`, `unsure`, `no_preference`, `skipped`, and `prefer_not_to_answer`. A missing row means no answer was stored. `unsure` is explicit and is scored only where a feature matrix defines an uncertainty value; otherwise the feature is left unresolved and reduces evidence coverage. `no_preference` contributes zero preference weight. Skipped and declined answers are not treated as negative values.

Multi-select answers are stored in `user_answer_options`, not as comma-separated values. Importance is stored separately from the selected preference value. A non-negotiable flag is only accepted on question types configured to allow it; custom deal-breakers have a separate table.

## 18.5 Integration code

- `questionnaire_mapping.py` converts database rows into the V2 data contract.
- `postgres_repository.py` provides psycopg 3 operations for profiles, questionnaire writes/reads, candidate retrieval, deal-breakers, blocks, match-score persistence and interaction events.
- `seed_questionnaire.py` seeds questionnaire versions/options and scoring-model metadata.
- `matching_service.py` orchestrates requester profile loading, candidate retrieval, Haversine distance calculation, V2 ranking and persistence.
- `test_postgres_mapping.py` validates that all V2 scoring features have the required question/attribute mapping and tests answer-state conversion.
- `test_matching_service.py` validates distance and orchestration against a fake repository.

## 18.6 Current verification and limitations

The local Python suite now contains 57 passing tests. The catalogue consistency tests confirm that all 17 V2 scoring feature keys have partner-preference questions and every candidate-side attribute needed by the rules has a self-attribute question. The synthetic demo still uses 30 generated profiles and is a software demonstration only.

A PostgreSQL server and psycopg driver were not available in the build workspace. Therefore, the SQL migration, seed script and live SQL queries have not been executed against a real database here. They must be applied and smoke-tested on a disposable PostgreSQL development database before production deployment. The current candidate repository uses a bounded candidate set and N+1 profile loading; batch retrieval and geospatial indexing are follow-up performance work.

The Calibration Deck remains an extension hook, not a connected behavioral model. Global two-sided allocation, real-world outcome validation, fairness audits, privacy/retention workflows and production observability remain future tasks.
