# SparkDuo MVP: All Flows (v1)

Covers every "Must" feature in roadmap.md (Nice items marked **(nice)**). Built from D1-D20, factors.md, algorithm.md.

## Defaults applied for open questions (CONFIRMED by user)
| # | Question | Default used here | Why |
|---|---|---|---|
| P1 | Do classic-deck matches follow the 72h rule? | **No.** Soft 7-day expiry if no first message, no date deadline, no date engine | Keeps classic as a clean control group for the pilot (D17) |
| P2 | Cycle length | **One batch every 4 days** (72h clock + 24h recovery = 96h) | Every match fully ends before the next batch, so slots stay clean, and a bigger candidate pool per batch gives better pairs |
| P3 | Platform | Mobile-first web app (flows are platform-neutral) | Fastest for a campus pilot; push limits noted in notifications |
| P4 | Sample cards | Illustrated lifestyle scenes, no faces | Avoids bias and ethics issues; faces come from real-profile swipes later |

## Legend
Trigger = what starts it. System = automatic action. Events = what gets logged (D17).

---

## 1. Account states
`new` -> `email_verified` -> `profile_complete` -> `tier1_done` -> `calibrated` -> `deck_active` -> `duo_unlocked` -> `in_pool`
Side states: `paused_by_user` (life-happens pause), `on_break` (pulse answer "taking a break"), `pulse_overdue`, `suspended` (reports), `locked_underage`, `deleted`.
- `in_pool` = duo_unlocked + pulse current + not paused/break + at least one free slot (algorithm.md section 1).

---

## 2. Onboarding flows

### 2.1 Signup and verification
Trigger: opens app first time.
1. Enter campus email. System checks the domain belongs to a supported campus.
2. System sends OTP. User enters OTP.
3. User enters date of birth. **Under 18: block, show a polite message, no account kept** (hard gate).
4. User accepts terms + privacy notice (plain-language: swipes and answers improve matching; data export/delete available).
Edge cases: wrong or expired OTP (resend limited), unsupported domain (waitlist), email already used (one account per person; ask to log in), OTP abuse (rate limit).
Events: signup_started, otp_verified, dob_blocked_underage, consent_given.

### 2.2 Profile creation
1. Name, photos (min 2, max 6), short bio.
2. Gender, and **who do you want to be matched with** (D6). Age range. Distance within campus.
3. Optional "Don't show me to" setup: choose department, hostel, contacts to hide from (can skip, editable later).
Edge cases: photo moderation by report only (D16), min photo rule, unsupported file.
Events: profile_completed.

### 2.3 Tier 1 questions (about 10 core, under 3 minutes)
Order and format from factors.md:
1. Relationship intent: Serious / Open to see where it goes.
2. Values: main life priority (pick top 2), ambition (4-step), family closeness (3-step), money attitude (3-step).
3. Lifestyle: weekend rhythm and social energy, planner vs spontaneous, texting frequency.
4. Conflict style (3 options).
5. Interests: pick 5-8 tags.
6. Dealbreakers: optional, max 3 from the list.
7. Importance flags: user may mark up to 5 answered questions as important. Show a counter; at 5, extra taps are disabled with a short message.
Edge cases: user leaves midway (save progress, resume), too many flags (cap), skipped optional steps.
Events: tier1_started, question_answered, tier1_completed, importance_flagged, dealbreaker_set.

### 2.4 Tier 2 calibration swipes (sample cards)
1. Intro screen: "Swipe on a few vibes so we learn your taste."
2. User swipes 10 illustrated sample cards (like / pass). Progress bar.
3. System updates the taste vector after each swipe.
4. Done: lands on Home. Account state `calibrated` -> `deck_active`.
Edge cases: all passes or all likes (flag as low-signal, ask 3 more cards), exits early (resume).
Events: calibration_swipe(card_id, like/pass), calibration_completed.

---

## 3. Home structure
Bottom tabs: **Duo**, **Deck**, **Chats**, **Profile**.
- Duo tab is locked until `duo_unlocked`. Locked state shows progress ("Swipe 5 profiles in Deck to unlock your Duo", D1).
- **Duo unlock rule (P):** Tier 1 done + calibration done + 5 real-deck swipes. If the deck has fewer than 5 profiles available, unlock anyway.
- First open each day shows the Tier 3 prompt bar (flow 8).

---

## 4. Classic deck flows

### 4.1 Swiping
Trigger: opens Deck tab (hidden in duo-only mode).
1. System serves one profile at a time from eligible users (mutual preference, age/distance, not blocked, not on hide lists).
2. User taps Like or Pass.
3. System logs the swipe and updates the taste vector. A direct like overrides the predicted attraction for that pair (algorithm.md section 4).
4. If both liked: classic match created, both notified.
Edge cases: deck empty (message plus nudge to come back later, no padding with filtered people), already-passed profiles never return, blocked users never appear.
Events: deck_swipe(like/pass), classic_match_created.

### 4.2 Classic match lifecycle (P1)
1. Match appears in Chats. Classic matches do **not** use Duo slots.
2. 7-day soft expiry: if no first message in 7 days, the match expires quietly. Reminder at day 5.
3. Either person can unmatch any time.
4. No date engine and no date deadline. Contact sharing is detected (flow 10.5) for comparison metrics.
Events: classic_first_message, classic_expired, classic_unmatch.

### 4.3 Duo-only focus mode (D1)
1. Toggle in Duo tab header or Settings: "Duo-only focus".
2. On: Deck tab hidden, no new swipes. Existing classic chats stay in Chats until they expire or are ended.
3. Off: Deck returns. Can switch any time.
Events: duo_only_toggle(on/off).

---

## 5. Matching cycle (system flow, every 4 days)
Trigger: scheduled batch.
1. Build pool: users `in_pool` (verified, 18+, pulse current, not paused/break, free slot). Free slots = 2 - active Duo matches - slots held empty by decline (D8).
2. Build edges: mutual preference, age/distance, dealbreakers, not blocked, not on hide lists, not past pairs, no direct pass.
3. Score: compatibility (gate 0.60), attraction (floor 0.30), edge weight (algorithm.md sections 3-5).
4. Select: greedy b-matching, max 2 per user, fairness boost, no padding. About 15% of slots filled by a random control pair that passes step 2 only (tagged `control`).
5. For each selected pair: create Duo match, set `T0 = now`, `deadline = T0 + 72h`, notify both at the same moment (mutual, D7).
6. Users who got 0 or 1 match see an honest message (flow 6.4).
7. New signups mid-cycle join the queue for the next batch.
Edge cases: pool too small, one person gets a match and the other side's slot was taken by the greedy pass (fairness boost reduces repeats), user goes paused mid-batch (excluded at step 1).
Events: cycle_run, match_shown (with `control` flag), starvation_boost_applied.

---

## 6. Duo flows

### 6.1 New Duo arrives
1. Push + in-app notification: "Your Duo is here."
2. Duo tab shows 1-2 cards: photos, first name, age, **shared-trait summary** (only traits both answered, never raw answers, D15), countdown timer.
3. Tap a card: full profile, shared traits, **Start chat**, **Not for me** (decline), **Report**.
Events: match_opened.

### 6.2 Duo match state machine
| State | Entered when | Chat | Clock |
|---|---|---|---|
| `active_no_msg` | Match created | Open | 72h running |
| `active_chatting` | First message sent | Open | 72h running |
| `plan_locked` | Date engine result confirmed | Open until min(72h mark, date time) | Stops mattering once plan locked |
| `closed_after_plan` | Chat window ends with a plan | Read-only | Done (success) |
| `locked_no_plan` | 72h reached without a plan | Read-only, only recovery form open | 24h recovery clock |
| `expired` | Recovery ends with no plan, or soft expiry with no messages | Closed | Slots freed for both |
| `declined` | One person declines | Closed | See 6.5 |
| `unmatched_report` | Report/block | Closed | Moderation (flow 11) |

### 6.3 Reminders (D19)
| When | To whom | Message idea |
|---|---|---|
| T0 | both | Your Duo is here |
| 24h, no first message | the person who has not messaged | Say hi, 48h left |
| 48h, no plan | both | Plan a date, 24h left (date engine auto-opens) |
| 66h (6h left), no plan | both | Last call to plan a date |
| 72h, no plan | both | Chat is locked; plan a date to continue (recovery) |
| 90h recovery, no plan | both | Final hours |

### 6.4 Fewer than 2 matches (D6)
- 1 match: show it, plus "Only one good fit this round, no filler."
- 0 matches: honest message plus what to do (come back next batch, widen age range, complete the pulse). Never fill with weak matches.

### 6.5 Decline and replacement (D8)
Trigger: user taps **Not for me**.
1. Optional one-tap reason: not my vibe / values differ / not ready / other (skippable).
2. Match closes immediately.
3. **Decliner:** slot stays empty until the next batch.
4. **Declined person** gets: "This match didn't continue." (no blame) with a choice: **Wait for next batch** or **Get a replacement now**.
5. If replacement: system runs flow 5 steps 2-5 only for that person, drawing from users who have a free slot and did not just decline. New pair is mutual. New match gets its own fresh 72h clock.
6. If no one qualifies: tell them honestly, queue for the next batch.
Events: decline(+reason), replacement_requested, replacement_filled, replacement_unavailable.

---

## 7. Chat flow
1. Chat opens from the Duo card (Start chat).
2. Empty state shows 3 **icebreaker chips** built from shared interest tags and shared values.
3. Text messages only in MVP.
4. System detects phone numbers, social handles or the word "whatsapp" by pattern, logs `contact_shared` once per match and does **not** store message text (D20). No blocking in the pilot.
5. Chat header shows the countdown and a **Plan a date** button after the first reply.
6. Report and block available from the header at all times.
Events: first_message, reply, contact_shared.

---

## 8. Date engine flow (Duo matches only, D12)
Trigger: after the first reply, either person taps **Plan a date**; also auto-prompted once at the first reply and again at 48h.
1. System builds 3 activities: each feasible for both (time, budget, campus), different in type and pressure, public places only. Uses profiles and shared interests; chat content only if both opted in.
2. Both people see the same 3 cards and rank them 1-2-3, **blind**. A proposal expires in min(24h, time left).
3. "None of these" is available. If either taps it: one retry round with 3 new options, **only if 24h or more remain**.
4. When both have submitted: system adds ranks. Rule: an activity ranked last by either is excluded if another remains. Lowest total wins. Tie-break: lower worst-rank, then lower pressure/cost, then platform picks and says so.
5. Result screen: "You both picked this!" only if both ranked it #1, otherwise "Best overlap for both of you."
6. Time step: system proposes 2 time slots from both weekend rhythms. Both confirm one.
7. Plan locked: state -> `plan_locked`. Chat stays open until the earlier of the 72h mark or the date time.
Edge cases: one person never submits (proposal expires, re-offer once if time allows), nobody agrees on time (offer 2 new slots once), user wants to propose their own idea after the retry (free text).
Events: proposal_created, ranking_submitted, none_of_these, plan_locked, time_confirmed.

---

## 9. Chat lock and recovery (D19)
Trigger: 72h reached with no locked plan.
1. Chat becomes read-only. A banner explains why.
2. A short form opens: pick from 3 date options and 2 time slots (same engine, compressed).
3. 24h recovery window. If both complete the plan: state -> `plan_locked`, chat reopens until the date time.
4. Otherwise: state -> `expired`, both slots freed for the next batch. Expiry is shown as "ran out of time", not as a decline.
Events: chat_locked, recovery_started, recovery_plan_locked, match_expired.

---

## 10. Periodic prompts

### 10.1 Tier 3 daily prompt bar
1. On first open of the day, a bar shows one question (one tap).
2. **Skip** is allowed. A skipped question is re-queued and can reappear on later days (max one new prompt per day).
3. Answers refresh interests and mood-type data.
Events: prompt_shown, prompt_answered, prompt_skipped.

### 10.2 Tier 4 biweekly pulse (mandatory to stay in the pool)
Trigger: 14 days since last pulse.
1. A full-screen modal on app open cannot be dismissed. Three questions: still actively looking (yes / taking a break), what are you looking for (serious / open), time in the next two weeks (plenty / limited / very busy).
2. "Taking a break": state -> `on_break`, removed from new batches; active matches finish normally.
3. "Very busy": offer the life-happens pause (flow 12) or fewer matches.
4. If the modal is not completed: state -> `pulse_overdue`. Deck still works, Duo tab shows "Answer your check-in to rejoin", user is excluded from the next batch.
5. Intent answer updates the intent factor used in scoring.
Events: pulse_shown, pulse_completed, pulse_overdue.

---

## 11. Pause flow (nice, D14)
1. User taps **Pause** inside an active Duo match (once per batch).
2. Clock freezes for up to 48h. The other person is notified neutrally.
3. Pause ends early if the user returns, otherwise resumes after 48h.
Events: pause_started, pause_ended.

---

## 12. Safety flows

### 12.1 Block / unmatch
1. From profile or chat header: Block. Confirm.
2. Match closes, pair is excluded from all future pools. Blocked person is not told.
3. Block counts as no-penalty for the blocker.

### 12.2 Report
1. Choose a reason (fake photos / harassment / under 18 / unsafe / other), optional note.
2. Match closes immediately for the reporter, report goes to the admin queue.
3. Reports about "under 18": account is locked (`locked_underage`) pending review.
Events: report_created, block_created.

### 12.3 Don't-show-me list
Settings > Privacy: add or remove departments, hostels, contacts. Private. Applied as a hard filter in every pool and deck.

### 12.4 Share plan and post-date check-in (nice, D15)
1. After a plan locks: "Share this plan with someone you trust" (name, time, place sent via share sheet).
2. After the date time: "Are you okay? How did it go?" One tap, plus optional "did it happen" (counts only if answered, D18).

---

## 13. Admin and moderation flow (web, D15)
1. Admin signs in, sees the report queue sorted by severity and time.
2. Open a report: sees reported profile, reporter's note, chat excerpt only if the reporter attached it.
3. Actions: dismiss, warn, remove from pool (`suspended`), ban, lock under-18 account.
4. Repeated reports (threshold TBD) auto-remove the user from pools pending review.
5. Every action is logged with admin id and reason.
Events: admin_action.

---

## 14. Account and data flows (D15)
- **Export:** Settings > Data > Export. User gets answers, swipes, messages, profile as a file.
- **Delete:** Settings > Data > Delete account. Confirm, 24h grace, then data removed; active matches close; other person sees "ended".
- **Semester re-verification (nice):** each semester, send OTP to campus email; failed verification -> account `suspended` until verified.
- **Consent changes:** chat-based date suggestions are opt-in and can be switched off at any time.

---

## 15. Analytics flow (D17, D18)
- Events listed per flow above are written to an events table with user id, match id, timestamp, `control` flag.
- Funnel: match_shown -> match_opened -> first_message -> reply -> plan_locked.
- **North star:** plans locked per 100 Duo matches. Report `plan_locked` and `contact_shared` separately.
- Quality signals: plan held (not cancelled), optional date happened answer, report rate.
- Comparisons: algorithm picks vs `control`; Duo matches vs classic matches within each user (using contact_shared as the shared signal).

---

## 16. Notification master list
| Event | Channel | Notes |
|---|---|---|
| New Duo | push + in-app | Same moment for both |
| Reminders 24/48/66h | push | Only to those who still need to act |
| Chat locked | push | Includes recovery link |
| Plan locked | push + in-app | Both |
| Replacement filled | push | |
| Classic match, day-5 reminder | in-app | Low priority |
| Pulse due | in-app modal | Cannot dismiss |
| Date check-in | push | After date time |
Note: push on a web app has platform limits (installing the app helps). Revisit if it hurts the 72h clock.

---

## 17. Screen inventory (MVP)
Auth (email, OTP, DOB, consent), Profile setup (photos, bio, preferences, hide list), Tier 1 (question screens, importance flags, dealbreakers), Calibration cards, Home tabs (Duo, Deck, Chats, Profile), Duo card + profile detail, Deck swipe, Chat + icebreakers, Date engine (3 cards, rank, result, time slots), Locked chat + recovery form, Tier 3 prompt bar, Tier 4 pulse modal, Pause sheet, Report/Block sheets, Settings (duo-only, privacy, hide list, export, delete), Admin web (report queue, action panel, audit log).
