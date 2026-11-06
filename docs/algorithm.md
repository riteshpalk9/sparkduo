# SparkDuo Matching Algorithm Spec (v1, draft)

Built from decisions D3, D5-D11, D14, D19. All numbers marked (P) are **placeholders** to tune with real data.

## 0. Data per user
- Preferences: who they want to be matched with (D6); age range; distance within campus.
- Answers: for each question q: answer, importance flag (important or not).
- Question bank entry: id, tier, mode (DEALBREAKER / SAME / NEAR / COMPLEMENT), weight w_q, similarity rule or pair table.
- Taste vector p_u: learned from swipes (sample cards now, real profiles later).
- Feature vector f_u: the user's own profile features (vibe, interests, lifestyle).
- State: active (Tier 4 current), free slots, blocklist / don't-show-me list, past pairs, swipe history.

## 1. Pool eligibility
User is in the pool if: verified campus email, 18+, not paused, Tier 4 pulse current, and has at least one free slot.
Free slots = 2 - active matches - slots held empty (decliner rule D8).

## 2. Edge eligibility (hard filters, per pair A,B)
Pair is a candidate only if ALL are true:
- Mutual preference: A's preference includes B AND B's includes A.
- Age and distance ranges satisfied both ways.
- No DEALBREAKER mismatch.
- Not blocked, not on either don't-show-me list, not a past pair.
- Neither directly swiped "pass" on the other.

## 3. Directional compatibility score
For each question both answered, similarity sim_q in [0,1]:
- SAME: categorical = 1 if equal, else 0. Ordinal = 1 - |a-b| / range.
- NEAR: 1 - max(0, |a-b| - tol) / (range - tol), tol per question (P).
- COMPLEMENT: sim_q = Table_q[a][b], a hand-written pair table.

Weights: m_A(q) = 2 if A flagged q important, else 1 (D10).

    compat(A->B) = sum_q [ w_q * m_A(q) * sim_q ] / sum_q [ w_q * m_A(q) ]

Confidence: if the answered weight is low, shrink toward neutral 0.5:
    compat' = (n*compat + k*0.5) / (n + k), n = answered weight, k = (P)

    compat_mutual(A,B) = harmonic_mean( compat'(A->B), compat'(B->A) )   (D7)

**Gate:** compat_mutual >= theta_c = 0.60 (P), else no edge (D5).

## 4. Attraction signal
    att(A->B) = fit(p_A, f_B) scaled to [0,1]    (D11)
Start simple: cosine similarity of A's taste vector and B's features. Upgrade to a small model with more data.
- Direct evidence overrides: if A actually liked B in the classic deck, att = 1.0 (and a pass was already filtered in step 2).

    att_mutual(A,B) = harmonic_mean( att(A->B), att(B->A) )

**Floor:** both att(A->B) and att(B->A) >= theta_a = 0.30 (P), else no edge.

## 5. Edge weight (gate then rank, D5)
    W(A,B) = att_mutual + lambda * compat_mutual,    lambda = 0.25 (P)
Compatibility already passed the gate, so attraction does the ranking and compatibility acts as a tie-breaker.

## 6. Selection (b-matching, capacity = free slots, max 2)
1. Add a fairness boost: W' = W + beta * (starvation(A) + starvation(B)), where starvation grows for users who got 0 matches in recent cycles (beta (P)).
2. Cap how often any user can be selected in one cycle.
3. Sort edges by W' descending. Take an edge if both users still have capacity.
4. Optional improvement pass (swap edges if total weight rises), or an exact weighted b-matching solver later.
5. Never pad: users with no qualifying edge get 0 or 1 matches, not weak ones. Tell them honestly.
6. Random control arm (D17): for about 15% (P) of slots, choose a random pair that passes step 2 only. Tag these matches `control`.

## 7. After selection
- Create match, notify both (mutual, D7), start the 72h clock (D14), reminders at 24h, 48h, 66h.
- Run the date engine (D12) when chat starts; chat-lock rules per D19.

## 8. Decline and replacement (D8)
- Decliner: slot stays empty until the next cycle.
- Declined person: chooses wait or replacement now. Replacement = run steps 2-6 restricted to users with a free slot who did NOT just decline; the new pair is again mutual.
- Soft expiry with no plan: both slots freed.

## 9. Learning loop
- Log events (see ideation.md section 9). Update taste vector p_u from every swipe.
- Once there is enough data, fit weights (w_q, lambda, thresholds) against plan_locked, and compare against the control arm to check the algorithm beats random (H3).
- Retire or rewrite questions that never predict outcomes.

## 10. Pseudocode
```
each cycle:
  pool = [u for u in users if eligible(u) and free_slots(u) > 0]
  edges = []
  for A, B in pairs(pool):
      if not hard_filters_ok(A, B): continue
      c = harmonic(compat(A,B), compat(B,A))
      if c < THETA_C: continue
      a1, a2 = att(A,B), att(B,A)
      if min(a1, a2) < THETA_A: continue
      W = harmonic(a1, a2) + LAMBDA * c + fairness(A, B)
      edges.append((W, A, B))
  edges.sort(reverse=True)
  for W, A, B in edges:
      if free(A) > 0 and free(B) > 0 and not capped(A) and not capped(B):
          create_match(A, B)
  assign_control_arm(~15% of slots)
```

## 11. Open items
- Cycle length: run daily for users with free slots, or in fixed batches (e.g. every 4 days = 72h clock + 24h recovery)? Not decided.
- Question bank: factors and modes are now defined in factors.md (final question wording, exact tolerances and card/profile feature tags still to write).
- Feature tags for sample cards and for profiles.
- Thresholds theta_c, theta_a, lambda, k, beta: set after the 2-week baseline.
- Capacity rule for small preference groups (D6 fallback).
