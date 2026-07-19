"""Real execution plans via EXPLAIN (FORMAT JSON) on a user connection.

Safety contract:
- Only plain EXPLAIN is issued (never EXPLAIN ANALYZE), so the query is
  planned but NEVER executed — no data is read, no time is spent scanning.
- The SQL has already passed the read-only safety validator upstream.
- A statement timeout bounds pathological planning time.
- The connection string is used per-request and never persisted or logged.
"""

from __future__ import annotations

import json

from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.logging import get_logger
from app.schemas.models import ExecutionPlan, SqlDialect
from app.services.introspection import normalize_connection_url

logger = get_logger(__name__)

STATEMENT_TIMEOUT_MS = 5000


def _flatten_plan(node: dict, depth: int = 0, out: list | None = None) -> list[dict]:
    """Depth-first flatten of the Postgres plan tree into UI-friendly nodes."""
    if out is None:
        out = []
    out.append(
        {
            "nodeType": node.get("Node Type", "Unknown"),
            "cost": round(float(node.get("Total Cost", 0)), 2),
            "rows": int(node.get("Plan Rows", 0)),
            "width": int(node.get("Plan Width", 0)),
            "depth": depth,
            "relation": node.get("Relation Name"),
        }
    )
    for child in node.get("Plans", []) or []:
        _flatten_plan(child, depth + 1, out)
    return out


async def live_explain(connection_string: str, sql: str) -> ExecutionPlan:
    """Run EXPLAIN (FORMAT JSON) and convert to an ExecutionPlan.

    Raises on any failure — callers decide whether to fall back.
    """
    url, dialect = normalize_connection_url(connection_string)
    if dialect != SqlDialect.postgresql:
        raise ValueError("Live EXPLAIN currently supports PostgreSQL only.")

    sql = sql.strip().rstrip(";")

    engine = create_async_engine(url, pool_pre_ping=False, connect_args={"timeout": 10})
    try:
        async with engine.connect() as conn:
            await conn.execute(text(f"SET statement_timeout = {STATEMENT_TIMEOUT_MS}"))
            result = await conn.execute(text(f"EXPLAIN (FORMAT JSON) {sql}"))
            raw = result.scalar()
    finally:
        await engine.dispose()

    payload = raw if isinstance(raw, list) else json.loads(raw)
    root = payload[0]["Plan"]
    nodes = _flatten_plan(root)

    plan = ExecutionPlan(
        total_cost=round(float(root.get("Total Cost", 0)), 2),
        estimated_rows=int(root.get("Plan Rows", 0)),
        planning_time=None,
        execution_time=None,
        plan_nodes=nodes,
        raw_plan=json.dumps(payload, indent=2)[:8000],
    )
    logger.info("live_explain_ok", total_cost=plan.total_cost, nodes=len(nodes))
    return plan
