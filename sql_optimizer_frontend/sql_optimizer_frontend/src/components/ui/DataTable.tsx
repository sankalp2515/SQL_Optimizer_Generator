'use client';

import React from 'react';
import { cn } from '@/lib/cn';
import { Skeleton } from '@/components/ui/LoadingSkeleton';

export interface ColumnDef<T> {
  /** Stable key for React and header association. */
  key: string;
  header: React.ReactNode;
  /** Cell renderer. Prefer this over string paths — it's type-safe. */
  cell: (row: T, rowIndex: number) => React.ReactNode;
  align?: 'left' | 'right' | 'center';
  /** e.g. 'w-32' or 'min-w-[200px]'. */
  widthClass?: string;
  /** Render as mono (ids, SQL, numbers). */
  mono?: boolean;
}

export interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  rows: T[];
  /** Stable row identity — falls back to index only if omitted. */
  rowKey?: (row: T, index: number) => string;
  /** Screen-reader summary of the table. Always provide one. */
  caption: string;
  /** Visually show the caption above the table (hidden by default). */
  showCaption?: boolean;
  isLoading?: boolean;
  skeletonRows?: number;
  /** Rendered inside the table chrome when rows is empty and not loading. */
  emptyContent?: React.ReactNode;
  onRowClick?: (row: T) => void;
  className?: string;
}

const ALIGN = { left: 'text-left', right: 'text-right', center: 'text-center' } as const;

/**
 * Accessible, responsive data table. Wide content scrolls inside the
 * component (the page never scrolls horizontally). Handles its own
 * loading skeleton and empty state so consumers stay declarative.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  caption,
  showCaption = false,
  isLoading = false,
  skeletonRows = 5,
  emptyContent,
  onRowClick,
  className,
}: DataTableProps<T>) {
  return (
    <div className={cn('rounded-lg border border-border bg-card overflow-hidden', className)}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption
            className={
              showCaption
                ? 'px-4 py-3 text-left text-xs font-semibold text-foreground border-b border-border'
                : 'sr-only'
            }
          >
            {caption}
          </caption>
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    'px-4 py-2.5 text-2xs font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap',
                    ALIGN[col.align ?? 'left'],
                    col.widthClass
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading &&
              Array.from({ length: skeletonRows }, (_, i) => (
                <tr key={`skeleton-${i}`} className="border-b border-border last:border-0">
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3">
                      <Skeleton className="h-4 w-full max-w-[12rem]" />
                    </td>
                  ))}
                </tr>
              ))}

            {!isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-2">
                  {emptyContent ?? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      No data to display.
                    </p>
                  )}
                </td>
              </tr>
            )}

            {!isLoading &&
              rows.map((row, rowIndex) => (
                <tr
                  key={rowKey ? rowKey(row, rowIndex) : rowIndex}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'border-b border-border last:border-0 transition-colors',
                    onRowClick &&
                      'cursor-pointer hover:bg-secondary/40 focus-within:bg-secondary/40'
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        'px-4 py-3 text-foreground align-top',
                        ALIGN[col.align ?? 'left'],
                        col.mono && 'font-mono text-xs'
                      )}
                    >
                      {col.cell(row, rowIndex)}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
