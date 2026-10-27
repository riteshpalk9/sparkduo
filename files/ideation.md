# SparkDuo: Ideation

## 1. Core idea
A dating app with the familiar features (profiles, swiping, chat, notifications) plus a
**Smart Duo** feature: the platform itself picks exactly **2 matches** for a user using an
algorithm fed by questions asked in multiple ways.

## 2. Psychology behind it
Paradox of choice: more options leads to more indecision and lower satisfaction.
Two curated options are easier to choose between and get more attention each.
(Note: N=2 being the "ideal" number is our hypothesis. It needs testing, not assumed.)

## 3. Differentiator vs Tinder/Bumble/Hinge
Not replacing swiping. Adding a platform-driven, limited-choice track inside the same app.

## 4. Question system (progressive profiling)
| Tier | When | Can skip? |
|------|------|-----------|
| 1 | Profile creation | No |
| 2 | Swiping profiles with different personalities (revealed taste) | n/a |
| 3 | On app open, small prompts | Yes, but asked again later |
| 4 | Weekly/biweekly pulse | No. Must answer to stay in the Duo pool |

## 5. DECISIONS MADE
### D1. Swipe Deck and Smart Duo interaction
- Flow: profile + calibration, then a few swipes, then Smart Duo unlocks.
- Default: both **coexist**.
- Option: **Duo-only focus mode** that removes the infinite swipe deck.
- Duo-mode is user-chosen, not forced.

### D2. In-person Date Proposal Engine (in chat)
- App suggests **3 activities** based on previous chats, profiles, vibe.
- **Both** people rank/prioritise all 3 independently.
- Activity both pick (best combined priority) becomes the plan; they see "you both chose this".
- Open: tie-breaking rule, what if nothing aligns (see section 7).

### D3. Launch audience: **one college campus**
- Small pool (hundreds to a few thousand), so pool-wide pairing is computationally easy.
- Needs: college email verification, privacy care (everyone may know each other), avoid pairing close friends/same small circles unless wanted.
- Cold start: seed per department/hostel/year, launch before enough users = weak matches.

### D4. Match goal: **serious dating, open to outcome**
- Not strictly marriage-track. Optimise for real conversation and dates, not just long-term lock-in.

### D5. Compatibility vs attraction: **UNDECIDED (provisional default)**
- User said both matter, not yet clear on priority.
- Provisional rule "gate then rank":
  1. Compatibility must pass a minimum threshold (gate).
  2. Within the gate, rank by attraction signal (swipe taste).
  3. Mutual attraction floor: if either side's attraction signal is very low, drop the pair.
- Revisit after first real-user data.

### D6. Who can match: **everyone, by each person's stated preference**
- Preference (who they want to be matched with) is asked at profile creation.
- Eligible pair = A's preference includes B AND B's preference includes A.
- Algorithm impact: the pool is a general graph (not a men/women split), so pairing uses
  weighted b-matching with b=2 (each user gets up to 2 partners) instead of simple bipartite matching.
- Watch-out: on one campus, some preference groups are small, so some users may get fewer than 2 good options. Define a fallback (show 1, or wait, never pad with weak matches).

### D7. Duo is **mutual**: if B is in A's 2, A is in B's 2, at the same time
- Each pair is one undirected edge shown to both people. Both know they are each other's only active options.
- Algorithm impact: scores must be symmetric (use mutual score, e.g. harmonic mean of A->B and B->A).
- Risk: if one person ignores or declines, the other loses a slot. Needs decline/expiry rules and a replacement mechanism.
- Strong link to Tier 4 pulse: unresponsive users must leave the pool so they don't waste others' slots.

### D8. Decline and freed-slot rules
- **Decliner:** their slot stays **empty until the next cycle** (stops decline-and-swap behaviour, keeps the scarcity idea intact).
- **Declined person:** gets a choice: **wait for next cycle** or **take a replacement now**.
- Replacement must itself be mutual: the candidate must have a free slot, pass all filters, and also sees the new person. A decliner's empty slot is NOT available for replacement pairing.
- Fallback: if no eligible candidate has a free slot, tell the user honestly and queue them for the next cycle.
- Unanswered expiry: if the 48h timer ends with no conversation, both slots free; treat as a soft non-match, not a decline.
- Optional: ask decliner a one-tap reason (not my vibe / values / not ready). Strong learning signal for the algorithm.
- Decline message to the other person should be gentle and anonymous-ish ("this match didn't continue"), no blame.

### D9. Trait logic: **mix of similar and complementary**
Every question in the bank gets a **match mode** tag, so scoring is per trait, not one global rule:
| Mode | Meaning | Typical traits (draft) |
|------|---------|------------------------|
| DEALBREAKER | Hard filter, any mismatch removes the pair | relationship intent, wants/doesn't want kids, religion/lifestyle musts |
| SAME | Higher similarity = higher score | core values, life priorities, ambition level |
| NEAR | Similar within a tolerance band | weekend rhythm, social energy, spending/tidiness habits |
| COMPLEMENT | Score from a pair table, not distance | conflict style (e.g. direct + direct good, avoidant + avoidant risky), planner + spontaneous |
- Principle (hypothesis to test, not proven): similarity matters most for values and goals; complementarity is a smaller bonus for day-to-day style traits.
- Each pair of answers in COMPLEMENT mode needs an explicit score table that we write and later tune with real data.
- Every question carries: id, text, tier, match mode, weight.

### D10. Importance: **binary flag (important / not important)** per question
- Users only mark important or not. No scale, and no must-have (hard filters are reserved for platform-defined DEALBREAKER questions).
- Draft formula (placeholder numbers, to tune):
  - m_A(q) = 2 if A marked q important, else 1
  - score(A->B) = sum_q [ w_q * m_A(q) * sim_q(A,B) ] / sum_q [ w_q * m_A(q) ]
  - mutual score = harmonic_mean(score(A->B), score(B->A)) (see D7)
- Each side's importance flags affect only their own direction of the score.
- Risk: users flagging everything as important makes the flag meaningless. Mitigation: cap the number of important flags (e.g. max 5 of the questions answered).

### D11. Calibration swipes (Tier 2): sample cards first, real profiles later
- **Phase A (small user base):** swipe on sample cards (archetypes, not real people). Each card is tagged with a feature vector (vibe, interests, lifestyle, style).
- **Phase B (enough real users):** swipe on real campus profiles. Switch when each preference group has enough real users (threshold TBD).
- **Attraction signal:** learn a per-user preference vector from likes/passes (start simple: average of liked card features minus passed ones; upgrade to a small model with more data).
  - attraction(A->B) = how well B's features fit A's preference vector.
  - Direct evidence beats prediction: if A actually swiped on B in the classic deck, use that.
- Honest limit: sample cards capture vibe/lifestyle taste, NOT physical attraction to specific faces. Physical attraction is only learned from real-profile swipes.
- Design choice to decide later: faces on sample cards (bias/ethics concerns) vs illustrated or lifestyle cards (safer, less informative).

### D12. Date proposal engine: ranking, ties, no-overlap (proposed design, confirm/edit)
**Generating the 3 activities**
- Inputs: both profiles and interests, weekend rhythm, Duo vibe, campus options, budget; chat content ONLY if users opt in (private chats are sensitive).
- Feasibility filter first: every option must work for BOTH people (time, budget, location). Then pick 3 that differ in type/pressure (e.g. low-key coffee, active/outdoor, creative/event). Public, campus-safe places only.

**Ranking**
- Each person ranks all 3 (1 = most want) **blind**: neither sees the other's ranking until both submit, to avoid pressure.
- Score per activity = rank_A + rank_B. Lowest total wins.
- Rule: an activity ranked LAST by either person is excluded if another option remains (avoids "you both chose this" when one person hated it).

**Ties** (e.g. A: X,Y,Z and B: Y,X,Z gives X=3, Y=3)
1. Pick the one where the worst individual rank is lower (minimise regret).
2. If still tied, pick the lower-pressure / lower-cost one.
3. If still tied, platform picks and says so.

**Honest labelling**
- Both ranked it #1: "You both picked this!"
- Otherwise: "Best overlap for both of you." Never claim a shared choice that wasn't one.

**No overlap / nobody happy**
- Each person can tap "none of these". If either does: one retry round with 3 new options (max 1 retry).
- After that, either person may type a custom idea, or the engine re-offers later in the chat.
- Proposal expires after 24h.

**After the activity is chosen:** propose 2 time slots from both weekend-rhythm profiles; both confirm; reminder + safety tips.

**Trigger:** see D13 (date-or-expire deadline).

### D13. Date-or-expire rule (user idea): a date must be scheduled within 48/72h or the match ends
- Core idea: matches must turn into a real plan, not endless chat. Strong anti-ghosting / anti-pen-pal mechanic, fits the "intentional" positioning.
- Important distinction (proposed): the deadline is to **agree a date plan** (activity + time slot), NOT for the date to **happen** within 72h. The date itself can be up to ~7-10 days later. Reason: exams, safety, comfort. Without this, the rule pushes people to meet strangers too fast.
- Proposed clocks (open, see below):
  - Clock 1: first message within 48h of match (+24h extension, once, shared).
  - Clock 2: date plan locked within **72h** (starts at first reply, or at match: undecided).
- Date engine trigger: either person can open it anytime after the first reply; app auto-prompts at checkpoints (e.g. after first reply, and 24h before deadline). Blind ranking (D12) needs time, so the clock must allow for it.
- If the deadline passes: soft unmatch, both slots freed (same as D8 unanswered expiry). Not framed as a decline, no blame.
- Risks to design for: exam weeks / illness (offer one "pause" per cycle?), shy users, safety pressure (public places only, share-plan feature, easy report/unmatch), users who rank-and-forget.
- Learning signal: chat-to-plan conversion rate becomes a core success metric.

### D14. Deadline: **one clock, 72h from the moment of match** (replaces the separate 48h first-message clock)
- Within 72h the pair must: start chatting, run the date engine (D12), and lock a plan (activity + time slot). Otherwise soft unmatch (D13).
- Suggested nudges: 24h (no first message yet), 48h (no plan yet, auto-open date engine), 60h (final reminder).
- Adjusts D12: proposal expiry = min(24h, time left). The one retry round ("none of these") only if 24h or more remains.
- Extension: one shared +24h (max 96h total). Open: either person can request and the other accepts, or only when both have messaged.
- Pause (proposed): one "life happens" pause per cycle (e.g. exams), freezes the clock up to 48h, other person is notified.
- Timeline example: match at 0h, first reply by ~24h, blind ranking ~24h, time slot confirmed by ~72h. Tight, so the date engine should be offered right after the first reply.

### D15. Safety, verification and privacy (proposed, confirm/edit)
**Who can join**
- 18+ only at launch (see legal note). Campus email OTP ties the account to one campus; one account per person (email + phone).
- Photo/liveness check (selfie matched to profile photos) to stop catfishing. Remove accounts when students leave (graduation) or lose campus email.

**Campus-specific privacy**
- No public profiles or browsing by outsiders; people only appear through the algorithm or the classic deck.
- "Don't show me to" list (contacts, same hostel/department, exes) so users avoid people they know. Blocklist is private and never revealed.
- Pairing excludes previously matched pairs and blocked pairs.

**Date and chat safety**
- Date engine (D12) suggests public, campus-safe, daytime-friendly places only.
- Share-my-plan with a trusted contact; post-date "are you safe / how did it go" check-in.
- Report, block and unmatch available at every step, including after the 72h window. Repeated reports remove the user from the pool.
- Optional: restrict links/photos in the first messages.

**Data privacy**
- Questionnaire answers, orientation and relationship intent are sensitive. Collect only what the algorithm uses, encrypt, never sell, never show raw answers to others (only shared-trait summaries, with user consent).
- Chat analysis for date suggestions is opt-in, extracts vibe/interests only, and does not store raw text for the algorithm.
- User can export and delete their data. Expired-match data has a retention limit.
- Tell users plainly that swipes and answers are used to improve matching.

**Legal note (verify with a lawyer before launch):** India's DPDP Act/Rules apply (rules notified Nov 2025, main obligations phased in about 18 months later; under-18s need verifiable parental consent). 18+ only avoids the children's-data requirements but still needs consent notices, security safeguards, and erasure rights.

### D16. Verification at launch: **campus email OTP only**
- Overrides the selfie/liveness suggestion in D15 for launch. Simple, low friction.
- Known gaps and cheap mitigations:
  - **Catfishing / fake photos:** no photo check. Mitigate with easy photo reporting, report-based removal, and an optional "verified" selfie badge later.
  - **Age:** campus email does not prove 18+ (first-year students can be 17). Add a self-declared date of birth with a hard 18+ gate, and remove/lock accounts if reported as under 18.
  - **Alumni/shared emails:** re-verify the campus email each semester.
  - **Upgrade trigger:** if the report rate passes a threshold (to be set), add the selfie check.

### D19: Chat-lock rule (user idea, replaces soft-unmatch in D13/D14 and updates nudges)
- Single 72h clock from match (D14 stays). Reminders at 24h, 48h and 66h (6h left).
- **No plan by 72h:** chat is locked (read-only). Only a short form/date-engine flow (D12) stays open to lock a plan.
- **Plan locked:** chat stays open until **the earlier of** 72h or the date time. Planning never gives extra chat time, so there is no reason to fake-accept a date just to keep talking.
- Proposed additions (confirm/edit):
  1. **Recovery window:** after the 72h lock, give 24h to complete the plan via the form. If still no plan, soft-expire and free both slots (D8). Without an end state, locked chats would block slots forever.
  2. **Date-day logistics:** if the date is later than the 72h mark, reopen a minimal channel (quick-message chips or short chat) from ~2h before to ~2h after the date, for running late, location, and safety check-in.
  3. **Contact exchange only after a plan is locked** (or hide phone numbers/social handles in chat before then). Otherwise people swap WhatsApp numbers on day one and the lock is easy to bypass.
  4. **Drop the +24h extension** (the recovery window covers it). Keep the one "life happens" pause per cycle.

### D20: Contact exchange: allowed anytime for the pilot (revisit later)
- Pilot: no blocking of numbers/handles. Leakage is accepted.
- Proxy success: if a phone number or social handle is shared in chat, count it as "assumed plan" (separate event `contact_shared`), reported next to `plan_locked`. Detect by pattern only (phone/handle/"whatsapp"), do not store message text.
- Later phase: allow sharing only after a plan is locked (the contact-exchange reward from D19).
- Metric note: pilot success = plan_locked OR contact_shared, reported separately so we can see how much plans leak off-app.

## 6. Matching algorithm: v0 draft (to refine)
1. **Hard filters**: age range, gender preference, distance, relationship intent, deal-breakers, active in pool (Tier 4 done).
2. **Compatibility score** per direction: weighted trait similarity/complement (values, conflict style, lifestyle rhythm, revealed taste, current intent).
3. **Mutual score**: combine A->B and B->A with min or harmonic mean, so one-sided matches are penalised.
4. **Pairing step**: choose 2 per user across the whole pool (assignment problem), not each user independently. Prevents popular users being picked by everyone and others getting none.
5. **Refresh cycle**: new Duo every N hours, no repeats, expiry/extension rules.
6. **Learning loop**: outcomes (reply, chat length, date happened) tune weights over time.

Caveat: earlier weights (40/25/15/20, 30/25/20/15/10) and stats like "70% of matches never talk" were illustrative, NOT researched. Treat as placeholders.

## 7. Open questions
- Who are the first users (campus, city, age)? Cold-start strategy.
- Genders/orientations supported at launch?
- Which traits are "similar is better" vs "complementary is better"?
- Date engine: how to break ties, and what if no overlap?
- Photo attractiveness: do we model it at all (revealed taste via swipes does, implicitly)?
- Safety, verification, privacy of questionnaire data.
- Monetisation.
- How do we measure success (reply rate, dates, retention)?


## 8. Algorithm v1 outline (campus, mutual, b=2)
1. Eligible pool = verified, active (Tier 4 current), not paused.
2. Eligible edges = mutual preference match, passes hard filters/deal-breakers, not previously shown, not blocked.
3. Edge weight w(A,B):
   - compat(A,B) must pass gate (D5), else no edge.
   - attraction signals both ways must pass a floor, else no edge.
   - w = harmonic_mean(score(A->B), score(B->A)), ranked by attraction within gate.
4. Select edges: weighted b-matching, each user capacity 2 (greedy by weight first, upgrade to exact solver if needed).
5. Fairness: cap how often any user is selected; boost users with no matches in prior cycles.
6. Output per user: 0, 1 or 2 partners, never padded with weak matches.
7. Cycle: 48h timer, +24h extension, decline/expire frees slot, replacement in next cycle.
8. Learning: log reply, chat length, date made; tune weights later.

## 9. Success metrics and testing plan (D17, proposed, confirm/edit)

### Hypotheses the idea depends on
- H1: Two curated matches get more real engagement than endless swiping (choice-overload claim).
- H2: Mutual 2-choice + 72h clock turns more matches into dates than normal matches.
- H3: Questionnaire-based compatibility beats random pairing among already-eligible people (the algorithm adds value).
- H4: Users tolerate the progressive questions (Tier 3 and 4) without churning.
- H5: The blind-ranking date engine actually gets plans locked.

### Duo funnel (measure every step)
match shown -> opened -> first message -> reply -> date plan locked -> date happened (post-date check-in) -> would meet again (post-date rating)

### Other metrics
- Onboarding completion, calibration swipe completion, Tier 3 answer rate, Tier 4 pulse completion.
- Decline rate + one-tap reasons, soft-expiry rate, empty-slot rate, second-slot fill rate (pool health).
- Week-1 and week-4 retention, Duo-only mode adoption.
- Safety guardrails: report rate, block rate, under-18 reports.
- One survey question after date or expiry: "Did this feel better than other dating apps?"

### North star (D18, revised by user): **Plans locked per 100 Duo matches**
- User decision: post-date check-ins will be rare (people move to WhatsApp or socials), so the pilot's main number is the date plan locked.
- Secondary quality signals so the number is not gamed: **plan held** (plan not cancelled before the date) and an optional one-tap "did it happen?" notification the day after. Count it when answered, never rely on it.
- Guardrails: report rate, cancellation rate, and "would meet again" when available.
- Week-4 retention stays a secondary business metric.

### Experiments (a campus pilot is small, so keep tests simple)
- **Random control arm (tests H3):** fill ~10-20% of Duo slots with a random pair that passes all hard filters. Compare funnel results against algorithm-picked pairs.
- **Within-user comparison (tests H1):** compare each user's reply and plan rates for Duo matches vs classic-deck matches.
- **Qualitative:** short interviews with ~15-20 pilot users on question fatigue, the 72h clock and the date engine.
- Later: test the 72h vs 96h clock, and 2 vs 3 choices.

### Pilot shape (proposed)
- One campus, 4-6 weeks, seeded by department/hostel groups to build density.
- Honest limit: with a few hundred active users, results will be directional, not statistically strong.

### Targets and kill criteria
- No validated benchmarks yet. Set targets after a 2-week baseline instead of guessing now.
- Rethink the idea or the 72h rule if, after 4 weeks, Duo plan-lock and date rates are not better than classic-deck matches, or if the random control arm performs as well as algorithm picks.
- Pause or tighten safety if the report rate passes a threshold (to set before launch).

### Events to log from day one
match_shown, match_opened, first_message, reply, plan_locked, contact_shared, date_confirmed, decline(+reason), expiry, pause, report, block, question_answered, swipe(card or real), duo_only_toggle.


## 10. Open questions resolved (defaults CONFIRMED by user, see flows.md)
- D21 (P1): classic-deck matches have a soft 7-day expiry, no 72h rule, no date engine. Keeps classic as a control group.
- D22 (P2): matching runs as one batch every 4 days (72h clock + 24h recovery).
- D23 (P3): mobile-first web app for the pilot.
- D24 (P4): sample cards are illustrated lifestyle scenes, no faces.
- D25: date engine runs on Duo matches only in the MVP.
