import React from 'react';
import { cn } from '@/lib/cn';

const SIZES = { xs: 'w-3 h-3', sm: 'w-4 h-4', md: 'w-5 h-5', lg: 'w-8 h-8' } as const;

export interface SpinnerProps {
  size?: keyof typeof SIZES;
  /** Announced to screen readers. Pass '' only when a parent already announces loading. */
  label?: string;
  className?: string;
}

export function Spinner({ size = 'sm', label = 'Loading', className }: SpinnerProps) {
  return (
    <span role="status" className={cn('inline-flex items-center', className)}>
      <span
        aria-hidden="true"
        className={cn(
          'animate-spin rounded-full border-2 border-current border-t-transparent',
          SIZES[size]
        )}
      />
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}
