from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.orm import SettingsRecord


class SettingsRepository:
    async def get_latest(self, session: AsyncSession) -> SettingsRecord | None:
        stmt = select(SettingsRecord).order_by(SettingsRecord.id.desc()).limit(1)
        return (await session.execute(stmt)).scalar_one_or_none()

    def add(self, session: AsyncSession, record: SettingsRecord) -> None:
        session.add(record)
