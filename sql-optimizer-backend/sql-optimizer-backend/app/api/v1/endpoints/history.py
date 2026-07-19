from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_history_service
from app.core.database import get_db
from app.schemas.models import HistoryEntry
from app.services.history import HistoryService

router = APIRouter(prefix="/history", tags=["history"])


@router.get("", response_model=list[HistoryEntry])
async def list_history(
    limit: int = Query(default=100, ge=1, le=500),
    session: AsyncSession = Depends(get_db),
    svc: HistoryService = Depends(get_history_service),
) -> list[HistoryEntry]:
    return await svc.list_all(session, limit=limit)


@router.get("/{entry_id}", response_model=HistoryEntry)
async def get_history_entry(
    entry_id: str,
    session: AsyncSession = Depends(get_db),
    svc: HistoryService = Depends(get_history_service),
) -> HistoryEntry:
    return await svc.get_by_id(session, entry_id)
