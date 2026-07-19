"""Composition root: all dependency wiring happens here.

Routers depend on services; services depend on repositories and the
LLMProvider port. No layer below this file imports FastAPI's Depends
machinery for construction.
"""

from __future__ import annotations

from fastapi import Depends

from app.repositories import (
    AnalyticsRepository,
    HistoryRepository,
    OptimizationRepository,
    SchemaRepository,
    SettingsRepository,
)
from app.services.analytics import AnalyticsService
from app.services.history import HistoryService
from app.services.llm import LLMService, get_llm_service
from app.services.optimization import OptimizationService
from app.services.ports import LLMProvider
from app.services.schema import SchemaService
from app.services.settings import SettingsService

# Repositories are stateless — shared singletons are safe.
_schema_repo = SchemaRepository()
_optimization_repo = OptimizationRepository()
_analytics_repo = AnalyticsRepository()
_history_repo = HistoryRepository()
_settings_repo = SettingsRepository()


def get_schema_service() -> SchemaService:
    return SchemaService(repo=_schema_repo)


def get_llm_dep() -> LLMService:
    return get_llm_service()


def get_optimization_service(
    llm: LLMProvider = Depends(get_llm_dep),
    schema_svc: SchemaService = Depends(get_schema_service),
) -> OptimizationService:
    return OptimizationService(
        llm=llm,
        schema_svc=schema_svc,
        optimization_repo=_optimization_repo,
        history_repo=_history_repo,
    )


def get_analytics_service(
    llm: LLMProvider = Depends(get_llm_dep),
    schema_svc: SchemaService = Depends(get_schema_service),
) -> AnalyticsService:
    return AnalyticsService(
        llm=llm,
        schema_svc=schema_svc,
        analytics_repo=_analytics_repo,
        history_repo=_history_repo,
    )


def get_history_service() -> HistoryService:
    return HistoryService(repo=_history_repo)


def get_settings_service() -> SettingsService:
    return SettingsService(repo=_settings_repo)
