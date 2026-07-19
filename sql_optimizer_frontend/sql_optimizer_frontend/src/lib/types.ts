// Shared typed contracts for SQL Optimizer platform
// Aligned with FastAPI backend /api/v1 responses (camelCase)

export type SqlDialect = 'postgresql' | 'mysql' | 'sqlite' | 'bigquery' | 'snowflake';

export interface ColumnMetadata {
  name: string;
  dataType: string;
  type?: string;
  isPrimaryKey: boolean;
  isForeignKey: boolean;
  isNullable: boolean;
  nullable?: boolean;
  references?: string;
  referencesTable?: string;
  referencesColumn?: string;
  cardinalityEstimate?: number;
  cardinality?: number;
  isIndexed?: boolean;
  defaultValue?: string | null;
}

export interface IndexMetadata {
  name: string;
  indexName?: string;
  columns: string[];
  isUnique: boolean;
  indexType: string;
}

export interface TableMetadata {
  name: string;
  tableName?: string;
  schemaName?: string;
  schema?: string;
  columns: ColumnMetadata[];
  indexes?: IndexMetadata[];
  rowCountEstimate?: number;
  rowCount?: number;
  comment?: string;
  description?: string;
}

export interface SchemaMetadata {
  id: string;
  schemaId?: string;
  name: string;
  dialect: SqlDialect;
  tables: TableMetadata[];
  createdAt: string;
  uploadedAt?: string;
  validationStatus: 'valid' | 'invalid' | 'pending';
  validationErrors?: string[];
}

export interface ExecutionPlan {
  planId: string;
  totalCost: number;
  estimatedRows: number;
  planningTime?: number;
  executionTime?: number;
  planNodes: Array<{
    nodeType: string;
    cost: number;
    rows: number;
    width: number;
    actualTime?: number;
    children?: unknown[];
  }>;
  rawPlan?: string;
}

export type RiskLevel = 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface RiskFlag {
  flagId: string;
  level: RiskLevel;
  code: string;
  message: string;
  suggestion?: string;
  affectedClause?: string;
}

export interface IndexSuggestion {
  suggestionId: string;
  tableName: string;
  columns: string[];
  indexType: string;
  estimatedSpeedup?: number;
  createStatement: string;
  rationale: string;
  estimatedImprovementPct?: number;
}

export interface BusinessImpact {
  category: 'performance' | 'cost' | 'reliability' | 'scalability';
  summary: string;
  detail: string;
  estimatedSavingPct?: number;
}

export interface OptimizationResult {
  sessionId: string;
  traceId: string;
  originalSql: string;
  optimizedSql: string;
  dialect: SqlDialect;
  confidenceScore: number;
  planBefore: ExecutionPlan;
  planAfter: ExecutionPlan;
  riskFlags: RiskFlag[];
  indexSuggestions: IndexSuggestion[];
  businessImpacts: BusinessImpact[];
  explanation: string;
  optimizationTechniques: string[];
  costReductionPct: number;
  executionTimeDeltaMs?: number;
  schemaId: string;
  status: string;
  /** 'live' = real EXPLAIN plans from the user's database; 'estimated' = synthesized. */
  planSource: 'live' | 'estimated';
  planMessage?: string | null;
  createdAt: string;
}

export interface AnalyticsResultColumn {
  name: string;
  type: 'text' | 'number' | 'date' | 'boolean' | 'json';
}

export interface TraceabilityStep {
  stepId: string;
  label: string;
  detail: string;
  status: 'completed' | 'skipped' | 'failed';
}

export interface AnalyticsResult {
  queryId: string;
  traceId: string;
  question: string;
  generatedSql: string;
  confidenceScore: number;
  identifiedTables: string[];
  resultColumns: AnalyticsResultColumn[];
  resultRows: Record<string, unknown>[];
  totalRows: number;
  executionTimeMs: number;
  explanation: string;
  traceability: TraceabilityStep[];
  isReadOnly: boolean;
  riskFlags?: string[];
  dialect: SqlDialect;
  schemaId: string;
  createdAt: string;
}

export interface HistoryEntry {
  entryId: string;
  type: 'optimization' | 'analytics' | 'explain';
  title: string;
  status: 'completed' | 'failed' | 'pending';
  confidenceScore?: number;
  costReductionPct?: number;
  createdAt: string;
  dialect?: SqlDialect;
  schemaId?: string;
  schemaName?: string;
}

export interface AppSettings {
  defaultDialect: SqlDialect;
  theme: 'dark' | 'light' | 'system';
  maxRowsPerQuery: number;
  maxRowsAnalytics: number;
  enableQueryHistory: boolean;
  autoValidateSchema: boolean;
  privacyMode: boolean;
  apiEndpoint: string;
  requestTimeoutMs: number;
  enableExecutionPlans: boolean;
  enableIndexSuggestions: boolean;
  enableCostEstimation: boolean;
  autoFormatSql: boolean;
  showRiskFlags: boolean;
  llmModel: string;
}

export interface ApiError {
  code: string;
  message: string;
  detail?: string;
  traceId?: string;
  timestamp: string;
}

export const UNSAFE_SQL_PATTERNS = [
  /\bDROP\s+TABLE\b/i,
  /\bDROP\s+DATABASE\b/i,
  /\bDROP\s+SCHEMA\b/i,
  /\bTRUNCATE\b/i,
  /\bDELETE\s+FROM\b/i,
  /\bUPDATE\s+\w+\s+SET\b/i,
  /\bINSERT\s+INTO\b/i,
  /\bALTER\s+TABLE\b/i,
  /\bCREATE\s+TABLE\b/i,
  /\bGRANT\b/i,
  /\bREVOKE\b/i,
  /\bEXEC\b/i,
  /\bEXECUTE\b/i,
  /\bxp_\w+/i,
  /\bsp_\w+/i,
];

export function validateSqlSafety(sql: string): { safe: boolean; violations: string[] } {
  const violations: string[] = [];
  for (const pattern of UNSAFE_SQL_PATTERNS) {
    if (pattern.test(sql)) {
      violations.push(pattern.source.replace(/\\b|\\s\+|\\w\+/g, ' ').trim());
    }
  }
  return { safe: violations.length === 0, violations };
}
