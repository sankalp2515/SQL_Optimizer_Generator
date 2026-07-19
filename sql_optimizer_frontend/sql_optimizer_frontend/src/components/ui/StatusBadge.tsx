import React from 'react';
import type { RiskLevel } from '@/lib/types';

interface StatusBadgeProps {
  label: string;
  variant: 'positive' | 'warning' | 'danger' | 'info' | 'muted' | 'primary' | 'cyan';
  size?: 'sm' | 'md';
  dot?: boolean;
}

const variantClasses: Record<StatusBadgeProps['variant'], string> = {
  positive: 'bg-positive/10 text-positive border-positive/20',
  warning: 'bg-warning/10 text-warning border-warning/20',
  danger: 'bg-danger/10 text-danger border-danger/20',
  info: 'bg-accent/10 text-cyan border-accent/20',
  muted: 'bg-secondary text-muted-foreground border-border',
  primary: 'bg-primary/10 text-primary border-primary/20',
  cyan: 'bg-cyan/10 text-cyan border-cyan/20',
};

const dotClasses: Record<StatusBadgeProps['variant'], string> = {
  positive: 'bg-positive',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-cyan',
  muted: 'bg-muted-foreground',
  primary: 'bg-primary',
  cyan: 'bg-cyan',
};

export function riskLevelToVariant(level: RiskLevel): StatusBadgeProps['variant'] {
  const map: Record<RiskLevel, StatusBadgeProps['variant']> = {
    critical: 'danger',
    high: 'danger',
    medium: 'warning',
    low: 'info',
    info: 'muted',
  };
  return map[level];
}

export default function StatusBadge({
  label,
  variant,
  size = 'sm',
  dot = false,
}: StatusBadgeProps) {
  const sizeClass = size === 'sm' ? 'text-2xs px-2 py-0.5' : 'text-xs px-2.5 py-1';

  return (
    <span
      className={`
        inline-flex items-center gap-1.5 rounded-full border font-medium
        ${sizeClass} ${variantClasses[variant]}
      `}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dotClasses[variant]}`} />}
      {label}
    </span>
  );
}
