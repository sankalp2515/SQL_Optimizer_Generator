from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.endpoints import (
    analytics,
    health,
    history,
    optimize,
    schema,
    settings,
)

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(health.router)
api_router.include_router(schema.router)
api_router.include_router(optimize.router)
api_router.include_router(analytics.router)
api_router.include_router(history.router)
api_router.include_router(settings.router)
