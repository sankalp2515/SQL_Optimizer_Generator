'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import {
  TrendingDown, AlertTriangle, Lightbulb, ChevronDown, ChevronUp,
  Copy, Check, Info, Zap, BarChart2, Shield,
} from 'lucide-react';
import type { OptimizationResult, RiskFlag, IndexSuggestion, BusinessImpact } from '@/lib/types';
import ConfidenceRadial from '@/components/ui/ConfidenceRadial';
import StatusBadge, { riskLevelToVariant } from '@/components/ui/StatusBadge';

const PlanCostChart = dynamic(() => import('@/components/ui/PlanCostChart'), { ssr: false });

interface OptimizeResultsPanelProps {
  result: OptimizationResult;
}

function MetricCard({
  label,
  value,
  sub,
  variant = 'default',
}: {
  label: string;
  value: string;
  sub?: string;
  variant?: 'positive' | 'warning' | 'danger' | 'default';
}) {
  const valueColor = {
    positive: 'text-positive',
    warning: 'text-warning',
    danger: 'text-danger',
    default: 'text-foreground',
  }[variant];

  return (
    <div className="bg-card border border-border rounded-lg p-3.5 space-y-1">
      <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className={`text-2xl font-bold font-tabular leading-none ${valueColor}`}>{value}</p>
      {sub && <p className="text-2xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

function RiskFlagCard({ flag }: { flag: RiskFlag }) {
  const [expanded, setExpanded] = useState(false);
  const variant = riskLevelToVariant(flag.level);

  return (
    <div className={`rounded-lg border p-3 space-y-1.5 ${
      flag.level === 'critical' || flag.level === 'high' ? 'border-danger/30 bg-danger/5' :
      flag.level === 'medium'? 'border-warning/30 bg-warning/5' : 'border-border bg-secondary/30'
    }`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <StatusBadge label={flag.level.toUpperCase()} variant={variant} />
          <span className="text-xs font-medium text-foreground truncate">{flag.code}</span>
        </div>
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex-shrink-0 text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Toggle risk detail"
        >
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">{flag.message}</p>
      {expanded && flag.suggestion && (
        <div className="pt-1 border-t border-border/50">
          <p className="text-xs text-foreground leading-relaxed">
            <span className="font-medium">Suggestion: </span>{flag.suggestion}
          </p>
          {flag.affectedClause && (
            <p className="text-2xs text-muted-foreground mt-1 font-mono">
              Affected: {flag.affectedClause} clause
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function IndexSuggestionCard({ suggestion }: { suggestion: IndexSuggestion }) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(suggestion.createStatement);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-card border border-border rounded-lg p-3.5 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-foreground font-mono">{suggestion.tableName}</span>
            <StatusBadge label={`${suggestion.estimatedSpeedup}× faster`} variant="positive" />
          </div>
          <p className="text-2xs text-muted-foreground font-mono truncate">
            ({suggestion.columns.join(', ')})
          </p>
        </div>
        <button
          onClick={() => setExpanded((v) => !v)}
          className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
        >
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>
      {expanded && (
        <div className="space-y-2 pt-1 border-t border-border/50">
          <p className="text-xs text-muted-foreground leading-relaxed">{suggestion.rationale}</p>
          <div className="relative">
            <pre className="text-2xs font-mono bg-background border border-border rounded-md p-2.5 overflow-x-auto scrollbar-thin text-cyan leading-relaxed">
              {suggestion.createStatement}
            </pre>
            <button
              onClick={handleCopy}
              className="absolute top-2 right-2 p-1.5 rounded-md bg-secondary hover:bg-border transition-colors"
              aria-label="Copy CREATE INDEX statement"
            >
              {copied ? <Check size={11} className="text-positive" /> : <Copy size={11} className="text-muted-foreground" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function BusinessImpactCard({ impact }: { impact: BusinessImpact }) {
  const icons = {
    performance: <Zap size={14} className="text-primary" />,
    cost: <TrendingDown size={14} className="text-positive" />,
    reliability: <Shield size={14} className="text-cyan" />,
    scalability: <BarChart2 size={14} className="text-warning" />,
  };

  return (
    <div className="bg-card border border-border rounded-lg p-3.5 space-y-1.5">
      <div className="flex items-center gap-2">
        {icons[impact.category]}
        <span className="text-xs font-semibold text-foreground">{impact.summary}</span>
        {impact.estimatedSavingPct != null && (
          <StatusBadge label={`−${impact.estimatedSavingPct}%`} variant="positive" />
        )}
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">{impact.detail}</p>
    </div>
  );
}

export default function OptimizeResultsPanel({ result }: OptimizeResultsPanelProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'plan' | 'risks' | 'indexes' | 'impact'>('overview');

  const tabs = [
    { id: 'overview' as const, label: 'Overview' },
    { id: 'plan' as const, label: 'Plan Diff' },
    { id: 'risks' as const, label: `Risks (${result.riskFlags.length})` },
    { id: 'indexes' as const, label: `Indexes (${result.indexSuggestions.length})` },
    { id: 'impact' as const, label: 'Impact' },
  ];

  const criticalRisks = result.riskFlags.filter((f) => f.level === 'critical' || f.level === 'high');

  return (
    <div className="space-y-3 animate-fade-in">
      {/* Critical risk alert */}
      {criticalRisks.length > 0 && (
        <div className="flex items-start gap-2.5 p-3 rounded-lg bg-danger/10 border border-danger/20">
          <AlertTriangle size={14} className="text-danger flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-danger">
              {criticalRisks.length} high-severity risk{criticalRisks.length > 1 ? 's' : ''} detected
            </p>
            <p className="text-2xs text-danger/80 mt-0.5">
              Review all risk flags before deploying the optimized query to production.
            </p>
          </div>
        </div>
      )}

      {/* Plan source */}
      <div
        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-2xs font-medium ${
          result.planSource === 'live'
            ? 'bg-positive/10 text-positive border-positive/20'
            : 'bg-secondary text-muted-foreground border-border'
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            result.planSource === 'live' ? 'bg-positive' : 'bg-muted-foreground'
          }`}
        />
        {result.planSource === 'live'
          ? 'Live plans — real EXPLAIN output from your database'
          : 'Estimated plans — connect a database via "Live plans" for real EXPLAIN output'}
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-2">
        <MetricCard
          label="Cost Reduction"
          value={`−${result.costReductionPct.toFixed(1)}%`}
          sub={`${result.planBefore.totalCost.toLocaleString('en-US', { maximumFractionDigits: 0 })} → ${result.planAfter.totalCost.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
          variant="positive"
        />
        <MetricCard
          label="Exec Time Delta"
          value={result.executionTimeDeltaMs != null ? `${result.executionTimeDeltaMs.toFixed(0)}ms` : 'N/A'}
          sub={
            result.planBefore.executionTime != null && result.planAfter.executionTime != null
              ? `${result.planBefore.executionTime.toFixed(0)}ms → ${result.planAfter.executionTime.toFixed(0)}ms`
              : 'derived from planner cost'
          }
          variant="positive"
        />
      </div>

      {/* Confidence + trace */}
      <div className="flex items-center gap-3 p-3 bg-card border border-border rounded-lg">
        <ConfidenceRadial score={result.confidenceScore} size={80} />
        <div className="flex-1 min-w-0 space-y-1.5">
          <p className="text-xs font-semibold text-foreground">Optimization Confidence</p>
          <p className="text-2xs text-muted-foreground font-mono">Trace: {result.traceId}</p>
          <div className="flex flex-wrap gap-1">
            {result.optimizationTechniques.map((t) => (
              <StatusBadge key={`tech-${t}`} label={t} variant="primary" />
            ))}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="flex border-b border-border overflow-x-auto scrollbar-thin">
          {tabs.map((tab) => (
            <button
              key={`tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`
                px-4 py-2.5 text-xs font-medium whitespace-nowrap transition-colors
                ${activeTab === tab.id
                  ? 'text-primary border-b-2 border-primary bg-primary/5' :'text-muted-foreground hover:text-foreground hover:bg-secondary'
                }
              `}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-4">
          {activeTab === 'overview' && (
            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <Info size={13} className="text-muted-foreground flex-shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground leading-relaxed">{result.explanation}</p>
              </div>
              <div className="pt-2 border-t border-border">
                <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Optimized SQL Preview</p>
                <pre className="text-2xs font-mono bg-background border border-border rounded-md p-3 overflow-x-auto scrollbar-thin text-foreground leading-relaxed max-h-48">
                  {result.optimizedSql}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'plan' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-secondary border border-border space-y-1">
                  <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">Before</p>
                  <p className="text-lg font-bold font-tabular text-muted-foreground">
                    {result.planBefore.totalCost.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </p>
                  <p className="text-2xs text-muted-foreground">planner cost units</p>
                </div>
                <div className="p-3 rounded-lg bg-positive/10 border border-positive/20 space-y-1">
                  <p className="text-2xs font-semibold uppercase tracking-widest text-positive/70">After</p>
                  <p className="text-lg font-bold font-tabular text-positive">
                    {result.planAfter.totalCost.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </p>
                  <p className="text-2xs text-positive/70">planner cost units</p>
                </div>
              </div>
              <PlanCostChart planBefore={result.planBefore} planAfter={result.planAfter} />
              <div className="space-y-2">
                <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">Plan Nodes</p>
                <div className="space-y-1">
                  {result.planAfter.planNodes.map((node, i) => (
                    <div key={`plan-node-after-${i}`} className="flex items-center gap-2 text-xs">
                      <span className="font-mono text-positive bg-positive/10 px-1.5 py-0.5 rounded text-2xs">
                        {node.nodeType}
                      </span>
                      <span className="text-muted-foreground font-tabular">
                        cost: {node.cost.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                      </span>
                      <span className="text-muted-foreground font-tabular">
                        rows: {node.rows.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'risks' && (
            <div className="space-y-2">
              {result.riskFlags.length === 0 ? (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-positive/10 border border-positive/20">
                  <Shield size={14} className="text-positive" />
                  <p className="text-xs font-medium text-positive">No risk flags — optimization is semantically safe</p>
                </div>
              ) : (
                result.riskFlags.map((flag) => (
                  <RiskFlagCard key={flag.flagId} flag={flag} />
                ))
              )}
            </div>
          )}

          {activeTab === 'indexes' && (
            <div className="space-y-2">
              {result.indexSuggestions.length === 0 ? (
                <p className="text-xs text-muted-foreground">No additional indexes recommended — existing indexes are sufficient.</p>
              ) : (
                <>
                  <div className="flex items-center gap-1.5 mb-1">
                    <Lightbulb size={13} className="text-warning" />
                    <p className="text-xs text-muted-foreground">
                      {result.indexSuggestions.length} index suggestion{result.indexSuggestions.length > 1 ? 's' : ''} — expand to copy CREATE statements
                    </p>
                  </div>
                  {result.indexSuggestions.map((s) => (
                    <IndexSuggestionCard key={s.suggestionId} suggestion={s} />
                  ))}
                </>
              )}
            </div>
          )}

          {activeTab === 'impact' && (
            <div className="space-y-2">
              {result.businessImpacts.map((impact, i) => (
                <BusinessImpactCard key={`impact-${impact.category}-${i}`} impact={impact} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}