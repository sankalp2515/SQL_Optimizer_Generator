'use client';

import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { MessageSquare, Send, Sparkles, RotateCcw } from 'lucide-react';
import { NL_SUGGESTIONS } from '@/lib/mockData';
import { validateSqlSafety, type AnalyticsResult, type SqlDialect } from '@/lib/types';
import { submitAnalyticsQuery } from '@/lib/api';
import { usePersistentState } from '@/lib/usePersistentState';
import { useActiveSchema } from '@/lib/activeSchema';
import NLQueryInput from './NLQueryInput';
import GeneratedSqlPanel from './GeneratedSqlPanel';
import AnalyticsResultTable from './AnalyticsResultTable';
import TraceabilityPanel from './TraceabilityPanel';
import { AnalyticsResultsSkeleton } from '@/components/ui/LoadingSkeleton';
import StatusBadge from '@/components/ui/StatusBadge';
import SqlSafetyBadge from '@/components/ui/SqlSafetyBadge';
import ConfidenceRadial from '@/components/ui/ConfidenceRadial';

export default function AnalyticsPageClient() {
  // Persistent across tab navigation — see usePersistentState.
  const [question, setQuestion] = usePersistentState('analytics.question', '');
  const [result, setResult] = usePersistentState<AnalyticsResult | null>('analytics.result', null);
  const [isQuerying, setIsQuerying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { schema } = useActiveSchema();
  const dialect: SqlDialect = schema?.dialect ?? 'postgresql';

  const handleSubmit = async () => {
    if (!question.trim()) {
      toast.error('Enter a question to analyze');
      return;
    }
    setIsQuerying(true);
    setError(null);
    setResult(null);
    try {
      const schemaId = schema?.id ?? 'sample-schema-001';
      const analyticsResult = await submitAnalyticsQuery({ question, schemaId, dialect, maxRows: 25 });
      setResult(analyticsResult);
      const rowCount = analyticsResult.totalRows ?? 0;
      toast.success(`Query generated — ${rowCount} rows returned`);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Analytics query failed. Check your connection and retry.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsQuerying(false);
    }
  };

  const handleSuggestion = (suggestion: string) => {
    setQuestion(suggestion);
    setResult(null);
    setError(null);
  };

  const handleReset = () => {
    setQuestion('');
    setResult(null);
    setError(null);
  };

  const sqlSafety = result ? validateSqlSafety(result.generatedSql) : { safe: true, violations: [] };
  const tableNames = schema ? schema.tables.map((t) => t.tableName ?? t.name) : [];

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <MessageSquare size={18} className="text-cyan" />
            <h1 className="text-xl font-semibold text-foreground">Natural Language Analytics</h1>
            <StatusBadge label="Read-only" variant="positive" dot />
          </div>
          <p className="text-sm text-muted-foreground">
            Ask business questions in plain English — receive validated, read-only SQL with full traceability.
          </p>
        </div>
        {result && (
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary border border-border transition-all duration-150 active:scale-95"
          >
            <RotateCcw size={13} />
            New question
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="text-2xs font-semibold uppercase tracking-widest">Schema context:</span>
        {tableNames.map((t) => (
          <span key={`schema-ctx-${t}`} className="px-2 py-0.5 rounded-md bg-secondary border border-border font-mono text-2xs">
            {t}
          </span>
        ))}
        <span className="ml-auto font-mono text-2xs">{dialect}</span>
      </div>

      <NLQueryInput
        value={question}
        onChange={setQuestion}
        onSubmit={handleSubmit}
        isLoading={isQuerying}
        suggestions={NL_SUGGESTIONS}
        onSuggestion={handleSuggestion}
      />

      {isQuerying && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-3 h-3 border-2 border-cyan/30 border-t-cyan rounded-full animate-spin" />
            <span>Identifying tables · Generating SQL · Validating safety · Fetching sample rows…</span>
          </div>
          <AnalyticsResultsSkeleton />
        </div>
      )}

      {error && !isQuerying && (
        <div className="p-4 rounded-lg bg-danger/10 border border-danger/20">
          <p className="text-sm font-semibold text-danger mb-1">Analytics query failed</p>
          <p className="text-xs text-danger/80">{error}</p>
          <button onClick={handleSubmit} className="mt-3 text-xs font-medium text-danger hover:text-danger/80 underline">
            Retry query
          </button>
        </div>
      )}

      {result && !isQuerying && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex flex-wrap items-center gap-3 p-3 bg-card border border-border rounded-lg">
            <ConfidenceRadial score={result.confidenceScore} size={64} />
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-foreground">Tables identified:</span>
                {result.identifiedTables.map((t) => (
                  <StatusBadge key={`id-tbl-${t}`} label={t} variant="cyan" />
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-2xs text-muted-foreground font-tabular">
                <span>{result.totalRows} rows returned</span>
                <span className="text-border">·</span>
                <span>{result.executionTimeMs.toFixed(0)}ms</span>
                <span className="text-border">·</span>
                <span className="font-mono">Trace: {result.traceId.slice(0, 8)}</span>
                <span className="text-border">·</span>
                <SqlSafetyBadge safe={sqlSafety.safe} violations={sqlSafety.violations} />
              </div>
            </div>
          </div>

          <GeneratedSqlPanel sql={result.generatedSql} dialect={dialect} />

          <div className="flex items-start gap-2.5 p-3.5 bg-card border border-border rounded-lg">
            <Sparkles size={14} className="text-cyan flex-shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground leading-relaxed">{result.explanation}</p>
          </div>

          <AnalyticsResultTable
            columns={result.resultColumns}
            rows={result.resultRows}
            totalRows={result.totalRows}
          />

          <TraceabilityPanel steps={result.traceability} />
        </div>
      )}

      {!result && !isQuerying && !error && (
        <div className="border border-dashed border-border rounded-xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-secondary border border-border flex items-center justify-center mx-auto">
            <Send size={20} className="text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground mb-1">No analytics query yet</p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
              Type a business question above or select a suggestion chip to generate safe, read-only SQL with full traceability.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
