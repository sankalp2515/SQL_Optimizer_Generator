import React from 'react';
import { ShieldCheck, ShieldAlert } from 'lucide-react';

interface SqlSafetyBadgeProps {
  safe: boolean;
  violations?: string[];
}

export default function SqlSafetyBadge({ safe, violations = [] }: SqlSafetyBadgeProps) {
  if (safe) {
    return (
      <span className="inline-flex items-center gap-1.5 text-2xs font-medium px-2 py-0.5 rounded-full bg-positive/10 text-positive border border-positive/20">
        <ShieldCheck size={11} />
        Read-only safe
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 text-2xs font-medium px-2 py-0.5 rounded-full bg-danger/10 text-danger border border-danger/20"
      title={`Unsafe operations: ${violations.join(', ')}`}
    >
      <ShieldAlert size={11} />
      Unsafe SQL detected
    </span>
  );
}
