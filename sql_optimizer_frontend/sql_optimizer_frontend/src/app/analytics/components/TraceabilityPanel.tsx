'use client';

import React, { useState } from 'react';
import { CheckCircle2, XCircle, MinusCircle, ChevronDown, ChevronUp, GitBranch } from 'lucide-react';
import type { TraceabilityStep } from '@/lib/types';

interface TraceabilityPanelProps {
  steps: TraceabilityStep[];
}

function StepIcon({ status }: { status: TraceabilityStep['status'] }) {
  if (status === 'completed') return <CheckCircle2 size={14} className="text-positive flex-shrink-0" />;
  if (status === 'failed') return <XCircle size={14} className="text-danger flex-shrink-0" />;
  return <MinusCircle size={14} className="text-muted-foreground flex-shrink-0" />;
}

export default function TraceabilityPanel({ steps }: TraceabilityPanelProps) {
  const [expanded, setExpanded] = useState(false);

  const completedCount = steps.filter((s) => s.status === 'completed').length;
  const failedCount = steps.filter((s) => s.status === 'failed').length;

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-secondary/30 transition-colors"
      >
        <div className="flex items-center gap-2">
          <GitBranch size={14} className="text-muted-foreground" />
          <span className="text-xs font-medium text-foreground">Query Traceability</span>
          <span className="text-2xs text-positive font-tabular">{completedCount}/{steps.length} steps</span>
          {failedCount > 0 && (
            <span className="text-2xs text-danger font-tabular">{failedCount} failed</span>
          )}
        </div>
        {expanded ? (
          <ChevronUp size={14} className="text-muted-foreground" />
        ) : (
          <ChevronDown size={14} className="text-muted-foreground" />
        )}
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-0 border-t border-border">
          {steps.map((step, i) => (
            <div key={step.stepId} className="flex gap-3 pt-3">
              {/* Connector line */}
              <div className="flex flex-col items-center">
                <StepIcon status={step.status} />
                {i < steps.length - 1 && (
                  <div className="w-px flex-1 bg-border mt-1.5" style={{ minHeight: 16 }} />
                )}
              </div>
              <div className="flex-1 min-w-0 pb-1">
                <p className="text-xs font-medium text-foreground">{step.label}</p>
                <p className="text-2xs text-muted-foreground leading-relaxed mt-0.5">{step.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}