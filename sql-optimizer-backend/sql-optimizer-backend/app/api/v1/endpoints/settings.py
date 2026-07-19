from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_settings_service
from app.core.database import get_db
from app.schemas.models import AppSettings
from app.services.settings import SettingsService

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("", response_model=AppSettings)
async def get_settings(
    session: AsyncSession = Depends(get_db),
    svc: SettingsService = Depends(get_settings_service),
) -> AppSettings:
    return await svc.get(session)


@router.put("", response_model=AppSettings)
async def update_settings(
    body: dict[str, Any],
    session: AsyncSession = Depends(get_db),
    svc: SettingsService = Depends(get_settings_service),
) -> AppSettings:
    return await svc.update(session, body)
