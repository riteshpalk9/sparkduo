# Changelog
## Session 1
- Reviewed previous conversation and demo HTML as the idea reference.
- Created README.md, ideation.md, changelog.md.
- Recorded decisions D1 (swipe/duo interaction) and D2 (date engine).
- Drafted matching algorithm v0 outline.
- Next: answer algorithm questions, refine section 6.

## Session 1 (cont.)
- D3 launch audience: one college campus.
- D4 goal: serious dating, open to outcome.
- D5 compatibility vs attraction: undecided; provisional 'gate then rank' rule recorded.
- Next: orientation/gender coverage (affects pairing method), then algorithm v1 spec.

- D6: matching open to all orientations via stated preference at signup; b-matching (b=2) on a general graph; fallback needed for small preference groups.
- Next: reciprocity of exposure (does B see A when A is shown B?).

- D7: Duo is mutual (symmetric edges shown to both).
- Added Algorithm v1 outline (section 8).
- Next: decline/ignore handling and slot replacement.

- D8: decliner slot empty till next cycle; declined person chooses wait or replacement; replacement must be mutual with a free-slot candidate; unanswered expiry frees both slots.
- Next: trait logic (similar vs complementary).

- D9: per-trait match modes (DEALBREAKER / SAME / NEAR / COMPLEMENT), each question tagged with mode + weight.
- Next: importance ratings per question.

- D10: binary importance flag per question; weight multiplier x2 in that user's directional score; cap on flags suggested.
- Next: how Tier 2 swipe calibration produces the attraction signal.

- D11: sample archetype cards first, real profiles later; attraction = preference vector fit; direct swipes override predictions.
- Algorithm core now mostly defined (D5-D11). Remaining: date engine detail, safety/privacy, monetisation, success metrics, feature list.

- D12: date engine proposed design (blind ranking, sum score, last-ranked exclusion, tie-breaks, honest labels, none-of-these retry, 24h expiry).
- Next: trigger for when date engine appears.

- D13: date-or-expire rule (plan scheduled in 48/72h else soft unmatch). Proposed: deadline is to agree the plan, not hold the date. Clock start and pause option still open.

- D14: single 72h clock from match; nudges at 24/48/60h; proposal expiry and retry adjusted; extension and pause rules proposed.
- Core idea now well defined (D1-D14). Remaining areas: safety/privacy, success metrics, feature list/roadmap.

- D15: safety/verification/privacy proposed (18+, campus email, liveness check, don't-show-me list, public-place dates, share-plan, data minimisation, DPDP legal note). Verification strictness still to confirm.

- D16: launch verification = campus email OTP only; gaps and mitigations recorded (DOB 18+ gate, semester re-verify, selfie upgrade trigger).
- Remaining: success metrics, feature list/roadmap, final clean summary.

- D17: success metrics and testing plan (hypotheses H1-H5, funnel, random control arm, pilot shape, kill criteria, event log). North star to confirm.

- D18: north star = dates that happened per 100 Duo matches (plan-lock as leading indicator, guardrails: would-meet-again, reports). Awaiting confirmation.

- D18 revised: north star = plans locked per 100 Duo matches (user decision; plan-held and optional happened signal as quality checks).
- D19: chat-lock rule (lock after 72h if no plan; if planned, chat until min(72h, date time)); proposed recovery window, date-day logistics, contact exchange after plan, drop extension. Reminders 24/48/66h.

- D20: contact exchange allowed anytime for pilot; contact_shared counts as proxy success; later restrict until plan locked.
- Created algorithm.md (v1 step-by-step spec) from D3, D5-D11, D14, D19.

- Created factors.md: draft list of matching factors by group, mode, weight and tier. Awaiting user review. Noted that algorithm.md defined the mechanics but the question bank/factors were still open.

- factors.md Group A reviewed: intent = Serious / Open to see (no casual); only dealbreaker = religion practice. Two details still open.

- factors.md Group A confirmed: intent = Serious / Open to see (no casual), so intent is a soft SAME factor with pair table; dealbreakers are data-driven, many added later, suggested cap of 3 per user; religion importance moved to optional dealbreakers.

- factors.md Group B set to provisional default (all 4 values factors, answer formats defined) because user had no preference. Next: Group C.

- factors.md Group C confirmed: 3 questions (weekend/social merged, planner vs spontaneous, texting frequency). Fitness dropped. Next: Group D conflict style table.

- factors.md Group D confirmed: conflict style 3 options with pair table. Next: Group E interests.

- factors.md Group E confirmed: 5-8 interest tags, shared count capped at 3, low weight, not a gate. F and H already decided earlier (D11, D15). Next: Group G pulse questions.

- factors.md Group G confirmed (3 pulse questions); F and H marked confirmed; weight scale H=3, M=2, L=1; signup tally about 10 core questions. Factors list complete. algorithm.md open items updated.

- Created roadmap.md: 36 features (F1-F36) and milestones M0-M10 with steps and done-when criteria. Open questions: platform, whether classic-deck matches follow the 72h rule, cycle length, sample-card photos.

- Created flows.md: all MVP flows (onboarding, deck, matching cycle, Duo lifecycle, chat, date engine, chat lock, pulses, safety, admin, data, analytics, notifications, screens).
- Applied provisional defaults D21-D25 for open questions (classic-deck rule, 4-day batch cycle, web app, illustrated cards, date engine Duo-only). User to confirm.

- User approved all four defaults (D21-D25). flows.md, ideation.md, roadmap.md updated. Remaining open: question wording, card feature tags, thresholds, Group B.
