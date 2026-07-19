import React from 'react';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return <div className={`animate-pulse bg-secondary rounded-md ${className}`} />;
}

export function OptimizeResultsSkeleton() {
  return (
    <div className="space-y-4 animate-fade-in">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {['sk-card-1', 'sk-card-2', 'sk-card-3', 'sk-card-4'].map((id) => (
          <div key={id} className="bg-card border border-border rounded-lg p-4 space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-lg p-4 space-y-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-48 w-full" />
        </div>
        <div className="bg-card border border-border rounded-lg p-4 space-y-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
      <div className="bg-card border border-border rounded-lg p-4 space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}

export function AnalyticsResultsSkeleton() {
  return (
    <div className="space-y-4 animate-fade-in">
      <div className="bg-card border border-border rounded-lg p-4 space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-32 w-full" />
      </div>
      <div className="bg-card border border-border rounded-lg p-4 space-y-2">
        <Skeleton className="h-4 w-32" />
        {['sk-row-1', 'sk-row-2', 'sk-row-3', 'sk-row-4', 'sk-row-5'].map((id) => (
          <Skeleton key={id} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}

export function SchemaTableSkeleton() {
  return (
    <div className="space-y-2 animate-fade-in">
      {['sk-tbl-1', 'sk-tbl-2', 'sk-tbl-3', 'sk-tbl-4'].map((id) => (
        <div
          key={id}
          className="bg-card border border-border rounded-lg p-3 flex items-center gap-3"
        >
          <Skeleton className="h-8 w-8 rounded-md" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}
