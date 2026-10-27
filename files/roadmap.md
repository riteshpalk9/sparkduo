# SparkDuo Feature List and Milestone Roadmap (draft v1)

Built from decisions D1-D20, `factors.md` and `algorithm.md`.
Size: S (days), M (1-2 weeks), L (several weeks). These are rough relative sizes, not estimates.
Priority: **Must** = needed for the pilot. **Nice** = pilot is possible without it. **Later** = after the pilot.

## 1. Feature list

### Accounts, safety, privacy
| ID | Feature | Priority | Ref |
|---|---|---|---|
| F1 | Campus email OTP signup | Must | D16 |
| F2 | Date of birth entry with hard 18+ gate | Must | D15, D16 |
| F3 | Profile creation (name, photos, bio, gender, who they want to match with, age range) | Must | D6 |
| F4 | Block, report, and private "don't show me to" list | Must | D15 |
| F5 | Consent notices, privacy policy, data export and delete | Must | D15 |
| F6 | Moderation/admin tool (review reports, remove users) | Must | D15 |
| F7 | Share-my-plan with a trusted contact, post-date safety check-in | Nice | D15 |
| F8 | Semester email re-verification | Nice | D16 |

### Questions and profiling
| ID | Feature | Priority | Ref |
|---|---|---|---|
| F9 | Question bank as data (mode, weight, tolerance, pair tables, dealbreaker flag) | Must | D9, factors.md |
| F10 | Tier 1 signup flow (about 10 core questions, up to 3 dealbreakers, importance flags capped at 5) | Must | D10 |
| F11 | Tier 2 calibration swipes on sample cards, taste vector learning | Must | D11 |
| F12 | Tier 3 daily prompt (skippable, resurfaces later) | Nice | tiers |
| F13 | Tier 4 biweekly pulse (3 questions, required to stay in Duo pool, "break" pauses account) | Must | factors.md G |

### Matching engine
| ID | Feature | Priority | Ref |
|---|---|---|---|
| F14 | Pool eligibility and hard filters | Must | algorithm 1-2 |
| F15 | Compatibility scoring (modes, importance, confidence shrinkage, gate) | Must | algorithm 3 |
| F16 | Attraction scoring and floor | Must | algorithm 4 |
| F17 | Pairing selection (max 2, fairness boost, no padding) plus random control arm | Must | algorithm 5-6, D17 |
| F18 | Cycle scheduler | Must | open |
| F19 | Decline and replacement logic | Must | D8 |
| F20 | Shared-trait summary ("why you matched", no raw answers) | Nice | D15 |

### Duo experience
| ID | Feature | Priority | Ref |
|---|---|---|---|
| F21 | Duo tab: 2 mutual matches, shared traits, status | Must | D7 |
| F22 | Duo-only focus mode (hides infinite deck) | Must | D1 |
| F23 | Notifications (new Duo, reminders) | Must | |
| F24 | 72h clock with reminders at 24h, 48h, 66h | Must | D14, D19 |
| F25 | "Fewer than 2 matches" honest messaging | Must | D6 |
| F26 | "Life happens" pause (one per cycle) | Nice | D14 |

### Chat and date
| ID | Feature | Priority | Ref |
|---|---|---|---|
| F27 | Text chat with icebreakers from shared interests | Must | |
| F28 | Chat lock at 72h without a plan, 24h recovery form, then expiry | Must | D19 |
| F29 | Date engine: 3 activities, blind ranking, tie-breaks, none-of-these retry, time slots | Must | D12 |
| F30 | Detect contact sharing (`contact_shared`, pattern only) | Must | D20 |
| F31 | Date-day logistics channel (2h before to 2h after) | Later | D19 |
| F32 | Block contact exchange until plan locked | Later | D20 |

### Classic deck
| ID | Feature | Priority | Ref |
|---|---|---|---|
| F33 | Swipe deck on real profiles (like / pass) | Must | D1 |
| F34 | Swipes update taste vector, direct likes override predictions | Must | D11 |

### Analytics
| ID | Feature | Priority | Ref |
|---|---|---|---|
| F35 | Event logging (full list in ideation.md section 9) | Must | D17 |
| F36 | Pilot dashboard: funnel, north star (plans locked per 100 Duo matches), control arm comparison | Must | D17, D18 |

## 2. Milestones

### M0: Paper test, no app (S)
**Goal:** check the idea and the questions cheaply before building anything.
- Steps: put the Tier 1 questions in a form; recruit 30-60 volunteer students; run the algorithm in a script or sheet; manually introduce 2 matches each; track plans by hand; interview about 15 people.
- Done when: matches were generated and delivered, feedback collected on question wording and the 72h rule, and first guesses for thresholds recorded.
- Depends on: factors.md, algorithm.md.

### M1: Foundations (M)
**Goal:** safe accounts and profiles.
- Features: F1, F2, F3, F4, F5.
- Steps: decide platform (see open questions); campus email OTP; DOB gate; profile and photos; block, report, don't-show-me list; consent and delete/export.
- Done when: a verified 18+ student can sign up, build a profile, block someone, and delete their account.

### M2: Question system and calibration (M)
**Goal:** collect the data the algorithm needs.
- Features: F9, F10, F11.
- Steps: store the question bank as data; build the Tier 1 flow with dealbreakers and importance caps; build sample cards with feature tags; learn the taste vector.
- Done when: a new user completes signup in under 3 minutes and has answers plus a taste vector saved.
- Depends on: M1.

### M3: Matching engine, offline (L)
**Goal:** correct, testable matching.
- Features: F14, F15, F16, F17.
- Steps: pool and filters; compatibility with all four modes; attraction with floor; pairing with fairness and control arm; unit tests; run on M0 data and synthetic users; inspect results by hand.
- Done when: results are deterministic, tests pass, nobody gets more than 2 matches, and sample matches look sensible to you.
- Depends on: M2.

### M4: Duo experience (M)
**Goal:** users can see and manage their Duo.
- Features: F13, F18, F19, F21, F22, F23, F25, F20.
- Steps: cycle scheduler; Duo tab; mutual notifications; decline and replacement; duo-only mode; Tier 4 pulse; empty-slot messaging.
- Done when: a cycle runs end to end and both people in a pair see each other at the same time.
- Depends on: M3.

### M5: Chat and the 72h clock (M)
**Goal:** matches turn into conversation, with the deadline.
- Features: F24, F27, F28, F30, F26.
- Steps: chat; icebreakers from shared interests; 72h timer and reminders; lock and 24h recovery form; expiry that frees slots; contact-sharing detection; pause.
- Done when: a pair that never plans gets locked, then expires, and both slots free up for the next cycle.
- Depends on: M4.

### M6: Date engine (M)
**Goal:** a plan gets locked inside the window.
- Features: F29.
- Steps: activity generator with feasibility filter; blind ranking; sum scoring with last-rank exclusion and tie-breaks; honest labels; none-of-these retry only if 24h remain; time slot step.
- Done when: both people can rank, a plan is chosen by the rules, and `plan_locked` is logged.
- Depends on: M5.

### M7: Classic swipe deck (M)
**Goal:** the familiar app experience beside Duo.
- Features: F33, F34, F12.
- Steps: deck on real profiles; likes and passes feed the taste vector; direct likes override predictions; Tier 3 daily prompt.
- Done when: users can swipe and coexist with Duo, and turning on duo-only mode hides the deck.
- Depends on: M2, M4.

### M8: Safety and moderation (M)
**Goal:** be ready for real students.
- Features: F6, F7, F8.
- Steps: admin tool for reports; share-my-plan; post-date check-in; semester re-verification; legal review of privacy and consent.
- Done when: a report reaches an admin and the user can be removed, and a lawyer has reviewed the consent and privacy flow.
- Depends on: M1, M5.

### M9: Analytics and pilot readiness (S-M)
**Goal:** measure what we promised.
- Features: F35, F36.
- Steps: log all events; build the funnel and north-star dashboard; control-arm comparison; seeding plan by department or hostel; support plan.
- Done when: a test user's journey shows up in the funnel correctly.
- Depends on: M5, M6.

### M10: Pilot and review (L)
**Goal:** answer H1-H5 with real students.
- Steps: 4-6 weeks on one campus; 2-week baseline then set thresholds; interviews of 15-20 users; apply kill criteria from ideation.md section 9.
- Done when: a written review says keep, change, or stop, for each hypothesis.

### After the pilot (Later)
Contact exchange only after plan (F32), date-day logistics (F31), selfie verification upgrade, test 72h vs 96h and 2 vs 3 choices, learned weights.

## 3. Build order at a glance
M0 paper test, then M1, M2, M3 (engine, offline), M4, M5, M6, M7, M8, M9, M10.
M7 can run alongside M5/M6 if two people are working.

## 4. Open questions
Resolved and confirmed (D21-D25, see flows.md): classic-deck rule, 4-day batch cycle, web app platform, illustrated sample cards, date engine on Duo only.
Still open:
1. Final question wording (written in M0 and M2).
2. Feature tags for sample cards and profiles (M2).
3. Threshold numbers (set after the pilot baseline).
4. Group B values factors (provisional).

## 5. Status tracker
| Milestone | Status |
|---|---|
| M0 Paper test | Not started |
| M1 Foundations | Not started |
| M2 Question system | Not started |
| M3 Matching engine | Not started |
| M4 Duo experience | Not started |
| M5 Chat and 72h clock | Not started |
| M6 Date engine | Not started |
| M7 Classic deck | Not started |
| M8 Safety and moderation | Not started |
| M9 Analytics | Not started |
| M10 Pilot | Not started |
