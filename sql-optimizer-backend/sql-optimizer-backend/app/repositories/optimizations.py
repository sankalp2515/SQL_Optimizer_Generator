from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.orm import OptimizationRecord


class OptimizationRepository:
    def add(self, session: AsyncSession, record: OptimizationRecord) -> None:
        session.add(record)

    async def get_by_session_id(
        self, session: AsyncSession, session_id: str
    ) -> OptimizationRecord | None:
        stmt = (
            select(OptimizationRecord)
            .where(OptimizationRecord.session_id == session_id)
            .limit(1)
        )
        return (await session.execute(stmt)).scalar_one_or_none()
