from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Any, Optional
from uuid import uuid4

from pydantic import BaseModel, Field, field_validator


def _to_camel(string: str) -> str:
    components = string.split("_")
    return components[0] + "".join(x.title() for x in components[1:])


class _CamelModel(BaseModel):
    """Base model that serializes to camelCase for the frontend."""
    model_config = {  # type: ignore[assignment]
        "alias_generator": _to_camel,
        "populate_by_name": True,
    }


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------


class SqlDialect(str, Enum):
    postgresql = "postgresql"
    mysql = "mysql"
    sqlite = "sqlite"
    bigquery = "bigquery"
    snowflake = "snowflake"


class ValidationStatus(str, Enum):
    pending = "pending"
    valid = "valid"
    invalid = "invalid"


class OptimizationStatus(str, Enum):
    pending = "pending"
    processing = "processing"
    completed = "completed"
    failed = "failed"


class HistoryEntryType(str, Enum):
    optimization = "optimization"
    analytics = "analytics"
    explain = "explain"


# ---------------------------------------------------------------------------
# Schema models
# ---------------------------------------------------------------------------


class ColumnMetadata(_CamelModel):
    name: str
    data_type: str
    is_primary_key: bool = False
    is_foreign_key: bool = False
    is_nullable: bool = True
    references: Optional[str] = None
    cardinality_estimate: Optional[int] = None


class IndexMetadata(_CamelModel):
    name: str
    columns: list[str]
    is_unique: bool = False
    index_type: str = "btree"


class TableMetadata(_CamelModel):
    name: str
    schema_name: str = "public"
    columns: list[ColumnMetadata]
    indexes: list[IndexMetadata] = Field(default_factory=list)
    row_count_estimate: Optional[int] = None
    comment: Optional[str] = None


class SchemaMetadata(_CamelModel):
    id: str = Field(default_factory=lambda: str(uuid4()))
    name: str
    dialect: SqlDialect
    tables: list[TableMetadata]
    validation_status: ValidationStatus = ValidationStatus.pending
    validation_errors: list[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ---------------------------------------------------------------------------
# Request models (use camelCase aliases for incoming JSON from frontend)
# ---------------------------------------------------------------------------


class SchemaUploadRequest(_CamelModel):
    schema_json: str
    dialect: SqlDialect
    name: str


class SchemaValidateRequest(_CamelModel):
    schema_id: str


class SchemaIntrospectRequest(_CamelModel):
    """Connect to a live database, read its structure, discard the connection."""

    connection_string: str
    name: Optional[str] = None


class OptimizeQueryRequest(_CamelModel):
    query_text: str
    schema_id: str
    dialect: SqlDialect
    # Optional: run real EXPLAIN plans against this database (never stored).
    live_connection_string: Optional[str] = None


class ExplainQueryRequest(_CamelModel):
    query_text: str
    schema_id: str
    live_connection_string: Optional[str] = None


class CompareRequest(_CamelModel):
    session_id: str


class AnalyticsQueryRequest(_CamelModel):
    question: str
    schema_id: str
    dialect: SqlDialect
    max_rows: Optional[int] = 100


class AnalyticsExecuteRequest(_CamelModel):
    query_id: str


# ---------------------------------------------------------------------------
# Rich result sub-models  (match frontend UI types exactly)
# ---------------------------------------------------------------------------


class RiskFlagItem(_CamelModel):
    flag_id: str = Field(default_factory=lambda: str(uuid4()))
    level: str  # critical | high | medium | low | info
    code: str
    message: str
    suggestion: Optional[str] = None
    affected_clause: Optional[str] = None


class BusinessImpact(_CamelModel):
    category: str  # performance | cost | reliability | scalability
    summary: str
    detail: str
    estimated_saving_pct: Optional[float] = None


class TraceabilityStep(_CamelModel):
    step_id: str = Field(default_factory=lambda: str(uuid4()))
    label: str
    detail: str
    status: str = "completed"  # completed | skipped | failed


class ResultColumn(_CamelModel):
    name: str
    type: str  # text | number | date | boolean | json


# ---------------------------------------------------------------------------
# Execution plan models (frontend-compatible shape)
# ---------------------------------------------------------------------------


class ExecutionPlan(_CamelModel):
    plan_id: str = Field(default_factory=lambda: str(uuid4()))
    total_cost: float
    estimated_rows: int = 0
    planning_time: Optional[float] = None
    execution_time: Optional[float] = None
    plan_nodes: list[dict[str, Any]] = Field(default_factory=list)
    raw_plan: Optional[str] = None


# ---------------------------------------------------------------------------
# Optimization result models
# ---------------------------------------------------------------------------


class IndexSuggestion(_CamelModel):
    suggestion_id: str = Field(default_factory=lambda: str(uuid4()))
    table_name: str
    columns: list[str]
    index_type: str = "btree"
    estimated_speedup: Optional[float] = None
    create_statement: str = ""
    rationale: str = ""
    estimated_improvement_pct: Optional[float] = None


class OptimizationSuggestion(_CamelModel):
    type: str
    description: str
    original_fragment: Optional[str] = None
    suggested_fragment: Optional[str] = None
    impact: str


class OptimizationResult(_CamelModel):
    session_id: str = Field(default_factory=lambda: str(uuid4()))
    trace_id: str = Field(default_factory=lambda: str(uuid4()))
    original_sql: str
    optimized_sql: str
    dialect: SqlDialect
    confidence_score: float = 80.0
    plan_before: Optional[ExecutionPlan] = None
    plan_after: Optional[ExecutionPlan] = None
    risk_flags: list[RiskFlagItem] = Field(default_factory=list)
    index_suggestions: list[IndexSuggestion] = Field(default_factory=list)
    business_impacts: list[BusinessImpact] = Field(default_factory=list)
    explanation: str
    optimization_techniques: list[str] = Field(default_factory=list)
    cost_reduction_pct: float = 0.0
    execution_time_delta_ms: Optional[float] = None
    schema_id: str
    status: OptimizationStatus = OptimizationStatus.completed
    # "live" when plans come from real EXPLAIN on a user database,
    # "estimated" when synthesized for display.
    plan_source: str = "estimated"
    plan_message: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ---------------------------------------------------------------------------
# Analytics models
# ---------------------------------------------------------------------------


class AnalyticsResult(_CamelModel):
    query_id: str = Field(default_factory=lambda: str(uuid4()))
    trace_id: str = Field(default_factory=lambda: str(uuid4()))
    question: str
    generated_sql: str
    confidence_score: float = 80.0
    identified_tables: list[str] = Field(default_factory=list)
    result_columns: list[ResultColumn] = Field(default_factory=list)
    result_rows: Optional[list[dict[str, Any]]] = None
    total_rows: int = 0
    execution_time_ms: float = 0.0
    explanation: str
    traceability: list[TraceabilityStep] = Field(default_factory=list)
    is_read_only: bool = True
    risk_flags: list[str] = Field(default_factory=list)
    dialect: SqlDialect
    schema_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ---------------------------------------------------------------------------
# History models
# ---------------------------------------------------------------------------


class HistoryEntry(_CamelModel):
    entry_id: str = Field(default_factory=lambda: str(uuid4()))
    type: HistoryEntryType
    title: str
    status: str = "completed"
    confidence_score: Optional[float] = None
    cost_reduction_pct: Optional[float] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    dialect: Optional[SqlDialect] = None
    schema_id: Optional[str] = None
    schema_name: Optional[str] = None


# ---------------------------------------------------------------------------
# Settings models
# ---------------------------------------------------------------------------


class AppSettings(_CamelModel):
    default_dialect: SqlDialect = SqlDialect.postgresql
    max_rows_per_query: int = 1000
    enable_execution_plans: bool = True
    enable_index_suggestions: bool = True
    enable_cost_estimation: bool = True
    llm_model: str = "llama-3.3-70b-versatile"
    theme: str = "system"
    auto_format_sql: bool = True
    show_risk_flags: bool = True


# ---------------------------------------------------------------------------
# LLM structured responses (internal)
# ---------------------------------------------------------------------------


class LLMRiskFlag(BaseModel):
    level: str = "info"
    code: str = "INFO"
    message: str
    suggestion: Optional[str] = None
    affected_clause: Optional[str] = None


class LLMBusinessImpact(BaseModel):
    category: str
    summary: str
    detail: str
    estimated_saving_pct: Optional[float] = None


class LLMIndexSuggestion(BaseModel):
    table_name: str
    columns: list[str]
    rationale: str
    estimated_speedup: Optional[float] = None
    estimated_improvement_pct: Optional[float] = None


class LLMOptimizationResponse(BaseModel):
    query: str
    explanation: str
    confidence_score: float = 80.0
    risk_flags: list[LLMRiskFlag] = Field(default_factory=list)
    optimization_techniques: list[str] = Field(default_factory=list)
    index_suggestions: list[LLMIndexSuggestion] = Field(default_factory=list)
    business_impacts: list[LLMBusinessImpact] = Field(default_factory=list)
    estimated_cost_reduction_pct: Optional[float] = None

    @field_validator("query")
    @classmethod
    def query_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("LLM returned an empty query.")
        return v.strip()


class LLMResultColumn(BaseModel):
    name: str
    type: str = "text"


class LLMTraceabilityStep(BaseModel):
    label: str
    detail: str
    status: str = "completed"


class LLMAnalyticsResponse(BaseModel):
    query: str
    explanation: str
    confidence_score: float = 80.0
    identified_tables: list[str] = Field(default_factory=list)
    columns: list[LLMResultColumn] = Field(default_factory=list)
    sample_rows: list[dict[str, Any]] = Field(default_factory=list)
    traceability: list[LLMTraceabilityStep] = Field(default_factory=list)
    risk_flags: list[str] = Field(default_factory=list)


class HealthResponse(BaseModel):
    status: str = "ok"


class ReadyResponse(BaseModel):
    status: str = "ready"
