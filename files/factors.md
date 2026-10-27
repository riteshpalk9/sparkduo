# SparkDuo Matching Factors (draft v0, to confirm)

What we compare between two people. Mode = how algorithm.md scores it. Weight: H (high), M (medium), L (low), all placeholders.
Tier = when it is asked (1 profile creation, 2 swipes, 3 daily prompt, 4 biweekly pulse).

## A. Hard filters (pair removed if mismatch) [CONFIRMED with user]
| Factor | Tier | Notes |
|---|---|---|
| Who they want to match with (gender preference) | 1 | D6, mutual |
| Age range, distance | 1 | |
| Optional user-set dealbreakers | 1 | Data-driven list, many options added later (user decision). Pilot ships a small set. |

### Relationship intent (decided)
- Options: **Serious relationship** / **Open to see where it goes**. No casual option (fits D4).
- Because there is no casual option, intent can no longer cause a hard mismatch. It becomes a **soft factor, mode SAME, weight H** using a pair table:
  - Serious + Serious = 1.0, Open + Open = 1.0, Serious + Open = 0.6 (placeholder).
- Rechecked in the Tier 4 pulse.

### Dealbreaker system (decided in principle)
- Dealbreakers are **data, not code**: each is a flagged question in the question bank, so more can be added later without changing the algorithm.
- Suggested cap: each user can mark at most 3 dealbreakers (placeholder). On one campus, too many dealbreakers shrink the pool to nothing.
- Religion importance moves here (optional dealbreaker list) instead of the values group.
- Starter candidates for later: smoking, drinking, diet, religion practice, and more.

## B. Values and life direction (mode SAME, weight H) [PROVISIONAL default, user had no preference]
| Factor | Answer format | Scoring | Tier |
|---|---|---|---|
| Main life priority | Pick top 2 of: career / family / creativity / adventure / stability | Overlap of the two picks | 1 |
| Ambition and career drive | 4-step scale (relaxed / balanced / driven / very driven) | Ordinal distance | 1 |
| Family closeness and expectations | 3-step scale (independent / balanced / very close) | Ordinal distance | 1 |
| Money attitude | 3-step scale (saver / balanced / spender) | Ordinal distance | 1 |
- Religion importance moved to optional dealbreakers (Group A).

## C. Lifestyle and energy (mode NEAR, weight M) [CONFIRMED with user]
| Factor | Answer format | Scoring | Tier |
|---|---|---|---|
| Weekend rhythm and social energy (merged) | 5-step scale quiet/low-key to out/social, plus early / flexible / night | NEAR, tolerance 1 step | 1, 3 |
| Planner vs spontaneous | 4-step scale | NEAR, tolerance 1 step | 1 |
| Texting and communication frequency | 4-step scale (rarely to constantly) | NEAR, tolerance 1 step | 1 |
- Activity/fitness level dropped from signup (interest tags cover it).

## D. Communication style (mode COMPLEMENT, weight M) [CONFIRMED with user]
Question: "When there's a disagreement, what do you usually do?" Options: Talk it out right away / Take some space, then talk / Let it pass and avoid it.
| Pair | Score (placeholder, tune with pilot data) |
|---|---|
| Talk + Talk | 1.0 |
| Space + Space | 0.9 |
| Talk + Space | 0.8 |
| Space + Avoid | 0.5 |
| Talk + Avoid | 0.4 |
| Avoid + Avoid | 0.3 |

## E. Interests (mode: overlap count, weight L) [CONFIRMED with user]
- Users pick 5-8 tags from a campus-friendly list (music, sports, books, films/series, fests/events, food, travel, gaming, art, tech, outdoors, fitness...).
- Score = shared tags, capped: 3 or more shared tags = full score. Not a gate.
- Also feeds chat icebreakers and the 3 date activities (D12). Tier 3 daily prompts can add finer interests over time.

## F. Attraction and taste [CONFIRMED, see D11] (separate signal, ranks the pairs, D5/D11)
| Factor | Tier |
|---|---|
| Vibe/style taste learned from sample-card then real-profile swipes | 2 |
| Actual likes/passes in classic deck | ongoing |

## G. Current state (Tier 4 biweekly pulse, not scored) [CONFIRMED with user]
1. "Are you actively looking right now?" Yes / Taking a break (break pauses the account, so nobody is matched with an inactive person).
2. "What are you looking for right now?" Serious relationship / Open to see where it goes (recheck of signup intent).
3. "How much time do you have in the next two weeks?" Plenty / Limited / Very busy (exams). Very busy can offer the "life happens" pause or fewer matches.

## H. Campus context [CONFIRMED, see D15] (filters, user-controlled)
- Don't-show-me list: contacts, department, hostel, exes (D15).

## Numeric weight scale (placeholders)
H = 3, M = 2, L = 1. Used as w_q in algorithm.md. Importance flag then doubles it per user (D10).

## Signup tally (Tier 1)
Preferences (who, age, distance) + 1 intent + 4 values + 3 lifestyle + 1 conflict style + interests (5-8 tags) + up to 3 optional dealbreakers = about 10 core questions, under 3 minutes.
Tier 3: one tap per day. Tier 4: 3 pulse questions.

**STATUS: all groups A-H confirmed or set to a provisional default (Group B).**

## Caveats
- Research tends to find similarity on values and goals matters more than complementarity, so B is high weight and D is only medium. We should test this, not assume it.
- Sensitive items (religion, politics, orientation) need explicit consent and can be optional. Politics is left out of v0.
- Keep the question count small: each added question costs sign-up completion.
- All weights are placeholders until pilot data.
