from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundError
from app.core.logging import get_logger
from app.models.orm import HistoryRecord
from app.repositories import HistoryRepository
from app.schemas.models import HistoryEntry, HistoryEntryType, SqlDialect

logger = get_logger(__name__)

_TITLE_MAX_LEN = 60


def _record_to_entry(record: HistoryRecord) -> HistoryEntry:
    meta = record.metadata_json or {}

    # Derive a human-readable title from the query text
    title = record.query_text
    if len(title) > _TITLE_MAX_LEN:
        title = title[: _TITLE_MAX_LEN - 3].rstrip() + "…"

    return HistoryEntry(
        entry_id=record.id,
        type=HistoryEntryType(record.type),
        title=title,
        status="completed",
        confidence_score=meta.get("confidence_score"),
        cost_reduction_pct=meta.get("cost_reduction_pct"),
        schema_id=record.schema_id,
        schema_name=record.schema_name,
        dialect=SqlDialect(record.dialect) if record.dialect else None,
        created_at=record.created_at,
    )


class HistoryService:
    def __init__(self, repo: HistoryRepository | None = None) -> None:
        self._repo = repo or HistoryRepository()

    async def list_all(self, session: AsyncSession, limit: int = 100) -> list[HistoryEntry]:
        rows = await self._repo.list_recent(session, limit)
        return [_record_to_entry(r) for r in rows]

    async def get_by_id(self, session: AsyncSession, entry_id: str) -> HistoryEntry:
        row = await self._repo.get(session, entry_id)
        if not row:
            raise NotFoundError(f"History entry '{entry_id}' not found.")
        return _record_to_entry(row)
