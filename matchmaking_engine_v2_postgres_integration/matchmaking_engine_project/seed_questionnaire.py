"""Seed the V2 questionnaire catalogue and scoring-model metadata into PostgreSQL.

Requires psycopg 3. Run after migrations/001_matchmaking_schema.sql.
"""
from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, Dict

from matchmaking_engine_v2 import CATEGORY_WEIGHTS, IMPORTANCE_POWER, MODEL_VERSION

CATALOG_PATH = Path(__file__).with_name("questionnaire_catalog_v2.json")


def seed_catalog(connection: Any, catalog_path: Path = CATALOG_PATH) -> int:
    payload = json.loads(catalog_path.read_text(encoding="utf-8"))
    inserted = 0

    with connection.transaction():
        for question in payload["questions"]:
            connection.execute(
                "UPDATE matchmaking.questions SET is_active = FALSE WHERE question_key = %s AND question_version <> %s",
                (question['question_key'], question['question_version']),
            )
            row = connection.execute(
                """
                INSERT INTO matchmaking.questions (
                    question_key, question_version, module_key, prompt, answer_type,
                    answer_role, engine_key, is_required, importance_enabled,
                    non_negotiable_enabled, scale_min, scale_max, is_active, help_text, config
                ) VALUES (
                    %(question_key)s, %(question_version)s, %(module_key)s, %(prompt)s,
                    %(answer_type)s, %(answer_role)s, %(engine_key)s, %(required)s,
                    %(importance_enabled)s, %(non_negotiable_enabled)s, %(scale_min)s, %(scale_max)s,
                    %(is_active)s, %(help_text)s, '{}'::jsonb
                )
                ON CONFLICT (question_key, question_version) DO UPDATE SET
                    module_key = EXCLUDED.module_key,
                    prompt = EXCLUDED.prompt,
                    answer_type = EXCLUDED.answer_type,
                    answer_role = EXCLUDED.answer_role,
                    engine_key = EXCLUDED.engine_key,
                    is_required = EXCLUDED.is_required,
                    importance_enabled = EXCLUDED.importance_enabled,
                    non_negotiable_enabled = EXCLUDED.non_negotiable_enabled,
                    scale_min = EXCLUDED.scale_min,
                    scale_max = EXCLUDED.scale_max,
                    is_active = EXCLUDED.is_active,
                    help_text = EXCLUDED.help_text,
                    updated_at = NOW()
                RETURNING question_id
                """,
                {**question, 'scale_min': question.get('scale_min'), 'scale_max': question.get('scale_max')},
            ).fetchone()
            question_id = row["question_id"] if isinstance(row, dict) else row[0]
            inserted += 1
            connection.execute(
                "UPDATE matchmaking.question_options SET is_active = FALSE WHERE question_id = %s",
                (question_id,),
            )

            for option in question.get("options", []):
                connection.execute(
                    """
                    INSERT INTO matchmaking.question_options (
                        question_id, option_key, label, display_order
                    ) VALUES (%s, %s, %s, %s)
                    ON CONFLICT (question_id, option_key) DO UPDATE SET
                        label = EXCLUDED.label,
                        display_order = EXCLUDED.display_order,
                        is_active = TRUE
                    """,
                    (question_id, option["option_key"], option["label"], option["display_order"]),
                )

        model_config: Dict[str, Any] = {
            "importance_power": IMPORTANCE_POWER,
            "distance_sigma_fraction": 0.25,
            "distance_hard_cap_multiplier": 1.40,
            "standard_coverage_threshold": 0.70,
            "provisional_coverage_threshold": 0.40,
            "minimum_sufficient_categories": 3,
            "minimum_provisional_categories": 2,
            "calibration_limit": 0.15,
        }
        connection.execute("UPDATE matchmaking.scoring_model_versions SET is_active = FALSE WHERE model_version <> %s", (MODEL_VERSION,))
        connection.execute(
            """
            INSERT INTO matchmaking.scoring_model_versions (
                model_version, relationship_goal, category_weights, parameters, is_active, activated_at
            ) VALUES (%s, 'serious_long_term', %s::jsonb, %s::jsonb, TRUE, NOW())
            ON CONFLICT (model_version) DO UPDATE SET
                relationship_goal = EXCLUDED.relationship_goal,
                category_weights = EXCLUDED.category_weights,
                parameters = EXCLUDED.parameters,
                is_active = TRUE,
                activated_at = NOW()
            """,
            (MODEL_VERSION, json.dumps(CATEGORY_WEIGHTS), json.dumps(model_config)),
        )
    return inserted


def main() -> None:
    dsn = os.environ.get("MATCHMAKING_DATABASE_URL")
    if not dsn:
        raise SystemExit("Set MATCHMAKING_DATABASE_URL before seeding the questionnaire.")
    try:
        import psycopg
        from psycopg.rows import dict_row
    except ImportError as exc:
        raise SystemExit("Install PostgreSQL dependencies: pip install -r requirements-postgres.txt") from exc

    with psycopg.connect(dsn, row_factory=dict_row) as conn:
        count = seed_catalog(conn)
    print(f"Seeded/updated {count} questionnaire questions and scoring model {MODEL_VERSION}.")


if __name__ == "__main__":
    main()
