# FastAPI wrapper for the V2 matchmaking engine
"""Simple HTTP API exposing the V2 engine.

The service provides a single endpoint ``POST /score`` that receives two
user profiles (requester & candidate) and returns the full result dictionary
produced by :func:`matchmaking_engine_v2.score_pair`.

Only the fields required to instantiate :class:`matchmaking_engine_v2.UserProfile`
are validated via Pydantic.  Any additional/unknown fields are ignored – the
engine itself will raise validation errors if mandatory fields are missing.

This micro‑service is deliberately minimal so that we can later extend it with
features such as calibration hooks, flexible‑distance flags, authentication, …
"""

from __future__ import annotations

from typing import Any, Dict, Optional, Set

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

# Import the engine from the same package directory
import matchmaking_engine_v2

app = FastAPI(title="Matchmaking V2 Service", version="2.0.0")


class UserProfilePayload(BaseModel):
    """Pydantic model mirroring :class:`matchmaking_engine_v2.UserProfile`.

    Only the fields required for the engine are defined; defaults follow the
    engine's ``UserProfile.__post_init__`` checks.
    """

    user_id: str
    age: int
    gender: str
    interested_in_genders: Set[str] = Field(default_factory=set)
    min_preferred_age: int
    max_preferred_age: int
    attributes: Dict[str, Any] = Field(default_factory=dict)
    preferences: Dict[str, Any] = Field(default_factory=dict)
    max_distance_km: Optional[float] = None
    distance_mode: str = "flexible"  # "flexible" | "strict"
    blocked_user_ids: Set[str] = Field(default_factory=set)
    dealbreakers: Dict[str, Any] = Field(default_factory=dict)
    active: bool = True

    class Config:
        arbitrary_types_allowed = True
        json_encoders = {set: list}


class ScoreRequest(BaseModel):
    """Request body for ``POST /score``.

    ``distance_km`` can be supplied separately from the profiles; if omitted the
    engine will treat it as ``None`` and rely on each profile's ``max_distance_km``.
    """

    requester: UserProfilePayload
    candidate: UserProfilePayload
    distance_km: Optional[float] = None
    # Optional hook – not used yet but kept for future calibration integration
    calibration_factor: Optional[float] = None


@app.get("/health")
async def health() -> dict:
    """Simple health check – returns service version."""
    return {"status": "ok", "service": "matchmaking_v2", "version": matchmaking_engine_v2.MODEL_VERSION}

@app.post("/score")
async def score(request: ScoreRequest) -> Dict[str, Any]:
    """Score a matchmaking pair.

    The endpoint converts the incoming Pydantic models into the engine's
    ``UserProfile`` dataclasses, calls ``score_pair`` and returns the raw result
    dictionary (JSON‑serialisable).
    """
    try:
        # Convert the payloads into the engine's dataclass instances
        requester = matchmaking_engine_v2.UserProfile(**request.requester.dict())
        candidate = matchmaking_engine_v2.UserProfile(**request.candidate.dict())

        # ``calibration_factor`` is a simple scalar; the engine expects a callable,
        # so we wrap it when supplied.
        calibration_provider = None
        if request.calibration_factor is not None:
            def _provider(_a: matchmaking_engine_v2.UserProfile, _b: matchmaking_engine_v2.UserProfile) -> float:  # noqa: E501
                return request.calibration_factor
            calibration_provider = _provider

        result = matchmaking_engine_v2.score_pair(
            requester,
            candidate,
            distance_km=request.distance_km,
            calibration_factor_provider=calibration_provider,
        )
        return result
    except Exception as exc:  # pragma: no cover – surface engine validation errors
        raise HTTPException(status_code=400, detail=str(exc))


# The module can be run directly for local development:
#   uvicorn service:app --reload --port 8001

