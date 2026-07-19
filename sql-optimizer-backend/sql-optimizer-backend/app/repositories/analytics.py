from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.orm import AnalyticsRecord


class AnalyticsRepository:
    def add(self, session: AsyncSession, record: AnalyticsRecord) -> None:
        session.add(record)

    async def get(self, session: AsyncSession, query_id: str) -> AnalyticsRecord | None:
        stmt = select(AnalyticsRecord).where(AnalyticsRecord.id == query_id)
        return (await session.execute(stmt)).scalar_one_or_none()
