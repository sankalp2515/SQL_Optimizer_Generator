from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_analytics_service
from app.core.database import get_db
from app.schemas.models import (
    AnalyticsExecuteRequest,
    AnalyticsQueryRequest,
    AnalyticsResult,
)
from app.services.analytics import AnalyticsService

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.post("/query", response_model=AnalyticsResult)
async def analytics_query(
    body: AnalyticsQueryRequest,
    session: AsyncSession = Depends(get_db),
    svc: AnalyticsService = Depends(get_analytics_service),
) -> AnalyticsResult:
    return await svc.translate_query(
        session,
        body.question,
        body.schema_id,
        body.dialect,
        body.max_rows or 100,
    )


@router.post("/execute", response_model=AnalyticsResult)
async def analytics_execute(
    body: AnalyticsExecuteRequest,
    session: AsyncSession = Depends(get_db),
    svc: AnalyticsService = Depends(get_analytics_service),
) -> AnalyticsResult:
    return await svc.execute_query(session, body.query_id)
