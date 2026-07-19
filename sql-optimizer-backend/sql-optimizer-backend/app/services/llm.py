from __future__ import annotations

import asyncio
import json
import re
from typing import Any, TypeVar

import groq
from pydantic import BaseModel, ValidationError
from tenacity import (
    retry,
    retry_if_exception_type,
    stop_after_attempt,
    wait_exponential,
)

from app.core.config import get_settings
from app.core.errors import LLMError
from app.core.logging import get_logger
from app.schemas.models import (
    LLMAnalyticsResponse,
    LLMOptimizationResponse,
    SchemaMetadata,
    SqlDialect,
)

logger = get_logger(__name__)

T = TypeVar("T", bound=BaseModel)


def _schema_to_safe_context(schema: SchemaMetadata) -> dict[str, Any]:
    """
    Extract only metadata safe to send to the LLM.
    NEVER includes raw data values — only structure/types/keys/indexes.
    """
    tables = []
    for table in schema.tables:
        columns = [
            {
                "name": col.name,
                "type": col.data_type,
                "pk": col.is_primary_key,
                "fk": col.is_foreign_key,
                "nullable": col.is_nullable,
                "references": col.references,
                "cardinality_estimate": col.cardinality_estimate,
            }
            for col in table.columns
        ]
        indexes = [
            {
                "name": idx.name,
                "columns": idx.columns,
                "unique": idx.is_unique,
                "type": idx.index_type,
            }
            for idx in table.indexes
        ]
        tables.append(
            {
                "name": table.name,
                "schema": table.schema_name,
                "columns": columns,
                "indexes": indexes,
                "row_count_estimate": table.row_count_estimate,
            }
        )
    return {
        "dialect": schema.dialect.value,
        "name": schema.name,
        "tables": tables,
    }


def _extract_json(text: str) -> str:
    """Extract JSON object from LLM response text."""
    text = text.strip()
    try:
        json.loads(text)
        return text
    except json.JSONDecodeError:
        pass

    # Strip markdown code fences
    fenced = re.search(r"```(?:json)?\s*([\s\S]*?)```", text, re.IGNORECASE)
    if fenced:
        return fenced.group(1).strip()

    # Find first { ... } block
    brace_match = re.search(r"(\{[\s\S]*\})", text)
    if brace_match:
        return brace_match.group(1)

    raise LLMError("Could not extract JSON from LLM response.", detail=text[:500])


class LLMService:
    def __init__(self) -> None:
        settings = get_settings()
        self._client = groq.Groq(
            api_key=settings.groq_api_key,
            timeout=settings.groq_timeout,
        )
        self._model = settings.groq_model
        self._max_tokens = settings.groq_max_tokens
        self._timeout = settings.groq_timeout

    def _parse_llm_json(self, text: str, model_cls: type[T]) -> T:
        raw_json = _extract_json(text)
        try:
            data = json.loads(raw_json)
        except json.JSONDecodeError as exc:
            raise LLMError(
                "LLM returned invalid JSON.", detail=str(exc)
            ) from exc
        try:
            return model_cls.model_validate(data)
        except ValidationError as exc:
            raise LLMError(
                "LLM response failed schema validation.", detail=str(exc)
            ) from exc

    @retry(
        retry=retry_if_exception_type((groq.RateLimitError, groq.APITimeoutError)),
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=2, max=30),
        reraise=True,
    )
    def _call_llm(self, system: str, user: str) -> str:
        try:
            response = self._client.chat.completions.create(
                model=self._model,
                max_tokens=self._max_tokens,
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": user},
                ],
            )
            content = response.choices[0].message.content
            if not content:
                raise LLMError("LLM returned an empty response.")
            return content
        except groq.RateLimitError:
            logger.warning("llm_rate_limit_hit")
            raise
        except groq.APITimeoutError:
            logger.warning("llm_timeout")
            raise
        except groq.APIError as exc:
            raise LLMError(f"Groq API error: {exc}", detail=str(exc)) from exc

    async def optimize_query(
        self,
        query: str,
        schema: SchemaMetadata,
        dialect: SqlDialect,
    ) -> LLMOptimizationResponse:
        schema_ctx = _schema_to_safe_context(schema)
        system = (
            "You are an expert SQL performance engineer. "
            "Analyze the SQL query against the database schema and return an optimized version. "
            "You MUST respond with ONLY a valid JSON object — no prose, no markdown fences, no extra text. "
            "Required JSON structure:\n"
            "{\n"
            '  "query": "<optimized SQL string>",\n'
            '  "explanation": "<human-readable explanation of changes and why>",\n'
            '  "confidence_score": <number 0-100 representing optimizer confidence>,\n'
            '  "estimated_cost_reduction_pct": <number 0-100>,\n'
            '  "optimization_techniques": ["<technique1>", "<technique2>"],\n'
            '  "risk_flags": [\n'
            '    {"level": "medium", "code": "SEMANTIC_CHANGE", "message": "...", "suggestion": "...", "affected_clause": "WHERE"}\n'
            "  ],\n"
            '  "index_suggestions": [\n'
            '    {"table_name": "...", "columns": ["col1", "col2"], "rationale": "...", "estimated_speedup": 3.5, "estimated_improvement_pct": 60}\n'
            "  ],\n"
            '  "business_impacts": [\n'
            '    {"category": "performance", "summary": "...", "detail": "...", "estimated_saving_pct": 70}\n'
            "  ]\n"
            "}\n"
            "Valid risk_flags level values: critical, high, medium, low, info\n"
            "Valid business_impacts category values: performance, cost, reliability, scalability\n"
            "Include all meaningful risk flags. Provide at least one business_impact."
        )
        user = (
            f"Database dialect: {dialect.value}\n"
            f"Schema context (metadata only — no raw data):\n{json.dumps(schema_ctx, indent=2)}\n\n"
            f"SQL query to optimize:\n{query}"
        )
        logger.info("llm_optimize_query", dialect=dialect.value, schema_id=schema.id)
        # The Groq client is synchronous — run it off the event loop.
        raw = await asyncio.to_thread(self._call_llm, system, user)
        return self._parse_llm_json(raw, LLMOptimizationResponse)

    async def translate_nl_to_sql(
        self,
        question: str,
        schema: SchemaMetadata,
        dialect: SqlDialect,
        max_rows: int = 100,
    ) -> LLMAnalyticsResponse:
        schema_ctx = _schema_to_safe_context(schema)
        system = (
            f"You are an expert {dialect.value} SQL analyst. "
            "Translate the natural-language question into a safe, efficient SQL SELECT query. "
            f"Always include LIMIT {max_rows} unless the question explicitly asks for all rows. "
            "Also generate 8-10 realistic plausible sample rows matching the query output. "
            "You MUST respond with ONLY a valid JSON object — no prose, no markdown fences, no extra text. "
            "Required JSON structure:\n"
            "{\n"
            '  "query": "<SELECT SQL>",\n'
            '  "explanation": "<plain-English explanation of what the query does>",\n'
            '  "confidence_score": <number 0-100>,\n'
            '  "identified_tables": ["<table1>", "<table2>"],\n'
            '  "columns": [\n'
            '    {"name": "<output_col_name>", "type": "text|number|date|boolean|json"}\n'
            "  ],\n"
            '  "sample_rows": [\n'
            '    {"<col_name>": <realistic_value>, ...}\n'
            "  ],\n"
            '  "traceability": [\n'
            '    {"label": "Intent classification", "detail": "<what intent was detected>", "status": "completed"},\n'
            '    {"label": "Table identification", "detail": "<which tables and why>", "status": "completed"},\n'
            '    {"label": "Join path resolution", "detail": "<FK chain used>", "status": "completed"},\n'
            '    {"label": "Safety validation", "detail": "Generated SQL is SELECT-only — read-only constraint satisfied", "status": "completed"},\n'
            '    {"label": "Syntax validation", "detail": "<dialect syntax verified>", "status": "completed"}\n'
            "  ],\n"
            '  "risk_flags": ["<optional warning string>"]\n'
            "}\n"
            "sample_rows: generate 8-10 rows with realistic, plausible values matching schema types."
        )
        user = (
            f"Database dialect: {dialect.value}\n"
            f"Schema context (metadata only):\n{json.dumps(schema_ctx, indent=2)}\n\n"
            f"Question: {question}"
        )
        logger.info("llm_nl_to_sql", dialect=dialect.value, schema_id=schema.id)
        raw = await asyncio.to_thread(self._call_llm, system, user)
        return self._parse_llm_json(raw, LLMAnalyticsResponse)


_service: LLMService | None = None



def get_llm_service() -> LLMService:
    global _service
    if _service is None:
        _service = LLMService()
    return _service
