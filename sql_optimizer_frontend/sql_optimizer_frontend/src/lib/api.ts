// Backend integration point: FastAPI at /api/v1
import axios from 'axios';
import type {
  SchemaMetadata, TableMetadata, ColumnMetadata, IndexMetadata,
  OptimizationResult, AnalyticsResult, AnalyticsResultColumn,
  TraceabilityStep, HistoryEntry, AppSettings, ExecutionPlan,
  RiskFlag, IndexSuggestion, BusinessImpact,
} from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8005/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE,
  timeout: 90000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError = {
      code: error.response?.data?.code || 'NETWORK_ERROR',
      message: error.response?.data?.message || error.response?.data?.detail || 'Request failed. Check your connection.',
      detail: error.response?.data?.detail,
      traceId: error.response?.data?.trace_id,
      timestamp: new Date().toISOString(),
    };
    return Promise.reject(apiError);
  }
);

// ---------------------------------------------------------------------------
// Transform helpers
// ---------------------------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformColumn(c: any): ColumnMetadata {
  const refsRaw: string | undefined = c.references;
  const refParts = refsRaw ? refsRaw.split('.') : [];
  return {
    name: c.name,
    dataType: c.dataType ?? c.data_type ?? 'unknown',
    type: c.dataType ?? c.data_type ?? 'unknown',
    isPrimaryKey: c.isPrimaryKey ?? c.is_primary_key ?? false,
    isForeignKey: c.isForeignKey ?? c.is_foreign_key ?? false,
    isNullable: c.isNullable ?? c.is_nullable ?? true,
    nullable: c.isNullable ?? c.is_nullable ?? true,
    references: refsRaw,
    referencesTable: refParts[0],
    referencesColumn: refParts[1],
    cardinalityEstimate: c.cardinalityEstimate ?? c.cardinality_estimate,
    cardinality: c.cardinalityEstimate ?? c.cardinality_estimate,
    isIndexed: c.isForeignKey ?? c.is_foreign_key ?? c.isPrimaryKey ?? c.is_primary_key ?? false,
    defaultValue: c.defaultValue ?? c.default_value ?? null,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformIndex(i: any): IndexMetadata {
  return {
    name: i.name ?? i.indexName ?? i.index_name ?? '',
    indexName: i.name ?? i.indexName ?? i.index_name ?? '',
    columns: i.columns ?? [],
    isUnique: i.isUnique ?? i.is_unique ?? false,
    indexType: i.indexType ?? i.index_type ?? 'btree',
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformTable(t: any): TableMetadata {
  const name = t.name ?? t.tableName ?? t.table_name ?? '';
  return {
    name,
    tableName: name,
    schemaName: t.schemaName ?? t.schema_name ?? t.schema ?? 'public',
    schema: t.schemaName ?? t.schema_name ?? t.schema ?? 'public',
    columns: Array.isArray(t.columns) ? t.columns.map(transformColumn) : [],
    indexes: Array.isArray(t.indexes) ? t.indexes.map(transformIndex) : [],
    rowCountEstimate: t.rowCountEstimate ?? t.row_count_estimate ?? t.rowCount ?? t.row_count ?? 0,
    rowCount: t.rowCountEstimate ?? t.row_count_estimate ?? t.rowCount ?? t.row_count ?? 0,
    comment: t.comment ?? t.description,
    description: t.comment ?? t.description,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function transformSchema(raw: any): SchemaMetadata {
  return {
    id: raw.id ?? raw.schemaId ?? raw.schema_id ?? '',
    schemaId: raw.id ?? raw.schemaId ?? raw.schema_id ?? '',
    name: raw.name ?? 'unnamed_schema',
    dialect: raw.dialect ?? 'postgresql',
    tables: Array.isArray(raw.tables) ? raw.tables.map(transformTable) : [],
    createdAt: raw.createdAt ?? raw.created_at ?? new Date().toISOString(),
    uploadedAt: raw.createdAt ?? raw.created_at ?? new Date().toISOString(),
    validationStatus: raw.validationStatus ?? raw.validation_status ?? 'pending',
    validationErrors: raw.validationErrors ?? raw.validation_errors ?? [],
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformExecutionPlan(p: any): ExecutionPlan {
  if (!p) return { planId: crypto.randomUUID(), totalCost: 0, estimatedRows: 0, planNodes: [] };
  return {
    planId: p.planId ?? p.plan_id ?? crypto.randomUUID(),
    totalCost: p.totalCost ?? p.total_cost ?? 0,
    estimatedRows: p.estimatedRows ?? p.estimated_rows ?? 0,
    planningTime: p.planningTime ?? p.planning_time,
    executionTime: p.executionTime ?? p.execution_time,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    planNodes: Array.isArray(p.planNodes ?? p.plan_nodes)
      ? (p.planNodes ?? p.plan_nodes).map((n: any) => ({
          nodeType: n.nodeType ?? n.node_type ?? 'Unknown',
          cost: n.cost ?? 0,
          rows: n.rows ?? 0,
          width: n.width ?? 0,
          actualTime: n.actualTime ?? n.actual_time,
          children: n.children ?? [],
        }))
      : [],
    rawPlan: p.rawPlan ?? p.raw_plan,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformRiskFlag(r: any): RiskFlag {
  return {
    flagId: r.flagId ?? r.flag_id ?? crypto.randomUUID(),
    level: r.level ?? 'info',
    code: r.code ?? 'UNKNOWN',
    message: r.message ?? String(r),
    suggestion: r.suggestion,
    affectedClause: r.affectedClause ?? r.affected_clause,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformIndexSuggestion(s: any): IndexSuggestion {
  return {
    suggestionId: s.suggestionId ?? s.suggestion_id ?? crypto.randomUUID(),
    tableName: s.tableName ?? s.table_name ?? '',
    columns: s.columns ?? [],
    indexType: s.indexType ?? s.index_type ?? 'btree',
    estimatedSpeedup: s.estimatedSpeedup ?? s.estimated_speedup,
    createStatement: s.createStatement ?? s.create_statement ?? '',
    rationale: s.rationale ?? '',
    estimatedImprovementPct: s.estimatedImprovementPct ?? s.estimated_improvement_pct,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformBusinessImpact(b: any): BusinessImpact {
  return {
    category: b.category ?? 'performance',
    summary: b.summary ?? '',
    detail: b.detail ?? b.description ?? '',
    estimatedSavingPct: b.estimatedSavingPct ?? b.estimated_saving_pct,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformResultColumn(c: any): AnalyticsResultColumn {
  return {
    name: c.name ?? c.columnName ?? c.column_name ?? 'column',
    type: c.type ?? c.dataType ?? c.data_type ?? 'text',
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformTraceabilityStep(s: any): TraceabilityStep {
  return {
    stepId: s.stepId ?? s.step_id ?? crypto.randomUUID(),
    label: s.label ?? s.name ?? 'Step',
    detail: s.detail ?? s.description ?? '',
    status: s.status ?? 'completed',
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function transformOptimizationResult(raw: any): OptimizationResult {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const riskFlags = Array.isArray(raw.riskFlags ?? raw.risk_flags)
    ? (raw.riskFlags ?? raw.risk_flags).map((r: any) =>
        typeof r === 'string' ? transformRiskFlag({ message: r, level: 'info', code: 'INFO' }) : transformRiskFlag(r)
      )
    : [];
  return {
    sessionId: raw.sessionId ?? raw.session_id ?? crypto.randomUUID(),
    traceId: raw.traceId ?? raw.trace_id ?? crypto.randomUUID(),
    originalSql: raw.originalSql ?? raw.original_sql ?? '',
    optimizedSql: raw.optimizedSql ?? raw.optimized_sql ?? '',
    dialect: raw.dialect ?? 'postgresql',
    confidenceScore: raw.confidenceScore ?? raw.confidence_score ?? 0,
    planBefore: transformExecutionPlan(raw.planBefore ?? raw.plan_before),
    planAfter: transformExecutionPlan(raw.planAfter ?? raw.plan_after),
    riskFlags,
    indexSuggestions: Array.isArray(raw.indexSuggestions ?? raw.index_suggestions)
      ? (raw.indexSuggestions ?? raw.index_suggestions).map(transformIndexSuggestion)
      : [],
    businessImpacts: Array.isArray(raw.businessImpacts ?? raw.business_impacts)
      ? (raw.businessImpacts ?? raw.business_impacts).map(transformBusinessImpact)
      : [],
    explanation: raw.explanation ?? '',
    optimizationTechniques: raw.optimizationTechniques ?? raw.optimization_techniques ?? [],
    costReductionPct: raw.costReductionPct ?? raw.cost_reduction_pct ?? 0,
    executionTimeDeltaMs: raw.executionTimeDeltaMs ?? raw.execution_time_delta_ms,
    planSource: raw.planSource ?? raw.plan_source ?? 'estimated',
    planMessage: raw.planMessage ?? raw.plan_message ?? null,
    schemaId: raw.schemaId ?? raw.schema_id ?? '',
    status: raw.status ?? 'completed',
    createdAt: raw.createdAt ?? raw.created_at ?? new Date().toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function transformAnalyticsResult(raw: any): AnalyticsResult {
  const rawCols = raw.resultColumns ?? raw.result_columns ?? [];
  const resultColumns: AnalyticsResultColumn[] = Array.isArray(rawCols)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ? rawCols.map((c: any) => typeof c === 'string' ? { name: c, type: 'text' as const } : transformResultColumn(c))
    : [];
  const rawRows = raw.resultRows ?? raw.result_rows ?? [];
  let resultRows: Record<string, unknown>[];
  if (Array.isArray(rawRows) && rawRows.length > 0 && Array.isArray(rawRows[0])) {
    resultRows = rawRows.map((row: unknown[]) => {
      const obj: Record<string, unknown> = {};
      resultColumns.forEach((col, i) => { obj[col.name] = row[i]; });
      return obj;
    });
  } else {
    resultRows = rawRows as Record<string, unknown>[];
  }
  return {
    queryId: raw.queryId ?? raw.query_id ?? crypto.randomUUID(),
    traceId: raw.traceId ?? raw.trace_id ?? crypto.randomUUID(),
    question: raw.question ?? '',
    generatedSql: raw.generatedSql ?? raw.generated_sql ?? '',
    confidenceScore: raw.confidenceScore ?? raw.confidence_score ?? 0,
    identifiedTables: raw.identifiedTables ?? raw.identified_tables ?? [],
    resultColumns,
    resultRows,
    totalRows: raw.totalRows ?? raw.total_rows ?? resultRows.length,
    executionTimeMs: raw.executionTimeMs ?? raw.execution_time_ms ?? 0,
    explanation: raw.explanation ?? '',
    traceability: Array.isArray(raw.traceability) ? raw.traceability.map(transformTraceabilityStep) : [],
    isReadOnly: raw.isReadOnly ?? raw.is_read_only ?? true,
    riskFlags: raw.riskFlags ?? raw.risk_flags ?? [],
    dialect: raw.dialect ?? 'postgresql',
    schemaId: raw.schemaId ?? raw.schema_id ?? '',
    createdAt: raw.createdAt ?? raw.created_at ?? new Date().toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function transformHistoryEntry(raw: any): HistoryEntry {
  return {
    entryId: raw.entryId ?? raw.entry_id ?? raw.id ?? crypto.randomUUID(),
    type: raw.type ?? 'optimization',
    title: raw.title ?? raw.queryText ?? raw.query_text ?? 'Untitled query',
    status: raw.status ?? 'completed',
    confidenceScore: raw.confidenceScore ?? raw.confidence_score,
    costReductionPct: raw.costReductionPct ?? raw.cost_reduction_pct,
    createdAt: raw.createdAt ?? raw.created_at ?? new Date().toISOString(),
    dialect: raw.dialect,
    schemaId: raw.schemaId ?? raw.schema_id,
    schemaName: raw.schemaName ?? raw.schema_name,
  };
}

// ---------------------------------------------------------------------------
// API: Schema
// ---------------------------------------------------------------------------

export async function getSampleSchema(): Promise<SchemaMetadata> {
  const res = await apiClient.get('/schema/sample');
  return transformSchema(res.data);
}

export async function uploadSchema(params: {
  schemaJson: string; dialect: string; name: string;
}): Promise<SchemaMetadata> {
  const res = await apiClient.post('/schema/upload', {
    schema_json: params.schemaJson,
    dialect: params.dialect,
    name: params.name,
  });
  return transformSchema(res.data);
}

export async function validateSchema(schemaId: string): Promise<SchemaMetadata> {
  const res = await apiClient.post('/schema/validate', { schema_id: schemaId });
  return transformSchema(res.data);
}

/**
 * Connect to a live database, import its structure, discard the connection.
 * The connection string is used once server-side and never stored.
 */
export async function introspectSchema(params: {
  connectionString: string; name?: string;
}): Promise<SchemaMetadata> {
  const res = await apiClient.post('/schema/introspect', {
    connectionString: params.connectionString,
    name: params.name,
  });
  return transformSchema(res.data);
}

// ---------------------------------------------------------------------------
// API: Optimizer
// ---------------------------------------------------------------------------

export async function optimizeQuery(params: {
  queryText: string; schemaId: string; dialect: string; liveConnectionString?: string;
}): Promise<OptimizationResult> {
  const res = await apiClient.post('/optimize/query', {
    query_text: params.queryText,
    schema_id: params.schemaId,
    dialect: params.dialect,
    live_connection_string: params.liveConnectionString || undefined,
  });
  return transformOptimizationResult(res.data);
}

// ---------------------------------------------------------------------------
// API: Analytics
// ---------------------------------------------------------------------------

export async function submitAnalyticsQuery(params: {
  question: string; schemaId: string; dialect: string; maxRows?: number;
}): Promise<AnalyticsResult> {
  const res = await apiClient.post('/analytics/query', {
    question: params.question,
    schema_id: params.schemaId,
    dialect: params.dialect,
    max_rows: params.maxRows ?? 25,
  });
  return transformAnalyticsResult(res.data);
}

// ---------------------------------------------------------------------------
// API: History
// ---------------------------------------------------------------------------

export async function getHistory(): Promise<HistoryEntry[]> {
  const res = await apiClient.get('/history');
  const items = Array.isArray(res.data) ? res.data : (res.data.items ?? res.data.entries ?? []);
  return items.map(transformHistoryEntry);
}

// ---------------------------------------------------------------------------
// API: Settings
// ---------------------------------------------------------------------------

const DEFAULT_SETTINGS: AppSettings = {
  defaultDialect: 'postgresql',
  theme: 'dark',
  maxRowsPerQuery: 25,
  maxRowsAnalytics: 500,
  enableQueryHistory: true,
  autoValidateSchema: true,
  privacyMode: true,
  apiEndpoint: 'http://localhost:8005/api/v1',
  requestTimeoutMs: 60000,
  enableExecutionPlans: true,
  enableIndexSuggestions: true,
  enableCostEstimation: true,
  autoFormatSql: false,
  showRiskFlags: true,
  llmModel: 'llama-3.3-70b-versatile',
};

export async function getSettings(): Promise<AppSettings> {
  try {
    const res = await apiClient.get('/settings');
    return { ...DEFAULT_SETTINGS, ...res.data };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function updateSettings(settings: Partial<AppSettings>): Promise<AppSettings> {
  try {
    const res = await apiClient.put('/settings', settings);
    return { ...DEFAULT_SETTINGS, ...res.data };
  } catch {
    return { ...DEFAULT_SETTINGS, ...settings };
  }
}
