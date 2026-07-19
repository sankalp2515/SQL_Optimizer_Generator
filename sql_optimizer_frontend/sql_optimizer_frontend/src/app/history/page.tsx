'use client';

import React, { useState, useEffect } from 'react';
import AppLayout from '@/components/AppLayout';
import { getHistory } from '@/lib/api';
import type { HistoryEntry } from '@/lib/types';
import { History, Zap, MessageSquare, CheckCircle2, XCircle, Clock, TrendingDown, Search, FileSearch } from 'lucide-react';

const STATUS_CONFIG: Record<string, { label: string; icon: React.ComponentType<{ size?: number; className?: string }>; className: string }> = {
  completed: { label: 'Completed', icon: CheckCircle2, className: 'text-positive bg-positive/10 border-positive/20' },
  failed: { label: 'Failed', icon: XCircle, className: 'text-destructive bg-destructive/10 border-destructive/20' },
  pending: { label: 'Pending', icon: Clock, className: 'text-warning bg-warning/10 border-warning/20' },
};

const TYPE_CONFIG: Record<string, { label: string; icon: React.ComponentType<{ size?: number; className?: string }>; className: string }> = {
  optimization: { label: 'Optimization', icon: Zap, className: 'text-primary bg-primary/10 border-primary/20' },
  analytics: { label: 'Analytics', icon: MessageSquare, className: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20' },
  explain: { label: 'Explain', icon: FileSearch, className: 'text-amber-400 bg-amber-400/10 border-amber-400/20' },
};

const FALLBACK_TYPE = { label: 'Unknown', icon: History, className: 'text-muted-foreground bg-muted/10 border-border' };
const FALLBACK_STATUS = { label: 'Unknown', icon: Clock, className: 'text-muted-foreground bg-muted/10 border-border' };

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function HistoryCard({ entry }: { entry: HistoryEntry }) {
  const status = STATUS_CONFIG[entry.status] ?? FALLBACK_STATUS;
  const type = TYPE_CONFIG[entry.type] ?? FALLBACK_TYPE;
  const StatusIcon = status.icon;
  const TypeIcon = type.icon;

  return (
    <div className="group flex items-start gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-all duration-150">
      <div className={`flex-shrink-0 flex items-center justify-center w-9 h-9 rounded-lg border ${type.className}`}>
        <TypeIcon size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{entry.title}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-medium border ${type.className}`}>
                <TypeIcon size={10} />
                {type.label}
              </span>
              <span className="text-2xs text-muted-foreground font-mono uppercase">{entry.dialect}</span>
            </div>
          </div>
          <span className={`flex-shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-2xs font-semibold border ${status.className}`}>
            <StatusIcon size={11} />
            {status.label}
          </span>
        </div>
        <div className="flex items-center gap-4 mt-2.5">
          {entry.confidenceScore != null && (
            <div className="flex items-center gap-1.5">
              <span className="text-2xs text-muted-foreground">Confidence</span>
              <span className="text-2xs font-semibold text-foreground">{entry.confidenceScore}%</span>
            </div>
          )}
          {entry.costReductionPct != null && (
            <div className="flex items-center gap-1.5">
              <TrendingDown size={11} className="text-positive" />
              <span className="text-2xs text-muted-foreground">Cost reduced</span>
              <span className="text-2xs font-semibold text-positive">{entry.costReductionPct}%</span>
            </div>
          )}
          <div className="ml-auto flex items-center gap-1 text-2xs text-muted-foreground">
            <span>{formatDate(entry.createdAt)}</span>
            <span>·</span>
            <span>{formatTime(entry.createdAt)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HistoryPage() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'optimization' | 'analytics' | 'explain'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'failed' | 'pending'>('all');
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getHistory()
      .then((data) => setEntries(data))
      .catch(() => setEntries([]))
      .finally(() => setIsLoading(false));
  }, []);

  const filtered = entries.filter((entry) => {
    const matchesSearch = entry.title.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === 'all' || entry.type === typeFilter;
    const matchesStatus = statusFilter === 'all' || entry.status === statusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  const completedCount = entries.filter((e) => e.status === 'completed').length;
  const failedCount = entries.filter((e) => e.status === 'failed').length;
  const optimizationCount = entries.filter((e) => e.type === 'optimization').length;

  return (
    <AppLayout>
      <div className="flex flex-col h-full overflow-y-auto">
        <div className="flex-shrink-0 px-6 py-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10 border border-primary/20">
              <History size={18} className="text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground">Query History</h1>
              <p className="text-xs text-muted-foreground mt-0.5">Past optimization and analytics sessions</p>
            </div>
          </div>
        </div>

        <div className="flex-1 px-6 py-5 space-y-5">
          {isLoading && (
            <div className="flex items-center justify-center py-16 text-muted-foreground gap-3">
              <span className="w-4 h-4 border-2 border-muted-foreground/30 border-t-muted-foreground rounded-full animate-spin" />
              <span className="text-sm">Loading history…</span>
            </div>
          )}

          {!isLoading && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { label: 'Total Sessions', value: entries.length, className: 'text-foreground' },
                  { label: 'Completed', value: completedCount, className: 'text-positive' },
                  { label: 'Failed', value: failedCount, className: 'text-destructive' },
                  { label: 'Optimizations', value: optimizationCount, className: 'text-primary' },
                ].map((stat) => (
                  <div key={stat.label} className="px-4 py-3 rounded-xl bg-card border border-border">
                    <p className="text-2xs text-muted-foreground">{stat.label}</p>
                    <p className={`text-2xl font-bold mt-0.5 ${stat.className}`}>{stat.value}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-48">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search history..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 rounded-lg bg-secondary border border-border">
                  {(['all', 'optimization', 'analytics', 'explain'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTypeFilter(t)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                        typeFilter === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {t === 'all' ? 'All Types' : t.charAt(0).toUpperCase() + t.slice(1)}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 p-1 rounded-lg bg-secondary border border-border">
                  {(['all', 'completed', 'failed'] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => setStatusFilter(s)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                        statusFilter === s ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {s === 'all' ? 'All Status' : s.charAt(0).toUpperCase() + s.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                {filtered.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <History size={32} className="text-muted-foreground mb-3" />
                    <p className="text-sm font-medium text-foreground">No results found</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {entries.length === 0
                        ? 'Run an optimization or analytics query to see history here.'
                        : 'Try adjusting your search or filters.'}
                    </p>
                  </div>
                ) : (
                  filtered.map((entry) => (
                    <HistoryCard key={entry.entryId} entry={entry} />
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
