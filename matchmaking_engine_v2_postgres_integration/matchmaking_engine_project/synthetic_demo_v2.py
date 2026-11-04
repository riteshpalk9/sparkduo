"""Run a small ranking demo over 30 deterministic synthetic profiles."""
from __future__ import annotations

import json
import random
from pathlib import Path

from matchmaking_engine_v2 import rank_candidates
from synthetic_data_v2 import generate_synthetic_profiles


profiles = generate_synthetic_profiles(count=30, seed=42)
requester = profiles[0]
# Distances are synthetic test values, not real geographic data.
rng = random.Random(123)
distances = {p.user_id: float(rng.randint(3, 80)) for p in profiles if p.user_id != requester.user_id}
ranked = rank_candidates(
    requester,
    profiles,
    distances_km=distances,
    top_n=10,
    include_provisional=True,
)

output = {
    "note": "Synthetic software-test data only; not evidence of recommendation quality.",
    "requester": requester.user_id,
    "profiles_generated": len(profiles),
    "ranked_candidates": ranked,
}
Path(__file__).with_name("synthetic_ranking_demo_v2.json").write_text(
    json.dumps(output, indent=2) + "\n", encoding="utf-8"
)
print(f"Generated {len(profiles)} profiles; ranked {len(ranked)} candidates for {requester.user_id}.")
for item in ranked[:5]:
    print(item["user_b_id"], item["final_match_score"], item["evidence_status"])
