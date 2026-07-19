from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_optimization_service
from app.core.database import get_db
from app.schemas.models import (
    ExecutionPlan,
    ExplainQueryRequest,
    OptimizationResult,
    OptimizeQueryRequest,
    CompareRequest,
)
from app.services.optimization import OptimizationService

router = APIRouter(prefix="/optimize", tags=["optimization"])


@router.post("/query", response_model=OptimizationResult)
async def optimize_query(
    body: OptimizeQueryRequest,
    session: AsyncSession = Depends(get_db),
    svc: OptimizationService = Depends(get_optimization_service),
) -> OptimizationResult:
    return await svc.optimize_query(
        session,
        body.query_text,
        body.schema_id,
        body.dialect,
        live_connection_string=body.live_connection_string,
    )


@router.post("/explain", response_model=ExecutionPlan)
async def explain_query(
    body: ExplainQueryRequest,
    session: AsyncSession = Depends(get_db),
    svc: OptimizationService = Depends(get_optimization_service),
) -> ExecutionPlan:
    return await svc.explain_query(
        session,
        body.query_text,
        body.schema_id,
        live_connection_string=body.live_connection_string,
    )


@router.post("/compare")
async def compare_plans(
    body: CompareRequest,
    session: AsyncSession = Depends(get_db),
    svc: OptimizationService = Depends(get_optimization_service),
) -> dict:
    return await svc.compare_plans(session, body.session_id)
