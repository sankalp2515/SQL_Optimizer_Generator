'use client';

import React, { useState } from 'react';
import { Key, Link, Zap, Hash, ChevronDown, ChevronUp, Table2, Eye, EyeOff } from 'lucide-react';
import type { TableMetadata, ColumnMetadata, SqlDialect } from '@/lib/types';
import StatusBadge from '@/components/ui/StatusBadge';

interface SchemaTableDetailProps {
  table: TableMetadata;
  dialect: SqlDialect;
}

function ColumnTypeBadge({ type }: { type: string }) {
  const isNumeric = /int|numeric|decimal|float|double|real|serial|bigint|smallint/.test(type.toLowerCase());
  const isText = /varchar|text|char|uuid|json|jsonb/.test(type.toLowerCase());
  const isTemporal = /timestamp|date|time|interval/.test(type.toLowerCase());
  const isBool = /bool/.test(type.toLowerCase());

  const variant = isNumeric ? 'positive' : isText ? 'cyan' : isTemporal ? 'warning' : isBool ? 'primary' : 'muted';

  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-2xs font-mono font-medium border ${
      variant === 'positive' ? 'bg-positive/10 text-positive border-positive/20' :
      variant === 'cyan' ? 'bg-accent/10 text-cyan border-accent/20' :
      variant === 'warning' ? 'bg-warning/10 text-warning border-warning/20' :
      variant === 'primary'? 'bg-primary/10 text-primary border-primary/20' : 'bg-secondary text-muted-foreground border-border'
    }`}>
      {type}
    </span>
  );
}

function formatCardinality(n?: number): string {
  if (n == null) return '—';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toLocaleString();
}

const SAMPLE_DATA: Record<string, Record<string, unknown>[]> = {
  orders: [
    { order_id: 2847391, customer_id: 10482, product_id: 38291, status: 'completed', total_amount: '284.99', discount_pct: '5.00', created_at: '2026-04-28 14:22:11+00', region_code: 'US', fulfillment_center: 'PHX-01' },
    { order_id: 2847390, customer_id: 92841, product_id: 12048, status: 'shipped', total_amount: '49.99', discount_pct: null, created_at: '2026-04-28 13:58:44+00', region_code: 'GB', fulfillment_center: 'LHR-02' },
    { order_id: 2847389, customer_id: 18472, product_id: 72918, status: 'processing', total_amount: '1,249.00', discount_pct: '10.00', created_at: '2026-04-28 13:41:02+00', region_code: 'DE', fulfillment_center: 'FRA-01' },
  ],
  customers: [
    { customer_id: 10482, email: 'petra.novak@example.cz', full_name: 'Petra Novák', tier: 'gold', country_code: 'CZ', created_at: '2023-11-14 09:22:00+00', last_login_at: '2026-04-28 08:14:22+00', is_active: true },
    { customer_id: 92841, email: 'james.okafor@example.ng', full_name: 'James Okafor', tier: 'silver', country_code: 'NG', created_at: '2024-03-02 15:44:00+00', last_login_at: '2026-04-27 21:09:11+00', is_active: true },
    { customer_id: 18472, email: 'yuki.tanaka@example.jp', full_name: 'Yuki Tanaka', tier: 'platinum', country_code: 'JP', created_at: '2022-07-19 11:30:00+00', last_login_at: '2026-04-28 07:52:38+00', is_active: true },
  ],
};

export default function SchemaTableDetail({ table, dialect }: SchemaTableDetailProps) {
  const [activeTab, setActiveTab] = useState<'columns' | 'indexes' | 'sample'>('columns');
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  const [sortField, setSortField] = useState<keyof ColumnMetadata | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const tabs = [
    { id: 'columns' as const, label: `Columns (${table.columns.length})` },
    { id: 'indexes' as const, label: `Indexes (${table.indexes?.length ?? 0})` },
    { id: 'sample' as const, label: 'Sample Data' },
  ];

  const toggleColVisibility = (name: string) => {
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const handleSort = (field: keyof ColumnMetadata) => {
    if (sortField === field) {
      setSortDir((d) => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const sortedColumns = [...table.columns].sort((a, b) => {
    if (!sortField) return 0;
    const av = a[sortField];
    const bv = b[sortField];
    if (av == null) return 1;
    if (bv == null) return -1;
    const cmp = String(av).localeCompare(String(bv));
    return sortDir === 'asc' ? cmp : -cmp;
  });

  const sampleRows = SAMPLE_DATA[table.tableName ?? table.name] ?? [];

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden flex flex-col">
      {/* Table header */}
      <div className="px-5 py-4 border-b border-border bg-muted/50">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Table2 size={15} className="text-accent" />
              <h2 className="text-sm font-semibold font-mono text-foreground">{table.tableName}</h2>
              {table.schema && (
                <span className="text-2xs text-muted-foreground font-mono">({table.schema})</span>
              )}
            </div>
            {table.description && (
              <p className="text-xs text-muted-foreground">{table.description}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="text-right">
              <p className="text-2xs text-muted-foreground">Est. row count</p>
              <p className="text-sm font-bold font-tabular text-foreground">
                {table.rowCount != null ? table.rowCount.toLocaleString() : '—'}
              </p>
            </div>
            <StatusBadge label={dialect} variant="primary" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border bg-muted/30">
        {tabs.map((tab) => (
          <button
            key={`schema-tab-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={`
              px-4 py-2.5 text-xs font-medium transition-colors
              ${activeTab === tab.id
                ? 'text-accent border-b-2 border-accent bg-accent/5' :'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }
            `}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-auto scrollbar-thin">
        {activeTab === 'columns' && (
          <table className="w-full text-xs">
            <thead className="sticky top-0 z-10">
              <tr className="border-b border-border bg-muted/80">
                {[
                  { key: 'name' as const, label: 'Column Name' },
                  { key: 'type' as const, label: 'Type' },
                  { key: 'nullable' as const, label: 'Nullable' },
                ].map((col) => (
                  <th
                    key={`col-th-${col.key}`}
                    className="px-4 py-2.5 text-left text-2xs font-semibold uppercase tracking-widest text-muted-foreground cursor-pointer hover:text-foreground transition-colors whitespace-nowrap"
                    onClick={() => handleSort(col.key)}
                  >
                    <span className="flex items-center gap-1">
                      {col.label}
                      {sortField === col.key && (
                        sortDir === 'asc' ? <ChevronUp size={10} /> : <ChevronDown size={10} />
                      )}
                    </span>
                  </th>
                ))}
                <th className="px-4 py-2.5 text-left text-2xs font-semibold uppercase tracking-widest text-muted-foreground whitespace-nowrap">
                  Constraints
                </th>
                <th className="px-4 py-2.5 text-right text-2xs font-semibold uppercase tracking-widest text-muted-foreground whitespace-nowrap">
                  Cardinality
                </th>
                <th className="px-4 py-2.5 text-center text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Vis
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedColumns.map((col) => {
                const isHidden = hiddenCols.has(col.name);
                return (
                  <tr
                    key={`col-row-${col.name}`}
                    className={`
                      border-b border-border/50 transition-colors
                      ${isHidden ? 'opacity-40' : 'hover:bg-secondary/30'}
                    `}
                  >
                    <td className="px-4 py-2.5">
                      <span className="font-mono font-medium text-foreground">{col.name}</span>
                      {col.defaultValue != null && (
                        <span className="ml-2 text-2xs text-muted-foreground font-mono">
                          = {String(col.defaultValue)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <ColumnTypeBadge type={col.type ?? col.dataType} />
                    </td>
                    <td className="px-4 py-2.5">
                      {col.nullable ? (
                        <span className="text-2xs text-muted-foreground">nullable</span>
                      ) : (
                        <span className="text-2xs font-medium text-foreground">NOT NULL</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {col.isPrimaryKey && (
                          <span className="flex items-center gap-1 text-2xs text-warning font-medium">
                            <Key size={10} className="text-warning" />PK
                          </span>
                        )}
                        {col.isForeignKey && col.referencesTable && (
                          <span className="flex items-center gap-1 text-2xs text-cyan font-medium" title={`→ ${col.referencesTable}.${col.referencesColumn}`}>
                            <Link size={10} className="text-cyan" />
                            FK→{col.referencesTable}
                          </span>
                        )}
                        {col.isIndexed && !col.isPrimaryKey && (
                          <span className="flex items-center gap-1 text-2xs text-muted-foreground">
                            <Zap size={10} />IDX
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <span className="text-2xs font-mono text-muted-foreground font-tabular">
                        {formatCardinality(col.cardinality)}
                        {col.cardinality != null && (
                          <span className="ml-1 text-2xs text-muted-foreground/50">
                            <Hash size={8} className="inline" />
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <button
                        onClick={() => toggleColVisibility(col.name)}
                        className="text-muted-foreground hover:text-foreground transition-colors"
                        aria-label={isHidden ? `Show ${col.name}` : `Hide ${col.name}`}
                      >
                        {isHidden ? <EyeOff size={12} /> : <Eye size={12} />}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {activeTab === 'indexes' && (
          <div className="p-4 space-y-2">
            {!table.indexes || table.indexes.length === 0 ? (
              <p className="text-xs text-muted-foreground p-4 text-center">
                No indexes defined for {table.tableName}
              </p>
            ) : (
              table.indexes.map((idx) => (
                <div key={`idx-${idx.indexName}`} className="p-3.5 bg-secondary/30 border border-border rounded-lg space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold font-mono text-foreground">{idx.indexName}</span>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge label={idx.indexType.toUpperCase()} variant="primary" />
                      {idx.isUnique && <StatusBadge label="UNIQUE" variant="warning" />}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-2xs text-muted-foreground">
                    <span>Columns:</span>
                    {idx.columns.map((c) => (
                      <span key={`idx-col-${idx.indexName}-${c}`} className="font-mono text-foreground bg-secondary px-1.5 py-0.5 rounded border border-border">
                        {c}
                      </span>
                    ))}
                  </div>
                  <pre className="text-2xs font-mono text-cyan bg-background border border-border rounded p-2 overflow-x-auto scrollbar-thin">
                    {`CREATE ${idx.isUnique ? 'UNIQUE ' : ''}INDEX ${idx.indexName}\n  ON ${table.tableName} USING ${idx.indexType} (${idx.columns.join(', ')});`}
                  </pre>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'sample' && (
          <div className="p-4">
            {sampleRows.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-xs text-muted-foreground">
                  No sample data available for <span className="font-mono">{table.tableName}</span>
                </p>
                <p className="text-2xs text-muted-foreground mt-1">
                  Sample data is loaded from the backend sandbox — connect API to view live samples.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border">
                      {table.columns.filter((c) => !hiddenCols.has(c.name)).map((col) => (
                        <th
                          key={`sample-th-${col.name}`}
                          className="px-3 py-2 text-left text-2xs font-semibold uppercase tracking-widest text-muted-foreground whitespace-nowrap"
                        >
                          {col.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sampleRows.map((row: Record<string, unknown>, ri: number) => (
                      <tr key={`sample-row-${ri}`} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                        {table.columns.filter((c) => !hiddenCols.has(c.name)).map((col) => {
                          const val = row[col.name];
                          return (
                            <td
                              key={`sample-cell-${col.name}-${ri}`}
                              className="px-3 py-2 font-mono text-2xs whitespace-nowrap"
                            >
                              {val == null ? (
                                <span className="text-muted-foreground/50 italic">NULL</span>
                              ) : typeof val === 'boolean' ? (
                                <span className={val ? 'text-positive' : 'text-danger'}>{String(val)}</span>
                              ) : (
                                <span className="text-foreground">{String(val)}</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-2xs text-muted-foreground mt-3 px-1">
                  Showing {sampleRows.length} sample rows · Hidden columns ({hiddenCols.size}) excluded
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}