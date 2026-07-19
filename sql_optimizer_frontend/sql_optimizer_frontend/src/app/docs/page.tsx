'use client';

import React, { useState } from 'react';
import AppLayout from '@/components/AppLayout';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Copy,
  CheckCheck,
  Zap,
  Database,
  MessageSquare,
  History,
  Settings,
  Activity,
} from 'lucide-react';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface EndpointParam {
  name: string;
  type: string;
  required: boolean;
  description: string;
}

interface Endpoint {
  method: HttpMethod;
  path: string;
  summary: string;
  description: string;
  requestBody?: EndpointParam[];
  responseFields?: EndpointParam[];
}

interface EndpointGroup {
  id: string;
  label: string;
  icon: React.ReactNode;
  endpoints: Endpoint[];
}

const METHOD_STYLES: Record<HttpMethod, string> = {
  GET: 'bg-positive/10 text-positive border-positive/30',
  POST: 'bg-primary/10 text-primary border-primary/30',
  PUT: 'bg-warning/10 text-warning border-warning/30',
  DELETE: 'bg-destructive/10 text-destructive border-destructive/30',
};

const ENDPOINT_GROUPS: EndpointGroup[] = [
  {
    id: 'health',
    label: 'Health',
    icon: <Activity size={15} />,
    endpoints: [
      {
        method: 'GET',
        path: '/api/v1/health',
        summary: 'Health check',
        description: 'Returns the current health status of the API server.',
        responseFields: [
          { name: 'status', type: 'string', required: true, description: '"ok" when server is healthy' },
        ],
      },
      {
        method: 'GET',
        path: '/api/v1/ready',
        summary: 'Readiness check',
        description: 'Returns whether the server is ready to accept requests (DB connected, LLM reachable).',
        responseFields: [
          { name: 'status', type: 'string', required: true, description: '"ready" when all dependencies are available' },
        ],
      },
    ],
  },
  {
    id: 'schema',
    label: 'Schema',
    icon: <Database size={15} />,
    endpoints: [
      {
        method: 'POST',
        path: '/api/v1/schema/upload',
        summary: 'Upload schema metadata',
        description: 'Upload JSON schema metadata for a database. Only schema structure is stored — no raw data.',
        requestBody: [
          { name: 'schemaJson', type: 'string', required: true, description: 'JSON-serialized schema metadata' },
          { name: 'dialect', type: 'SqlDialect', required: true, description: 'postgresql | mysql | sqlite | bigquery | snowflake' },
          { name: 'name', type: 'string', required: true, description: 'Human-readable schema name' },
        ],
        responseFields: [
          { name: 'schemaId', type: 'string', required: true, description: 'Unique schema identifier' },
          { name: 'validationStatus', type: 'string', required: true, description: 'valid | invalid | pending | unvalidated' },
          { name: 'validationErrors', type: 'string[]', required: false, description: 'List of validation errors if any' },
        ],
      },
      {
        method: 'POST',
        path: '/api/v1/schema/validate',
        summary: 'Validate uploaded schema',
        description: 'Trigger validation of a previously uploaded schema.',
        requestBody: [
          { name: 'schemaId', type: 'string', required: true, description: 'ID of the schema to validate' },
        ],
        responseFields: [
          { name: 'schemaId', type: 'string', required: true, description: 'Schema identifier' },
          { name: 'validationStatus', type: 'string', required: true, description: 'Updated validation status' },
        ],
      },
      {
        method: 'GET',
        path: '/api/v1/schema/sample',
        summary: 'Get sample schema',
        description: 'Returns a pre-built demo schema for testing the optimizer without uploading your own.',
        responseFields: [
          { name: 'schemaId', type: 'string', required: true, description: 'Sample schema ID' },
          { name: 'tables', type: 'TableMetadata[]', required: true, description: 'Array of table definitions' },
        ],
      },
    ],
  },
  {
    id: 'optimize',
    label: 'SQL Optimization',
    icon: <Zap size={15} />,
    endpoints: [
      {
        method: 'POST',
        path: '/api/v1/optimize/query',
        summary: 'Optimize SQL query',
        description: 'Submit a SQL query for LLM-powered optimization. Returns optimized SQL, execution plan comparison, risk flags, and index suggestions.',
        requestBody: [
          { name: 'queryText', type: 'string', required: true, description: 'Original SQL query to optimize' },
          { name: 'schemaId', type: 'string', required: true, description: 'Schema context for optimization' },
          { name: 'dialect', type: 'SqlDialect', required: true, description: 'SQL dialect of the query' },
        ],
        responseFields: [
          { name: 'sessionId', type: 'string', required: true, description: 'Optimization session identifier' },
          { name: 'optimizedSql', type: 'string', required: true, description: 'LLM-generated optimized query' },
          { name: 'confidenceScore', type: 'number', required: true, description: 'Confidence 0.0–1.0' },
          { name: 'planBefore', type: 'ExecutionPlan', required: true, description: 'Original query execution plan' },
          { name: 'planAfter', type: 'ExecutionPlan', required: true, description: 'Optimized query execution plan' },
          { name: 'riskFlags', type: 'RiskFlag[]', required: true, description: 'Semantic change warnings' },
          { name: 'indexSuggestions', type: 'IndexSuggestion[]', required: true, description: 'Recommended indexes' },
          { name: 'costReductionPct', type: 'number', required: true, description: 'Estimated cost reduction percentage' },
        ],
      },
      {
        method: 'POST',
        path: '/api/v1/optimize/explain',
        summary: 'Get execution plan',
        description: 'Run EXPLAIN ANALYZE on a query and return the parsed execution plan.',
        requestBody: [
          { name: 'queryText', type: 'string', required: true, description: 'SQL query to explain' },
          { name: 'schemaId', type: 'string', required: true, description: 'Schema context' },
        ],
        responseFields: [
          { name: 'planId', type: 'string', required: true, description: 'Plan identifier' },
          { name: 'totalCost', type: 'number', required: true, description: 'Planner cost estimate' },
          { name: 'planNodes', type: 'PlanNode[]', required: true, description: 'Parsed plan tree nodes' },
        ],
      },
      {
        method: 'POST',
        path: '/api/v1/optimize/compare',
        summary: 'Compare execution plans',
        description: 'Compare before/after execution plans for a completed optimization session.',
        requestBody: [
          { name: 'sessionId', type: 'string', required: true, description: 'Session ID from optimize/query' },
        ],
        responseFields: [
          { name: 'planBefore', type: 'ExecutionPlan', required: true, description: 'Original plan' },
          { name: 'planAfter', type: 'ExecutionPlan', required: true, description: 'Optimized plan' },
          { name: 'costReductionPct', type: 'number', required: true, description: 'Cost reduction percentage' },
        ],
      },
    ],
  },
  {
    id: 'analytics',
    label: 'Natural Language Analytics',
    icon: <MessageSquare size={15} />,
    endpoints: [
      {
        method: 'POST',
        path: '/api/v1/analytics/query',
        summary: 'Natural language to SQL',
        description: 'Convert a natural language business question into a validated, read-only SQL query using schema context.',
        requestBody: [
          { name: 'question', type: 'string', required: true, description: 'Natural language business question' },
          { name: 'schemaId', type: 'string', required: true, description: 'Schema to query against' },
          { name: 'dialect', type: 'SqlDialect', required: true, description: 'Target SQL dialect' },
          { name: 'maxRows', type: 'number', required: false, description: 'Maximum rows to return (default: 500)' },
        ],
        responseFields: [
          { name: 'queryId', type: 'string', required: true, description: 'Analytics query identifier' },
          { name: 'generatedSql', type: 'string', required: true, description: 'LLM-generated SQL' },
          { name: 'confidenceScore', type: 'number', required: true, description: 'Confidence 0.0–1.0' },
          { name: 'identifiedTables', type: 'string[]', required: true, description: 'Tables used in the query' },
          { name: 'traceability', type: 'TraceabilityStep[]', required: true, description: 'Step-by-step reasoning trace' },
        ],
      },
      {
        method: 'POST',
        path: '/api/v1/analytics/execute',
        summary: 'Execute analytics query',
        description: 'Execute a previously generated analytics query and return tabular results.',
        requestBody: [
          { name: 'queryId', type: 'string', required: true, description: 'Query ID from analytics/query' },
        ],
        responseFields: [
          { name: 'resultColumns', type: 'AnalyticsResultColumn[]', required: true, description: 'Column definitions' },
          { name: 'resultRows', type: 'Record<string, unknown>[]', required: true, description: 'Result data rows' },
          { name: 'totalRows', type: 'number', required: true, description: 'Total row count' },
          { name: 'executionTimeMs', type: 'number', required: true, description: 'Query execution time in ms' },
        ],
      },
    ],
  },
  {
    id: 'history',
    label: 'History',
    icon: <History size={15} />,
    endpoints: [
      {
        method: 'GET',
        path: '/api/v1/history',
        summary: 'List query history',
        description: 'Returns a list of past optimization and analytics sessions.',
        responseFields: [
          { name: 'entryId', type: 'string', required: true, description: 'History entry identifier' },
          { name: 'type', type: 'string', required: true, description: 'optimization | analytics' },
          { name: 'status', type: 'string', required: true, description: 'completed | failed | pending' },
          { name: 'createdAt', type: 'string', required: true, description: 'ISO 8601 timestamp' },
        ],
      },
      {
        method: 'GET',
        path: '/api/v1/history/{id}',
        summary: 'Get history entry',
        description: 'Returns details for a specific history entry by ID.',
        responseFields: [
          { name: 'entryId', type: 'string', required: true, description: 'History entry identifier' },
          { name: 'title', type: 'string', required: true, description: 'Human-readable session title' },
          { name: 'confidenceScore', type: 'number', required: false, description: 'Confidence score if available' },
        ],
      },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: <Settings size={15} />,
    endpoints: [
      {
        method: 'GET',
        path: '/api/v1/settings',
        summary: 'Get app settings',
        description: 'Returns the current application settings.',
        responseFields: [
          { name: 'defaultDialect', type: 'SqlDialect', required: true, description: 'Default SQL dialect' },
          { name: 'maxRowsAnalytics', type: 'number', required: true, description: 'Max rows for analytics queries' },
          { name: 'privacyMode', type: 'boolean', required: true, description: 'Whether privacy-first mode is active' },
        ],
      },
      {
        method: 'PUT',
        path: '/api/v1/settings',
        summary: 'Update app settings',
        description: 'Update one or more application settings. Accepts a partial settings object.',
        requestBody: [
          { name: 'defaultDialect', type: 'SqlDialect', required: false, description: 'New default dialect' },
          { name: 'maxRowsAnalytics', type: 'number', required: false, description: 'New max rows limit' },
          { name: 'privacyMode', type: 'boolean', required: false, description: 'Enable/disable privacy mode' },
          { name: 'theme', type: 'string', required: false, description: 'dark | light | system' },
        ],
        responseFields: [
          { name: '(full AppSettings)', type: 'AppSettings', required: true, description: 'Updated settings object' },
        ],
      },
    ],
  },
];

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1 px-2 py-1 rounded text-2xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
      title="Copy path"
    >
      {copied ? <CheckCheck size={11} className="text-positive" /> : <Copy size={11} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

function EndpointCard({ endpoint }: { endpoint: Endpoint }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-card hover:bg-secondary/50 transition-colors text-left"
      >
        <span className={`flex-shrink-0 px-2 py-0.5 rounded text-2xs font-bold border font-mono ${METHOD_STYLES[endpoint.method]}`}>
          {endpoint.method}
        </span>
        <span className="flex-1 font-mono text-sm text-foreground">{endpoint.path}</span>
        <span className="text-xs text-muted-foreground hidden sm:block">{endpoint.summary}</span>
        <div className="flex items-center gap-1 ml-auto">
          <CopyButton text={endpoint.path} />
          {open ? <ChevronDown size={14} className="text-muted-foreground" /> : <ChevronRight size={14} className="text-muted-foreground" />}
        </div>
      </button>

      {open && (
        <div className="px-4 py-4 border-t border-border bg-secondary/20 space-y-4">
          <p className="text-sm text-muted-foreground">{endpoint.description}</p>

          {endpoint.requestBody && endpoint.requestBody.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-foreground mb-2">Request Body</p>
              <div className="rounded-lg border border-border overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-secondary/50">
                      <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Field</th>
                      <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Type</th>
                      <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Required</th>
                      <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {endpoint.requestBody.map((p, i) => (
                      <tr key={p.name} className={i % 2 === 0 ? 'bg-card' : 'bg-secondary/20'}>
                        <td className="px-3 py-2 font-mono text-primary">{p.name}</td>
                        <td className="px-3 py-2 font-mono text-cyan-400">{p.type}</td>
                        <td className="px-3 py-2">
                          {p.required ? (
                            <span className="text-positive font-semibold">yes</span>
                          ) : (
                            <span className="text-muted-foreground">no</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">{p.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {endpoint.responseFields && endpoint.responseFields.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-foreground mb-2">Response Fields</p>
              <div className="rounded-lg border border-border overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-secondary/50">
                      <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Field</th>
                      <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Type</th>
                      <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {endpoint.responseFields.map((p, i) => (
                      <tr key={p.name} className={i % 2 === 0 ? 'bg-card' : 'bg-secondary/20'}>
                        <td className="px-3 py-2 font-mono text-positive">{p.name}</td>
                        <td className="px-3 py-2 font-mono text-cyan-400">{p.type}</td>
                        <td className="px-3 py-2 text-muted-foreground">{p.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function GroupSection({ group }: { group: EndpointGroup }) {
  const [open, setOpen] = useState(true);

  return (
    <div className="rounded-xl bg-card border border-border overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-5 py-4 border-b border-border bg-secondary/30 hover:bg-secondary/50 transition-colors text-left"
      >
        <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 text-primary">
          {group.icon}
        </div>
        <span className="text-sm font-semibold text-foreground">{group.label}</span>
        <span className="ml-auto text-2xs text-muted-foreground">{group.endpoints.length} endpoint{group.endpoints.length !== 1 ? 's' : ''}</span>
        {open ? <ChevronDown size={14} className="text-muted-foreground" /> : <ChevronRight size={14} className="text-muted-foreground" />}
      </button>

      {open && (
        <div className="px-4 py-4 space-y-2">
          {group.endpoints.map((ep) => (
            <EndpointCard key={`${ep.method}-${ep.path}`} endpoint={ep} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ApiDocsPage() {
  const totalEndpoints = ENDPOINT_GROUPS.reduce((sum, g) => sum + g.endpoints.length, 0);

  return (
    <AppLayout>
      <div className="flex flex-col h-full overflow-y-auto">
        {/* Header */}
        <div className="flex-shrink-0 px-6 py-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10 border border-primary/20">
              <BookOpen size={18} className="text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground">API Reference</h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                FastAPI backend contract — {totalEndpoints} endpoints under <span className="font-mono">/api/v1</span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 px-6 py-5 space-y-4 max-w-4xl">
          {/* Base URL banner */}
          <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-secondary border border-border">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Base URL</span>
              <span className="font-mono text-sm text-foreground">http://localhost:8005</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Prefix</span>
              <span className="font-mono text-sm text-primary">/api/v1</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Timeout</span>
              <span className="font-mono text-sm text-foreground">60s</span>
            </div>
          </div>

          {/* Error format */}
          <div className="rounded-xl bg-card border border-border overflow-hidden">
            <div className="px-5 py-3 border-b border-border bg-secondary/30">
              <p className="text-sm font-semibold text-foreground">Error Response Format</p>
            </div>
            <div className="px-5 py-4">
              <pre className="text-xs font-mono text-muted-foreground leading-relaxed bg-secondary/50 rounded-lg px-4 py-3 overflow-x-auto">{`{
  "code": "VALIDATION_ERROR",
  "message": "Human-readable message",
  "detail": "Optional technical detail",
  "trace_id": "uuid-string",
  "timestamp": "2026-05-04T15:19:10Z"
}`}</pre>
              <div className="flex flex-wrap gap-2 mt-3">
                {[
                  { code: '400', label: 'Bad request / unsafe SQL' },
                  { code: '404', label: 'Not found' },
                  { code: '422', label: 'Validation error' },
                  { code: '500', label: 'Server error' },
                  { code: '503', label: 'Not ready' },
                ].map((s) => (
                  <span key={s.code} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-2xs font-medium bg-secondary border border-border text-muted-foreground">
                    <span className="font-mono font-bold text-foreground">{s.code}</span>
                    {s.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Endpoint groups */}
          {ENDPOINT_GROUPS.map((group) => (
            <GroupSection key={group.id} group={group} />
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
