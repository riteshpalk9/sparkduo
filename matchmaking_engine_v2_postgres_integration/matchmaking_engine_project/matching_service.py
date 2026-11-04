"""Application service: load profiles, run V2 ranking, and persist results.

The service deliberately accepts a repository object so the engine can be used
with tests or another persistence implementation without importing PostgreSQL.
"""
from __future__ import annotations

from math import asin, cos, radians, sin, sqrt
from typing import Any, Dict, List, Optional

from matchmaking_engine_v2 import UserProfile, rank_candidates


def haversine_km(point_a, point_b) -> Optional[float]:
    """Calculate great-circle distance between (latitude, longitude) pairs."""
    if point_a is None or point_b is None:
        return None
    lat1, lon1 = map(float, point_a)
    lat2, lon2 = map(float, point_b)
    if not all(-90 <= lat <= 90 for lat in (lat1, lat2)):
        raise ValueError("Latitude must be between -90 and 90")
    if not all(-180 <= lon <= 180 for lon in (lon1, lon2)):
        raise ValueError("Longitude must be between -180 and 180")
    earth_radius_km = 6371.0088
    d_lat = radians(lat2 - lat1)
    d_lon = radians(lon2 - lon1)
    a = sin(d_lat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(d_lon / 2) ** 2
    return 2 * earth_radius_km * asin(sqrt(min(1.0, a)))


def run_recommendations(
    repository: Any,
    user_id: str,
    *,
    candidate_limit: int = 300,
    top_n: int = 30,
    include_provisional: bool = False,
    calibration_factor_provider=None,
) -> List[Dict[str, Any]]:
    """Create and persist recommendations for one requesting user.

    This is requester-centric ranking, not a global two-sided allocation solver.
    Impressions should be recorded by the application only when a result is
    actually displayed to the user.
    """
    requester: Optional[UserProfile] = repository.get_profile(str(user_id))
    if requester is None:
        raise LookupError(f"Matchmaking profile not found: {user_id}")

    candidates = repository.find_candidate_profiles(str(user_id), limit=candidate_limit)
    requester_location = repository.get_coordinates(str(user_id))
    distance_map: Dict[str, float] = {}
    if requester_location is not None:
        for candidate in candidates:
            candidate_location = repository.get_coordinates(candidate.user_id)
            distance = haversine_km(requester_location, candidate_location)
            if distance is not None:
                distance_map[candidate.user_id] = distance

    results = rank_candidates(
        requester,
        candidates,
        distances_km=distance_map,
        top_n=top_n,
        include_provisional=include_provisional,
        calibration_factor_provider=calibration_factor_provider,
    )
    for result in results:
        repository.save_match_result(result)
    return results
