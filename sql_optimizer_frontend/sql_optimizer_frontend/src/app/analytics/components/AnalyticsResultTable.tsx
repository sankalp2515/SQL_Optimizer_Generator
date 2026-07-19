'use client';

import React, { useState, useMemo } from 'react';
import { ChevronUp, ChevronDown, ChevronsUpDown, Download } from 'lucide-react';
import type { AnalyticsResultColumn } from '@/lib/types';

interface AnalyticsResultTableProps {
  columns: AnalyticsResultColumn[];
  rows: Record<string, unknown>[];
  totalRows: number;
}

type SortDir = 'asc' | 'desc' | null;

function formatCellValue(value: unknown, type: AnalyticsResultColumn['type']): string {
  if (value == null) return '—';
  if (type === 'number') {
    const n = Number(value);
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
    if (n >= 1_000) return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
    return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  if (type === 'boolean') return value ? 'true' : 'false';
  return String(value);
}

function typeColor(type: AnalyticsResultColumn['type']): string {
  const map: Record<AnalyticsResultColumn['type'], string> = {
    text: 'text-cyan',
    number: 'text-positive',
    date: 'text-warning',
    boolean: 'text-primary',
    json: 'text-muted-foreground',
  };
  return map[type];
}

const PAGE_SIZE_OPTIONS = [10, 25, 50];

export default function AnalyticsResultTable({ columns, rows, totalRows }: AnalyticsResultTableProps) {
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const handleSort = (col: string) => {
    if (sortCol !== col) {
      setSortCol(col);
      setSortDir('asc');
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else if (sortDir === 'desc') {
      setSortCol(null);
      setSortDir(null);
    }
    setPage(1);
  };

  const sorted = useMemo(() => {
    if (!sortCol || !sortDir) return rows;
    return [...rows].sort((a, b) => {
      const av = a[sortCol];
      const bv = b[sortCol];
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      const as = String(av);
      const bs = String(bv);
      return sortDir === 'asc' ? as.localeCompare(bs) : bs.localeCompare(as);
    });
  }, [rows, sortCol, sortDir]);

  const totalPages = Math.ceil(sorted.length / pageSize);
  const paginated = sorted.slice((page - 1) * pageSize, page * pageSize);

  const handleDownloadCsv = () => {
    const header = columns.map((c) => c.name).join(',');
    const body = rows.map((r) => columns.map((c) => JSON.stringify(r[c.name] ?? '')).join(',')).join('\n');
    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'analytics_result.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      {/* Table header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-muted/50">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-foreground">Query Results</span>
          <span className="text-2xs text-muted-foreground font-tabular">
            {totalRows.toLocaleString()} rows
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-2xs text-muted-foreground">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
              className="bg-secondary border border-border rounded px-1.5 py-0.5 text-foreground focus:outline-none"
            >
              {PAGE_SIZE_OPTIONS.map((s) => (
                <option key={`ps-${s}`} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <button
            onClick={handleDownloadCsv}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-2xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary border border-border transition-colors"
          >
            <Download size={11} />
            CSV
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="px-3 py-2.5 text-left text-2xs font-semibold uppercase tracking-widest text-muted-foreground w-10">
                #
              </th>
              {columns.map((col) => (
                <th
                  key={`th-${col.name}`}
                  className="px-3 py-2.5 text-left whitespace-nowrap cursor-pointer hover:bg-secondary/50 transition-colors select-none"
                  onClick={() => handleSort(col.name)}
                >
                  <div className="flex items-center gap-1.5">
                    <span className={`text-2xs font-semibold uppercase tracking-widest ${typeColor(col.type)}`}>
                      {col.type}
                    </span>
                    <span className="font-medium text-foreground">{col.name}</span>
                    <span className="text-muted-foreground">
                      {sortCol === col.name && sortDir === 'asc' && <ChevronUp size={11} />}
                      {sortCol === col.name && sortDir === 'desc' && <ChevronDown size={11} />}
                      {sortCol !== col.name && <ChevronsUpDown size={11} className="opacity-30" />}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginated.map((row, ri) => (
              <tr
                key={`result-row-${(page - 1) * pageSize + ri}`}
                className="border-b border-border/50 hover:bg-secondary/30 transition-colors"
              >
                <td className="px-3 py-2.5 text-2xs text-muted-foreground font-tabular font-mono">
                  {(page - 1) * pageSize + ri + 1}
                </td>
                {columns.map((col) => (
                  <td
                    key={`cell-${col.name}-${ri}`}
                    className={`px-3 py-2.5 font-tabular whitespace-nowrap ${
                      col.type === 'number' ? 'text-right text-positive font-medium' :
                      col.type === 'text' ? 'text-foreground' :
                      col.type === 'date'? 'text-warning font-mono text-2xs' : 'text-muted-foreground'
                    }`}
                  >
                    {col.type === 'number' && Number(row[col.name]) >= 10000
                      ? formatCellValue(row[col.name], col.type)
                      : formatCellValue(row[col.name], col.type)
                    }
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-4 py-2.5 border-t border-border bg-muted/30">
        <span className="text-2xs text-muted-foreground font-tabular">
          Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, sorted.length)} of {sorted.length.toLocaleString()} rows
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setPage(1)}
            disabled={page === 1}
            className="px-2 py-1 rounded text-2xs text-muted-foreground hover:text-foreground hover:bg-secondary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            «
          </button>
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-2 py-1 rounded text-2xs text-muted-foreground hover:text-foreground hover:bg-secondary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            ‹
          </button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const start = Math.max(1, Math.min(page - 2, totalPages - 4));
            const p = start + i;
            if (p > totalPages) return null;
            return (
              <button
                key={`page-btn-${p}`}
                onClick={() => setPage(p)}
                className={`px-2.5 py-1 rounded text-2xs font-medium transition-colors ${
                  page === p
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                }`}
              >
                {p}
              </button>
            );
          })}
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-2 py-1 rounded text-2xs text-muted-foreground hover:text-foreground hover:bg-secondary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            ›
          </button>
          <button
            onClick={() => setPage(totalPages)}
            disabled={page === totalPages}
            className="px-2 py-1 rounded text-2xs text-muted-foreground hover:text-foreground hover:bg-secondary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            »
          </button>
        </div>
      </div>
    </div>
  );
}