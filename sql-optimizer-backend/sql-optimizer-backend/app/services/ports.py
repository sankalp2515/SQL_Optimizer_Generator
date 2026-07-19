"""Ports (abstract interfaces) the application layer depends on.

Concrete adapters (e.g. the Groq client in app.services.llm) implement
these protocols; use-case services are written against the protocol so
providers can be swapped or faked without touching business logic.
"""

from __future__ import annotations

from typing import Protocol

from app.schemas.models import (
    LLMAnalyticsResponse,
    LLMOptimizationResponse,
    SchemaMetadata,
    SqlDialect,
)


class LLMProvider(Protocol):
    async def optimize_query(
        self,
        query: str,
        schema: SchemaMetadata,
        dialect: SqlDialect,
    ) -> LLMOptimizationResponse: ...

    async def translate_nl_to_sql(
        self,
        question: str,
        schema: SchemaMetadata,
        dialect: SqlDialect,
        max_rows: int = 100,
    ) -> LLMAnalyticsResponse: ...
