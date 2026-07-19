from __future__ import annotations

from uuid import uuid4

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundError, UnsafeSqlError, ValidationError
from app.core.logging import get_logger
from app.core.sql_safety import SqlSafetyError, validate_sql_safety
from app.models.orm import HistoryRecord, OptimizationRecord
from app.repositories import HistoryRepository, OptimizationRepository
from app.schemas.models import (
    BusinessImpact,
    ExecutionPlan,
    HistoryEntryType,
    IndexSuggestion,
    LLMBusinessImpact,
    LLMIndexSuggestion,
    LLMRiskFlag,
    OptimizationResult,
    OptimizationStatus,
    RiskFlagItem,
    SchemaMetadata,
    SqlDialect,
)
from app.services.live_plan import live_explain
from app.services.plan_builder import (
    DEFAULT_BASE_COST,
    build_execution_plan,
    estimated_execution_ms,
)
from app.services.ports import LLMProvider
from app.services.schema import SchemaService

logger = get_logger(__name__)


def _ensure_safe(sql: str, context: str = "") -> None:
    try:
        validate_sql_safety(sql)
    except SqlSafetyError as exc:
        message = f"{context}{exc}" if context else str(exc)
        raise UnsafeSqlError(message, detail=exc.pattern) from exc


def _coerce_risk_flags(raw: list[LLMRiskFlag]) -> list[RiskFlagItem]:
    return [RiskFlagItem(**f.model_dump()) for f in raw]


def _coerce_index_suggestions(raw: list[LLMIndexSuggestion]) -> list[IndexSuggestion]:
    results = []
    for item in raw:
        cols_str = ", ".join(item.columns)
        idx_name = f"{item.table_name}_{'_'.join(item.columns)}_idx"
        create_stmt = (
            f"CREATE INDEX CONCURRENTLY {idx_name}\n  ON {item.table_name} ({cols_str});"
        )
        results.append(
            IndexSuggestion(
                table_name=item.table_name,
                columns=item.columns,
                index_type="btree",
                estimated_speedup=item.estimated_speedup or 2.0,
                create_statement=create_stmt,
                rationale=item.rationale,
                estimated_improvement_pct=item.estimated_improvement_pct,
            )
        )
    return results


def _coerce_business_impacts(raw: list[LLMBusinessImpact]) -> list[BusinessImpact]:
    return [BusinessImpact(**b.model_dump()) for b in raw]


class OptimizationService:
    def __init__(
        self,
        llm: LLMProvider,
        schema_svc: SchemaService,
        optimization_repo: OptimizationRepository,
        history_repo: HistoryRepository,
    ) -> None:
        self._llm = llm
        self._schema_svc = schema_svc
        self._optimizations = optimization_repo
        self._history = history_repo

    async def optimize_query(
        self,
        session: AsyncSession,
        query_text: str,
        schema_id: str,
        dialect: SqlDialect,
        live_connection_string: str | None = None,
    ) -> OptimizationResult:
        _ensure_safe(query_text)

        schema: SchemaMetadata = await self._schema_svc.get(session, schema_id)
        llm_result = await self._llm.optimize_query(query_text, schema, dialect)
        _ensure_safe(llm_result.query, context="LLM produced an unsafe optimized query: ")

        # Try real EXPLAIN plans first; fall back to estimates on any failure.
        plan_source = "estimated"
        plan_message: str | None = None
        plan_before = plan_after = None
        if live_connection_string:
            try:
                plan_before = await live_explain(live_connection_string, query_text)
                plan_after = await live_explain(live_connection_string, llm_result.query)
                plan_source = "live"
                plan_message = "Plans from EXPLAIN on your database (query never executed)."
            except Exception as exc:
                plan_before = plan_after = None
                plan_message = f"Live EXPLAIN unavailable ({exc}) — showing estimates."
                logger.warning("live_explain_failed", error=str(exc))

        if plan_source == "live" and plan_before and plan_after:
            base_cost = plan_before.total_cost or DEFAULT_BASE_COST
            optimized_cost = plan_after.total_cost
            cost_reduction = (
                round((base_cost - optimized_cost) / base_cost * 100, 1)
                if base_cost > 0
                else 0.0
            )
            base_exec_ms = estimated_execution_ms(base_cost)
            optimized_exec_ms = estimated_execution_ms(optimized_cost)
        else:
            cost_reduction = llm_result.estimated_cost_reduction_pct or 20.0
            base_cost = DEFAULT_BASE_COST
            optimized_cost = base_cost * (1 - cost_reduction / 100)
            base_exec_ms = estimated_execution_ms(base_cost)
            optimized_exec_ms = estimated_execution_ms(optimized_cost)
            plan_before = build_execution_plan(query_text, base_cost, round(base_exec_ms, 1))
            plan_after = build_execution_plan(
                llm_result.query, optimized_cost, round(optimized_exec_ms, 1)
            )

        risk_flags = _coerce_risk_flags(llm_result.risk_flags)
        index_suggestions = _coerce_index_suggestions(llm_result.index_suggestions)
        business_impacts = _coerce_business_impacts(llm_result.business_impacts)

        # Fallback business impact if LLM didn't provide any
        if not business_impacts:
            business_impacts = [
                BusinessImpact(
                    category="performance",
                    summary=f"{cost_reduction:.0f}% planner cost reduction",
                    detail=(
                        f"Estimated cost drops from {base_cost:,.0f} "
                        f"to {optimized_cost:,.0f} planner units."
                    ),
                    estimated_saving_pct=cost_reduction,
                )
            ]

        session_id = str(uuid4())

        result = OptimizationResult(
            session_id=session_id,
            trace_id=str(uuid4()),
            original_sql=query_text,
            optimized_sql=llm_result.query,
            dialect=dialect,
            confidence_score=llm_result.confidence_score,
            plan_before=plan_before,
            plan_after=plan_after,
            risk_flags=risk_flags,
            index_suggestions=index_suggestions,
            business_impacts=business_impacts,
            explanation=llm_result.explanation,
            optimization_techniques=llm_result.optimization_techniques,
            cost_reduction_pct=round(cost_reduction, 1),
            execution_time_delta_ms=round(optimized_exec_ms - base_exec_ms, 1),
            schema_id=schema_id,
            status=OptimizationStatus.completed,
            plan_source=plan_source,
            plan_message=plan_message,
        )

        self._optimizations.add(
            session,
            OptimizationRecord(
                id=str(uuid4()),
                session_id=session_id,
                original_query=query_text,
                optimized_query=llm_result.query,
                explanation=llm_result.explanation,
                risk_flags=[rf.model_dump(by_alias=True) for rf in risk_flags],
                suggestions=[],
                index_suggestions=[s.model_dump(by_alias=True) for s in index_suggestions],
                estimated_cost_reduction_pct=cost_reduction,
                dialect=dialect.value,
                schema_id=schema_id,
                status=result.status.value,
                plan_before=plan_before.model_dump(by_alias=True),
                plan_after=plan_after.model_dump(by_alias=True),
            ),
        )
        self._history.add(
            session,
            HistoryRecord(
                type=HistoryEntryType.optimization.value,
                query_text=query_text,
                result_summary=llm_result.explanation[:200],
                schema_id=schema_id,
                schema_name=schema.name,
                dialect=dialect.value,
                metadata_json={
                    "session_id": session_id,
                    "confidence_score": llm_result.confidence_score,
                    "cost_reduction_pct": round(cost_reduction, 1),
                },
            ),
        )
        await session.flush()

        logger.info(
            "query_optimized",
            session_id=session_id,
            cost_reduction_pct=cost_reduction,
        )
        return result

    async def explain_query(
        self,
        session: AsyncSession,
        query_text: str,
        schema_id: str,
        live_connection_string: str | None = None,
    ) -> ExecutionPlan:
        _ensure_safe(query_text)

        schema: SchemaMetadata = await self._schema_svc.get(session, schema_id)
        if live_connection_string:
            # Explicit explain request: surface failures instead of guessing.
            try:
                plan = await live_explain(live_connection_string, query_text)
            except Exception as exc:
                raise ValidationError(f"Live EXPLAIN failed: {exc}") from exc
        else:
            plan = build_execution_plan(query_text, DEFAULT_BASE_COST, 2841.7)

        self._history.add(
            session,
            HistoryRecord(
                type=HistoryEntryType.explain.value,
                query_text=query_text,
                result_summary=f"EXPLAIN plan generated — total cost: {plan.total_cost:.1f}",
                schema_id=schema_id,
                schema_name=schema.name,
                dialect=None,
                metadata_json={"plan_id": plan.plan_id},
            ),
        )
        await session.flush()

        logger.info("query_explained", plan_id=plan.plan_id, total_cost=plan.total_cost)
        return plan

    async def compare_plans(
        self,
        session: AsyncSession,
        session_id: str,
    ) -> dict:
        row = await self._optimizations.get_by_session_id(session, session_id)
        if not row:
            raise NotFoundError(
                f"No optimization session found for session_id '{session_id}'."
            )

        plan_before = ExecutionPlan.model_validate(row.plan_before)
        plan_after = ExecutionPlan.model_validate(row.plan_after)
        cost_before = plan_before.total_cost
        cost_after = plan_after.total_cost
        cost_reduction_pct = (
            round((cost_before - cost_after) / cost_before * 100, 2)
            if cost_before > 0
            else 0.0
        )

        return {
            "planBefore": plan_before.model_dump(by_alias=True),
            "planAfter": plan_after.model_dump(by_alias=True),
            "costReductionPct": cost_reduction_pct,
        }
