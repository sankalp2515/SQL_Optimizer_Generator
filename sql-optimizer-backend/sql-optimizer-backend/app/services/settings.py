from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.logging import get_logger
from app.models.orm import SettingsRecord
from app.repositories import SettingsRepository
from app.schemas.models import AppSettings

logger = get_logger(__name__)

_DEFAULT_SETTINGS = AppSettings()


class SettingsService:
    def __init__(self, repo: SettingsRepository | None = None) -> None:
        self._repo = repo or SettingsRepository()

    async def get(self, session: AsyncSession) -> AppSettings:
        row = await self._repo.get_latest(session)
        if not row:
            return _DEFAULT_SETTINGS.model_copy()
        return AppSettings.model_validate(row.settings_data)

    async def update(self, session: AsyncSession, partial: dict) -> AppSettings:
        row = await self._repo.get_latest(session)

        current = (
            AppSettings.model_validate(row.settings_data) if row else _DEFAULT_SETTINGS
        )
        # Merge by alias so camelCase keys from the frontend are validated
        # instead of being attached as stray, unvalidated attributes.
        merged = AppSettings.model_validate(
            {**current.model_dump(by_alias=True), **partial}
        )
        if row:
            row.settings_data = merged.model_dump(mode="json")
        else:
            self._repo.add(session, SettingsRecord(settings_data=merged.model_dump(mode="json")))

        await session.flush()
        logger.info("settings_updated", keys=list(partial.keys()))
        return merged
