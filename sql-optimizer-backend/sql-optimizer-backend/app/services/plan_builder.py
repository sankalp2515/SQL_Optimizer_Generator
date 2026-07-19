"""Pure execution-plan synthesis — no I/O, no framework imports.

NOTE: plans are representative estimates for UI display, not real
EXPLAIN output. All cost figures derive from DEFAULT_BASE_COST until
real plan capture is implemented.
"""

from __future__ import annotations

from app.schemas.models import ExecutionPlan

# Planner-cost baseline used for every synthesized plan.
DEFAULT_BASE_COST = 12500.0
# Rough ms of execution time per planner cost unit.
MS_PER_COST_UNIT = 0.22


def build_execution_plan(
    query: str, total_cost: float, execution_time_ms: float
) -> ExecutionPlan:
    """Build a representative ExecutionPlan for display in the frontend."""
    if "JOIN" in query.upper():
        nodes = [
            {"nodeType": "Limit", "cost": total_cost, "rows": 100, "width": 48},
            {"nodeType": "Sort", "cost": total_cost * 0.99, "rows": int(total_cost / 10), "width": 48},
            {"nodeType": "Hash Join", "cost": total_cost * 0.8, "rows": int(total_cost / 10), "width": 48},
            {"nodeType": "Seq Scan", "cost": total_cost * 0.5, "rows": int(total_cost / 5), "width": 32},
            {"nodeType": "Hash", "cost": total_cost * 0.25, "rows": int(total_cost / 20), "width": 24},
        ]
    else:
        nodes = [
            {"nodeType": "Limit", "cost": total_cost, "rows": 100, "width": 32},
            {"nodeType": "Seq Scan", "cost": total_cost * 0.95, "rows": int(total_cost / 5), "width": 32},
        ]
    return ExecutionPlan(
        total_cost=total_cost,
        estimated_rows=int(total_cost / 10),
        planning_time=round(total_cost * 0.001, 2),
        execution_time=execution_time_ms,
        plan_nodes=nodes,
        raw_plan=f"(cost=0.00..{total_cost:.2f} rows={int(total_cost / 10)} width=32)",
    )


def estimated_execution_ms(cost: float) -> float:
    return cost * MS_PER_COST_UNIT
