from __future__ import annotations

"""
Initialise the database schema.
Run once at startup or as a standalone script:
    python -m app.core.init_db
"""

import asyncio

from sqlalchemy import text

from app.core.database import Base, get_engine
from app.core.logging import get_logger, setup_logging
from app.models import orm  # noqa: F401 — registers all ORM models

logger = get_logger(__name__)


async def create_tables() -> None:
    engine = get_engine()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        # Seed default settings row if missing
        await conn.execute(
            text(
                """
                INSERT INTO app_settings (settings_data)
                SELECT '{"default_dialect":"postgresql","max_rows_per_query":1000,
                         "enable_execution_plans":true,"enable_index_suggestions":true,
                         "enable_cost_estimation":true,"llm_model":"claude-opus-4-5",
                         "theme":"system","auto_format_sql":true,"show_risk_flags":true}'::jsonb
                WHERE NOT EXISTS (SELECT 1 FROM app_settings)
                """
            )
        )
    logger.info("database_tables_created")


if __name__ == "__main__":
    setup_logging()
    asyncio.run(create_tables())
