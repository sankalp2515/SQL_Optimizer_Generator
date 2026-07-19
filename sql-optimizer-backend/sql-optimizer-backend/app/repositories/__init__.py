"""Persistence layer: all SQLAlchemy access lives here.

Repositories are stateless; each method receives the request-scoped
AsyncSession. Services never build queries or touch the ORM directly.
"""

from app.repositories.analytics import AnalyticsRepository
from app.repositories.history import HistoryRepository
from app.repositories.optimizations import OptimizationRepository
from app.repositories.schemas import SchemaRepository
from app.repositories.settings import SettingsRepository

__all__ = [
    "AnalyticsRepository",
    "HistoryRepository",
    "OptimizationRepository",
    "SchemaRepository",
    "SettingsRepository",
]
