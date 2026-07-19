from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.orm import SchemaRecord


class SchemaRepository:
    async def add(self, session: AsyncSession, record: SchemaRecord) -> None:
        session.add(record)
        await session.flush()

    async def get(self, session: AsyncSession, schema_id: str) -> SchemaRecord | None:
        return await session.get(SchemaRecord, schema_id)
