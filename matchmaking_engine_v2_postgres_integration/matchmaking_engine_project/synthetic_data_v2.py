"""Deterministic synthetic profiles for exercising Matchmaking Engine V2.

Synthetic data is for software testing only. It must never be used to claim
psychological validity, train production models, or represent real users.
"""
from __future__ import annotations

import random
from typing import List

from matchmaking_engine_v2 import AnswerStatus, PreferenceAnswer, UserProfile


RELATIONSHIP_GOALS = ["marriage_oriented", "serious_long_term", "open_to_long_term"]
TIMELINES = ["soon", "within_1_year", "in_1_to_3_years", "no_fixed_timeline"]
YES_NO = ["yes", "no", "unsure"]
FAMILY = ["limited", "advice", "shared", "strong"]
FINANCIAL = ["frugal_saver", "balanced_planner", "experience_investor", "spontaneous_spender"]
INDEPENDENCE = ["high_autonomy", "interdependent", "deeply_blended"]
HOUSEHOLD = ["strictly_egalitarian", "flexible_by_schedule", "specialized_roles"]
CAREER = ["career_primary", "balanced_harmony", "relationship_family_primary"]
COMMUNICATION = ["low", "moderate", "high", "very_high"]
CONFLICT = ["talk_immediately", "reflect_then_talk", "take_space_return", "avoid_discussion"]
SOCIAL = ["quiet", "mixed", "social", "very_social"]
ROUTINE = ["very_flexible", "somewhat_flexible", "structured", "highly_structured"]
INTERESTS = ["hiking", "cooking", "music", "travel", "reading", "photography", "fitness", "gaming", "art", "gardening"]
SUPPORT = ["listen", "talk", "reassurance", "practical_help", "space"]
AFFECTION = ["words", "quality_time", "physical_affection", "acts_of_service", "thoughtful_gifts"]


def generate_synthetic_profiles(count: int = 30, seed: int = 42) -> List[UserProfile]:
    """Generate a repeatable set of plausible-shaped (not psychologically valid) profiles."""
    if count < 2:
        raise ValueError("count must be at least 2")
    rng = random.Random(seed)
    profiles: List[UserProfile] = []
    for index in range(count):
        gender = "female" if index % 2 == 0 else "male"
        interested = "male" if gender == "female" else "female"
        age = rng.randint(23, 42)
        attrs = {
            "relationship_goal": rng.choice(RELATIONSHIP_GOALS),
            "commitment_timeline": rng.choice(TIMELINES),
            "marriage_preference": rng.choice(YES_NO),
            "children_preference": rng.choice(YES_NO),
            "family_involvement": rng.choice(FAMILY),
            "financial_style": rng.choice(FINANCIAL),
            "independence_balance": rng.choice(INDEPENDENCE),
            "household_division": rng.choice(HOUSEHOLD),
            "career_relationship_priority": rng.choice(CAREER),
            "communication_frequency": rng.choice(COMMUNICATION),
            "conflict_resolution_style": rng.choice(CONFLICT),
            "social_style": rng.choice(SOCIAL),
            "shared_time_preference": rng.choice(COMMUNICATION),
            "routine_preference": rng.choice(ROUTINE),
            "interests": rng.sample(INTERESTS, k=rng.randint(2, 5)),
            "offered_support_modes": rng.sample(SUPPORT, k=rng.randint(1, 3)),
            "expressed_affection_modes": rng.sample(AFFECTION, k=rng.randint(1, 3)),
        }

        prefs = {}
        def add(key: str, value, importance: int | None = None, non_negotiable: bool = False):
            importance_value = importance if importance is not None else rng.randint(2, 5)
            status = AnswerStatus.ANSWERED
            # Some questions are deliberately unanswered/no-preference to exercise coverage.
            status_roll = rng.random()
            if status_roll < .035:
                status, value, importance_value = AnswerStatus.SKIPPED, None, 0
            elif status_roll < .07:
                status, value, importance_value = AnswerStatus.NO_PREFERENCE, None, 0
            prefs[key] = PreferenceAnswer(key, status, value, importance_value, non_negotiable)

        add("relationship_goal", rng.choice(RELATIONSHIP_GOALS), importance=5)
        add("commitment_timeline", rng.choice(TIMELINES))
        marriage_want = rng.choice(["yes", "no", "unsure"])
        add("marriage_preference", marriage_want, importance=5,
            non_negotiable=(marriage_want in {"yes", "no"} and rng.random() < .12))
        children_want = rng.choice(["yes", "no", "unsure"])
        add("children_preference", children_want, importance=5,
            non_negotiable=(children_want in {"yes", "no"} and rng.random() < .15))
        add("family_involvement", rng.choice(FAMILY))
        add("financial_style", rng.choice(FINANCIAL))
        add("independence_balance", rng.choice(INDEPENDENCE))
        add("household_division", rng.choice(HOUSEHOLD))
        add("career_relationship_priority", rng.choice(CAREER))
        add("communication_frequency", rng.choice(COMMUNICATION))
        add("conflict_resolution_style", rng.choice(CONFLICT))
        add("social_style_pair_fit", None)
        add("shared_time_preference", rng.choice(COMMUNICATION))
        add("routine_preference", rng.choice(ROUTINE))
        add("shared_hobbies", rng.sample(INTERESTS, k=rng.randint(2, 5)))
        add("preferred_support_modes", rng.sample(SUPPORT, k=rng.randint(1, 3)))
        add("preferred_affection_modes", rng.sample(AFFECTION, k=rng.randint(1, 3)))

        profiles.append(UserProfile(
            user_id=f"synthetic_{index + 1:03d}",
            age=age,
            gender=gender,
            interested_in_genders={interested},
            min_preferred_age=22,
            max_preferred_age=45,
            attributes=attrs,
            preferences=prefs,
            max_distance_km=60.0,
            distance_mode="flexible",
        ))
    return profiles
