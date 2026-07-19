'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { Zap, Play, RotateCcw, ChevronDown, Copy, Check, Plug } from 'lucide-react';
import { validateSqlSafety, type OptimizationResult, type SqlDialect } from '@/lib/types';
import { SAMPLE_SQL_QUERIES } from '@/lib/mockData';
import { optimizeQuery } from '@/lib/api';
import { usePersistentState } from '@/lib/usePersistentState';
import { useActiveSchema } from '@/lib/activeSchema';
import QueryEditorPanel from './QueryEditorPanel';
import OptimizeResultsPanel from './OptimizeResultsPanel';
import { OptimizeResultsSkeleton } from '@/components/ui/LoadingSkeleton';
import SqlSafetyBadge from '@/components/ui/SqlSafetyBadge';
import StatusBadge from '@/components/ui/StatusBadge';

const DIALECTS: { value: SqlDialect; label: string }[] = [
  { value: 'postgresql', label: 'PostgreSQL' },
  { value: 'mysql', label: 'MySQL' },
  { value: 'bigquery', label: 'BigQuery' },
  { value: 'snowflake', label: 'Snowflake' },
  { value: 'sqlite', label: 'SQLite' },
];

export default function OptimizePageClient() {
  // Persistent across tab navigation — results shouldn't vanish when the
  // user checks another page and comes back.
  const [sql, setSql] = usePersistentState('optimize.sql', SAMPLE_SQL_QUERIES[0].sql);
  const [dialect, setDialect] = usePersistentState<SqlDialect>('optimize.dialect', 'postgresql');
  const [result, setResult] = usePersistentState<OptimizationResult | null>('optimize.result', null);
  const [liveConn, setLiveConn] = usePersistentState('optimize.liveConn', '');
  const [showLiveConn, setShowLiveConn] = usePersistentState('optimize.showLiveConn', false);
  const { schema, isLoading: isLoadingSchema, loadError } = useActiveSchema();
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [safetyCheck, setSafetyCheck] = useState<{ safe: boolean; violations: string[] }>({ safe: true, violations: [] });
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    if (loadError) toast.error('Could not load schema from backend — check server is running');
  }, [loadError]);

  const handleSqlChange = useCallback((value: string) => {
    setSql(value);
    setSafetyCheck(validateSqlSafety(value));
  }, []);

  const handleOptimize = async () => {
    if (!safetyCheck.safe) {
      toast.error('Unsafe SQL detected — remove DML/DDL statements before optimizing');
      return;
    }
    if (!sql.trim()) {
      toast.error('Enter a SQL query to optimize');
      return;
    }
    if (!schema) {
      toast.error('Schema not loaded — please wait or refresh');
      return;
    }
    setIsOptimizing(true);
    setError(null);
    setResult(null);
    try {
      const optimized = await optimizeQuery({
        queryText: sql,
        schemaId: schema.id,
        dialect,
        liveConnectionString: liveConn.trim() || undefined,
      });
      setResult(optimized);
      const pct = optimized.costReductionPct?.toFixed(1) ?? '0';
      toast.success(`Query optimized — ${pct}% cost reduction`);
      if (optimized.planMessage) {
        (optimized.planSource === 'live' ? toast.success : toast.warning)(optimized.planMessage);
      }
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Optimization failed. Check your connection and retry.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleReset = () => {
    setSql(SAMPLE_SQL_QUERIES[0].sql);
    setResult(null);
    setError(null);
    setSafetyCheck({ safe: true, violations: [] });
  };

  const handleCopyOptimized = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.optimizedSql);
    setCopiedSql(true);
    toast.success('Optimized SQL copied to clipboard');
    setTimeout(() => setCopiedSql(false), 2000);
  };

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_SQL_QUERIES.find((s) => s.id === sampleId);
    if (sample) {
      setSql(sample.sql);
      setSafetyCheck({ safe: true, violations: [] });
      setResult(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Zap size={18} className="text-primary" />
            <h1 className="text-xl font-semibold text-foreground">SQL Optimizer</h1>
            <StatusBadge label="PostgreSQL Sandbox" variant="primary" />
          </div>
          <p className="text-sm text-muted-foreground">
            Analyze query performance, compare execution plans, and receive optimized SQL with confidence scoring.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary border border-border transition-all duration-150 active:scale-95"
          >
            <RotateCcw size={13} />
            Reset
          </button>
          {result && (
            <button
              onClick={handleCopyOptimized}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary border border-border transition-all duration-150 active:scale-95"
            >
              {copiedSql ? <Check size={13} className="text-positive" /> : <Copy size={13} />}
              {copiedSql ? 'Copied!' : 'Copy Optimized'}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <select
            value={dialect}
            onChange={(e) => setDialect(e.target.value as SqlDialect)}
            className="appearance-none bg-secondary border border-border rounded-lg pl-3 pr-8 py-2 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer"
          >
            {DIALECTS.map((d) => (
              <option key={`dialect-${d.value}`} value={d.value}>{d.label}</option>
            ))}
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-secondary border border-border text-xs text-muted-foreground">
          {isLoadingSchema ? (
            <><span className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse" /><span>Loading schema…</span></>
          ) : schema ? (
            <><span className="w-1.5 h-1.5 rounded-full bg-positive" /><span className="font-mono">{schema.name}</span><span className="text-border">·</span><span>{schema.tables.length} tables</span></>
          ) : (
            <><span className="w-1.5 h-1.5 rounded-full bg-danger" /><span>No schema</span></>
          )}
        </div>

        <SqlSafetyBadge safe={safetyCheck.safe} violations={safetyCheck.violations} />

        <button
          onClick={() => setShowLiveConn((v) => !v)}
          aria-expanded={showLiveConn}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all duration-150 ${
            liveConn.trim()
              ? 'bg-positive/10 text-positive border-positive/20'
              : 'bg-secondary text-muted-foreground border-border hover:text-foreground'
          }`}
        >
          <Plug size={12} />
          {liveConn.trim() ? 'Live plans: on' : 'Live plans (optional)'}
        </button>

        <div className="ml-auto relative">
          <select
            onChange={(e) => handleLoadSample(e.target.value)}
            defaultValue=""
            className="appearance-none bg-secondary border border-border rounded-lg pl-3 pr-8 py-2 text-xs font-medium text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer"
          >
            <option value="" disabled>Load sample query…</option>
            {SAMPLE_SQL_QUERIES.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        </div>
      </div>

      {showLiveConn && (
        <div className="p-3.5 bg-card border border-border rounded-lg space-y-1.5 animate-slide-up">
          <label htmlFor="live-conn" className="block text-xs font-medium text-foreground">
            Live EXPLAIN connection <span className="text-muted-foreground font-normal">(optional — PostgreSQL)</span>
          </label>
          <p className="text-2xs text-muted-foreground">
            Paste a read-only connection string to see <span className="text-foreground font-medium">real</span> execution
            plans from your database instead of estimates. EXPLAIN only — your query is planned, never executed.
            Sent per request, never stored.
          </p>
          <input
            id="live-conn"
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder="postgresql://sqlens_ro:password@host:5432/mydb"
            value={liveConn}
            onChange={(e) => setLiveConn(e.target.value)}
            className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-xs text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="space-y-3">
          <QueryEditorPanel
            value={sql}
            onChange={handleSqlChange}
            dialect={dialect}
            schema={schema}
          />
          <button
            onClick={handleOptimize}
            disabled={isOptimizing || !safetyCheck.safe || isLoadingSchema}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 active:scale-[0.99]"
          >
            {isOptimizing ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Analyzing query plan…
              </>
            ) : (
              <>
                <Play size={15} />
                Optimize Query
              </>
            )}
          </button>
          {!safetyCheck.safe && (
            <div className="p-3 rounded-lg bg-danger/10 border border-danger/20 text-xs text-danger space-y-1">
              <p className="font-semibold">Unsafe SQL detected — submission blocked</p>
              <ul className="list-disc list-inside space-y-0.5 text-danger/80">
                {safetyCheck.violations.map((v, i) => (
                  <li key={`violation-${i}`}>{v}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div>
          {isOptimizing && <OptimizeResultsSkeleton />}
          {error && !isOptimizing && (
            <div className="p-4 rounded-lg bg-danger/10 border border-danger/20">
              <p className="text-sm font-semibold text-danger mb-1">Optimization failed</p>
              <p className="text-xs text-danger/80">{error}</p>
              <button onClick={handleOptimize} className="mt-3 text-xs font-medium text-danger hover:text-danger/80 underline">
                Retry optimization
              </button>
            </div>
          )}
          {result && !isOptimizing && <OptimizeResultsPanel result={result} />}
          {!result && !isOptimizing && !error && (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center border border-dashed border-border rounded-xl p-8">
              <div className="w-12 h-12 rounded-xl bg-secondary border border-border flex items-center justify-center mb-4">
                <Zap size={22} className="text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground mb-1">No optimization results yet</p>
              <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">
                Enter your SQL query and click Optimize Query to receive plan analysis, confidence scoring, and optimized SQL.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
