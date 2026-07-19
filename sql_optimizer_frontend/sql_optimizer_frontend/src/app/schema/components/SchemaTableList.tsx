'use client';

import React, { useState } from 'react';
import { Search, Table2, Key, Link } from 'lucide-react';
import type { TableMetadata } from '@/lib/types';
import StatusBadge from '@/components/ui/StatusBadge';

interface SchemaTableListProps {
  tables: TableMetadata[];
  selectedTable: TableMetadata;
  onSelect: (table: TableMetadata) => void;
}

function formatRowCount(n?: number): string {
  if (n == null) return '—';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toLocaleString();
}

function rowCountVariant(n?: number): 'danger' | 'warning' | 'muted' {
  if (!n) return 'muted';
  if (n >= 5_000_000) return 'danger';
  if (n >= 1_000_000) return 'warning';
  return 'muted';
}

export default function SchemaTableList({ tables, selectedTable, onSelect }: SchemaTableListProps) {
  const [search, setSearch] = useState('');

  const filtered = tables.filter((t) =>
    (t.tableName ?? t.name).toLowerCase().includes(search.toLowerCase()) ||
    (t.description ?? '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border bg-muted/50">
        <p className="text-xs font-semibold text-foreground mb-2">
          Tables
          <span className="ml-2 text-2xs text-muted-foreground font-tabular">({tables.length})</span>
        </p>
        <div className="relative">
          <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter tables…"
            className="w-full bg-secondary border border-border rounded-md pl-7 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
      </div>

      {/* Table items */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {filtered.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-xs text-muted-foreground">No tables match &quot;{search}&quot;</p>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {filtered.map((table) => {
              const isSelected = table.tableName === selectedTable.tableName;
              const pkCount = table.columns.filter((c) => c.isPrimaryKey).length;
              const fkCount = table.columns.filter((c) => c.isForeignKey).length;
              const idxCount = table.indexes?.length ?? 0;

              return (
                <button
                  key={`tbl-item-${table.tableName}`}
                  onClick={() => onSelect(table)}
                  className={`
                    w-full text-left px-4 py-3 transition-colors
                    ${isSelected
                      ? 'bg-primary/10 border-l-2 border-primary' :'hover:bg-secondary/50 border-l-2 border-transparent'
                    }
                  `}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <Table2 size={13} className={isSelected ? 'text-primary' : 'text-muted-foreground'} />
                      <span className={`text-xs font-semibold font-mono truncate ${isSelected ? 'text-primary' : 'text-foreground'}`}>
                        {table.tableName}
                      </span>
                    </div>
                    <StatusBadge
                      label={formatRowCount(table.rowCount)}
                      variant={rowCountVariant(table.rowCount)}
                    />
                  </div>
                  {table.description && (
                    <p className="text-2xs text-muted-foreground mb-2 leading-relaxed truncate">
                      {table.description}
                    </p>
                  )}
                  <div className="flex items-center gap-3 text-2xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <span className="text-foreground font-tabular font-medium">{table.columns.length}</span> cols
                    </span>
                    {pkCount > 0 && (
                      <span className="flex items-center gap-1">
                        <Key size={9} className="text-warning" />
                        <span>{pkCount} PK</span>
                      </span>
                    )}
                    {fkCount > 0 && (
                      <span className="flex items-center gap-1">
                        <Link size={9} className="text-cyan" />
                        <span>{fkCount} FK</span>
                      </span>
                    )}
                    {idxCount > 0 && (
                      <span className="text-2xs">
                        {idxCount} idx
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}