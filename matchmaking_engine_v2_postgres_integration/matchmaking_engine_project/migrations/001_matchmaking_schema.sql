-- Matchmaking Engine V2 relational schema (PostgreSQL 14+).
-- This schema is isolated under `matchmaking` to avoid colliding with an app's
-- existing users/auth schema. `user_id` is TEXT so it can store UUIDs, numeric
-- IDs, or stringified external IDs without duplicating the app's user table.

BEGIN;

CREATE SCHEMA IF NOT EXISTS matchmaking;

CREATE TABLE IF NOT EXISTS matchmaking.profiles (
    user_id TEXT PRIMARY KEY,
    birth_date DATE NOT NULL,
    gender_identity TEXT NOT NULL,
    interested_in_genders TEXT[] NOT NULL DEFAULT '{}',
    min_preferred_age SMALLINT NOT NULL DEFAULT 18,
    max_preferred_age SMALLINT NOT NULL DEFAULT 99,
    max_distance_km NUMERIC(8,2),
    distance_mode TEXT NOT NULL DEFAULT 'flexible'
        CHECK (distance_mode IN ('strict', 'flexible')),
    -- Private matching-only coordinates. Never expose these in public profile APIs.
    latitude NUMERIC(9,6),
    longitude NUMERIC(9,6),
    location_label TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT profiles_adult_date CHECK (birth_date <= CURRENT_DATE - INTERVAL '18 years'),
    CONSTRAINT profiles_age_range CHECK (
        min_preferred_age >= 18 AND max_preferred_age >= min_preferred_age AND max_preferred_age <= 120
    ),
    CONSTRAINT profiles_distance_nonnegative CHECK (max_distance_km IS NULL OR max_distance_km >= 0),
    CONSTRAINT profiles_latitude_valid CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
    CONSTRAINT profiles_longitude_valid CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
    CONSTRAINT profiles_coordinates_together CHECK ((latitude IS NULL) = (longitude IS NULL))
);

CREATE INDEX IF NOT EXISTS profiles_active_idx ON matchmaking.profiles (is_active, updated_at DESC);
CREATE INDEX IF NOT EXISTS profiles_birth_date_idx ON matchmaking.profiles (birth_date);

CREATE TABLE IF NOT EXISTS matchmaking.questions (
    question_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    question_key TEXT NOT NULL,
    question_version INTEGER NOT NULL DEFAULT 1,
    module_key TEXT NOT NULL,
    prompt TEXT NOT NULL,
    answer_type TEXT NOT NULL CHECK (answer_type IN (
        'single_choice', 'multi_choice', 'scale', 'numeric', 'text', 'date', 'importance_only'
    )),
    answer_role TEXT NOT NULL CHECK (answer_role IN (
        'attribute', 'partner_preference', 'exploratory', 'feedback'
    )),
    engine_key TEXT,
    is_required BOOLEAN NOT NULL DEFAULT FALSE,
    importance_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    non_negotiable_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    scale_min NUMERIC(12,4),
    scale_max NUMERIC(12,4),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    help_text TEXT,
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT questions_key_version_unique UNIQUE (question_key, question_version),
    CONSTRAINT questions_scoring_key_required CHECK (
        (answer_role IN ('attribute', 'partner_preference') AND engine_key IS NOT NULL)
        OR answer_role IN ('exploratory', 'feedback')
    ),
    CONSTRAINT questions_importance_only_preference CHECK (
        answer_type <> 'importance_only' OR (answer_role = 'partner_preference' AND importance_enabled)
    ),
    CONSTRAINT questions_scale_bounds CHECK (
        (scale_min IS NULL AND scale_max IS NULL) OR
        (scale_min IS NOT NULL AND scale_max IS NOT NULL AND scale_min <= scale_max)
    )
);

CREATE INDEX IF NOT EXISTS questions_active_feature_idx
    ON matchmaking.questions (is_active, answer_role, engine_key);
CREATE UNIQUE INDEX IF NOT EXISTS questions_one_active_version_idx
    ON matchmaking.questions (question_key) WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS matchmaking.question_options (
    option_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    question_id BIGINT NOT NULL REFERENCES matchmaking.questions(question_id) ON DELETE CASCADE,
    option_key TEXT NOT NULL,
    label TEXT NOT NULL,
    display_order SMALLINT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    CONSTRAINT question_options_unique UNIQUE (question_id, option_key),
    CONSTRAINT question_options_question_option_unique UNIQUE (question_id, option_id)
);

CREATE TABLE IF NOT EXISTS matchmaking.user_answers (
    answer_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES matchmaking.profiles(user_id) ON DELETE CASCADE,
    question_id BIGINT NOT NULL REFERENCES matchmaking.questions(question_id) ON DELETE RESTRICT,
    response_status TEXT NOT NULL DEFAULT 'answered'
        CHECK (response_status IN ('answered', 'unsure', 'skipped', 'no_preference', 'prefer_not_to_answer')),
    numeric_value NUMERIC(12,4),
    text_value TEXT,
    date_value DATE,
    importance SMALLINT NOT NULL DEFAULT 3 CHECK (importance BETWEEN 0 AND 5),
    non_negotiable BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT user_answers_one_current_per_question UNIQUE (user_id, question_id),
    CONSTRAINT user_answers_id_question_unique UNIQUE (answer_id, question_id),
    CONSTRAINT user_answers_non_answer_has_no_scalar CHECK (
        response_status = 'answered' OR
        (numeric_value IS NULL AND text_value IS NULL AND date_value IS NULL)
    ),
    CONSTRAINT user_answers_no_preference_zero_importance CHECK (
        response_status <> 'no_preference' OR importance = 0
    )
);

CREATE INDEX IF NOT EXISTS user_answers_user_idx ON matchmaking.user_answers(user_id);
CREATE INDEX IF NOT EXISTS user_answers_question_idx ON matchmaking.user_answers(question_id);

CREATE TABLE IF NOT EXISTS matchmaking.user_answer_options (
    answer_id BIGINT NOT NULL,
    question_id BIGINT NOT NULL,
    option_id BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (answer_id, option_id),
    CONSTRAINT answer_options_answer_question_fk
        FOREIGN KEY (answer_id, question_id)
        REFERENCES matchmaking.user_answers(answer_id, question_id) ON DELETE CASCADE,
    CONSTRAINT answer_options_option_question_fk
        FOREIGN KEY (question_id, option_id)
        REFERENCES matchmaking.question_options(question_id, option_id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS user_answer_options_question_idx
    ON matchmaking.user_answer_options(question_id, option_id);

-- Enforce selected-option semantics and ensure options are only used for choice questions.
CREATE OR REPLACE FUNCTION matchmaking.validate_answer_option()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_answer_status TEXT;
    v_answer_type TEXT;
    v_existing_count INTEGER;
BEGIN
    SELECT ua.response_status, q.answer_type
      INTO v_answer_status, v_answer_type
      FROM matchmaking.user_answers ua
      JOIN matchmaking.questions q ON q.question_id = ua.question_id
     WHERE ua.answer_id = NEW.answer_id AND ua.question_id = NEW.question_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Answer % does not belong to question %', NEW.answer_id, NEW.question_id;
    END IF;
    IF v_answer_status <> 'answered' THEN
        RAISE EXCEPTION 'Options can only be selected for response_status=answered';
    END IF;
    IF v_answer_type NOT IN ('single_choice', 'multi_choice') THEN
        RAISE EXCEPTION 'Question type % does not accept option selections', v_answer_type;
    END IF;
    IF v_answer_type = 'single_choice' THEN
        SELECT COUNT(*) INTO v_existing_count
          FROM matchmaking.user_answer_options
         WHERE answer_id = NEW.answer_id AND option_id <> NEW.option_id;
        IF v_existing_count > 0 THEN
            RAISE EXCEPTION 'Single-choice answer % cannot have multiple options', NEW.answer_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_answer_options_validate ON matchmaking.user_answer_options;
CREATE TRIGGER user_answer_options_validate
BEFORE INSERT OR UPDATE ON matchmaking.user_answer_options
FOR EACH ROW EXECUTE FUNCTION matchmaking.validate_answer_option();

CREATE TABLE IF NOT EXISTS matchmaking.user_dealbreakers (
    dealbreaker_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES matchmaking.profiles(user_id) ON DELETE CASCADE,
    feature_key TEXT NOT NULL,
    disallowed_values JSONB NOT NULL DEFAULT '[]'::jsonb,
    min_threshold NUMERIC(12,4),
    max_threshold NUMERIC(12,4),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT user_dealbreakers_user_feature_unique UNIQUE (user_id, feature_key),
    CONSTRAINT user_dealbreakers_bounds CHECK (
        min_threshold IS NULL OR max_threshold IS NULL OR min_threshold <= max_threshold
    )
);
CREATE INDEX IF NOT EXISTS user_dealbreakers_user_idx
    ON matchmaking.user_dealbreakers(user_id, is_active);

CREATE TABLE IF NOT EXISTS matchmaking.user_blocks (
    blocker_user_id TEXT NOT NULL REFERENCES matchmaking.profiles(user_id) ON DELETE CASCADE,
    blocked_user_id TEXT NOT NULL REFERENCES matchmaking.profiles(user_id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (blocker_user_id, blocked_user_id),
    CONSTRAINT user_blocks_no_self CHECK (blocker_user_id <> blocked_user_id)
);

CREATE TABLE IF NOT EXISTS matchmaking.scoring_model_versions (
    model_version TEXT PRIMARY KEY,
    relationship_goal TEXT NOT NULL DEFAULT 'serious_long_term',
    category_weights JSONB NOT NULL,
    parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    activated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS matchmaking.user_match_scores (
    match_score_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_low_id TEXT NOT NULL REFERENCES matchmaking.profiles(user_id) ON DELETE CASCADE,
    user_high_id TEXT NOT NULL REFERENCES matchmaking.profiles(user_id) ON DELETE CASCADE,
    model_version TEXT NOT NULL REFERENCES matchmaking.scoring_model_versions(model_version),
    eligibility_status TEXT NOT NULL CHECK (eligibility_status IN ('eligible', 'not_eligible', 'needs_information')),
    mutual_profile_fit NUMERIC(6,2),
    final_match_score NUMERIC(6,2),
    evidence_status TEXT,
    result_json JSONB NOT NULL,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT user_match_scores_distinct_users CHECK (user_low_id <> user_high_id),
    CONSTRAINT user_match_scores_pair_model_unique UNIQUE (user_low_id, user_high_id, model_version)
);
CREATE INDEX IF NOT EXISTS user_match_scores_rank_idx
    ON matchmaking.user_match_scores(user_low_id, model_version, final_match_score DESC)
    WHERE eligibility_status = 'eligible';
CREATE INDEX IF NOT EXISTS user_match_scores_reverse_rank_idx
    ON matchmaking.user_match_scores(user_high_id, model_version, final_match_score DESC)
    WHERE eligibility_status = 'eligible';

CREATE TABLE IF NOT EXISTS matchmaking.match_events (
    event_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_user_id TEXT NOT NULL REFERENCES matchmaking.profiles(user_id) ON DELETE CASCADE,
    target_user_id TEXT NOT NULL REFERENCES matchmaking.profiles(user_id) ON DELETE CASCADE,
    event_type TEXT NOT NULL CHECK (event_type IN (
        'impression', 'like', 'pass', 'mutual_like', 'conversation_started',
        'conversation_continued', 'meetup_intent', 'post_date_feedback', 'block', 'report'
    )),
    model_version TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT match_events_no_self CHECK (actor_user_id <> target_user_id)
);
CREATE INDEX IF NOT EXISTS match_events_actor_time_idx
    ON matchmaking.match_events(actor_user_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS match_events_pair_time_idx
    ON matchmaking.match_events(actor_user_id, target_user_id, occurred_at DESC);

COMMIT;
