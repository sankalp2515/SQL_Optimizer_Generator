from __future__ import annotations

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.orm import HistoryRecord


class HistoryRepository:
    def add(self, session: AsyncSession, record: HistoryRecord) -> None:
        session.add(record)

    async def list_recent(
        self, session: AsyncSession, limit: int
    ) -> list[HistoryRecord]:
        stmt = (
            select(HistoryRecord)
            .order_by(desc(HistoryRecord.created_at))
            .limit(limit)
        )
        return list((await session.execute(stmt)).scalars().all())

    async def get(self, session: AsyncSession, entry_id: str) -> HistoryRecord | None:
        stmt = select(HistoryRecord).where(HistoryRecord.id == entry_id)
        return (await session.execute(stmt)).scalar_one_or_none()
