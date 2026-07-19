'use client';

import React from 'react';
import { AlertTriangle, RefreshCw, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';

export interface AsyncSectionProps<T> {
  isLoading: boolean;
  /** Error message, Error object, or API error — anything truthy renders the error state. */
  error?: unknown;
  data: T | null | undefined;
  /** Decides "empty" for non-null data. Default: empty array ⇒ empty. */
  isEmpty?: (data: T) => boolean;
  /** Skeleton or spinner shown while loading. */
  loadingFallback: React.ReactNode;
  /** Empty-state config (or a fully custom node). */
  empty:
    | {
        icon: LucideIcon;
        title: string;
        description: string;
        action?: { label: string; onClick: () => void };
      }
    | React.ReactNode;
  /** Retry callback — renders a "Try again" button in the error state. */
  onRetry?: () => void;
  children: (data: T) => React.ReactNode;
  className?: string;
}

function errorMessage(error: unknown): string {
  if (typeof error === 'string') return error;
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

function defaultIsEmpty(data: unknown): boolean {
  return Array.isArray(data) ? data.length === 0 : data == null;
}

/**
 * Standardizes the four states every data-driven view has:
 * loading → error → empty → content. Guarantees loading is announced
 * to screen readers and errors are rendered as alerts with retry.
 *
 *   <AsyncSection
 *     isLoading={query.isLoading}
 *     error={query.error}
 *     data={query.data}
 *     onRetry={() => query.refetch()}
 *     loadingFallback={<SchemaTableSkeleton />}
 *     empty={{ icon: Database, title: 'No tables', description: 'Upload a schema to begin.' }}
 *   >
 *     {(tables) => <SchemaTableList tables={tables} />}
 *   </AsyncSection>
 */
export function AsyncSection<T>({
  isLoading,
  error,
  data,
  isEmpty = defaultIsEmpty,
  loadingFallback,
  empty,
  onRetry,
  children,
  className,
}: AsyncSectionProps<T>) {
  if (isLoading) {
    return (
      <div className={className} role="status" aria-live="polite" aria-label="Loading content">
        {loadingFallback}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className={cn(
          'flex flex-col items-center justify-center py-12 px-6 text-center',
          'rounded-xl border border-danger/20 bg-danger/5',
          className
        )}
      >
        <div className="w-10 h-10 rounded-lg bg-danger/10 border border-danger/20 flex items-center justify-center mb-3">
          <AlertTriangle size={18} className="text-danger" aria-hidden="true" />
        </div>
        <p className="text-sm font-medium text-foreground mb-1">Couldn&apos;t load this section</p>
        <p className="text-xs text-muted-foreground max-w-sm mb-4">{errorMessage(error)}</p>
        {onRetry && (
          <Button variant="outline" size="sm" leftIcon={RefreshCw} onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  if (data == null || isEmpty(data)) {
    if (React.isValidElement(empty) || empty == null)
      return <div className={className}>{empty}</div>;
    const cfg = empty as Exclude<AsyncSectionProps<T>['empty'], React.ReactNode>;
    return (
      <div className={className}>
        <EmptyState
          icon={cfg.icon}
          title={cfg.title}
          description={cfg.description}
          action={cfg.action}
        />
      </div>
    );
  }

  return <div className={className}>{children(data)}</div>;
}
