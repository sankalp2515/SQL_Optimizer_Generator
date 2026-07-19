'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import type { ExecutionPlan } from '@/lib/types';

interface PlanCostChartProps {
  planBefore: ExecutionPlan;
  planAfter: ExecutionPlan;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; name: string }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2.5 shadow-xl text-xs">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={`tooltip-entry-${i}`} className="text-muted-foreground font-tabular">
          {p.name}:{' '}
          <span className="text-foreground font-semibold">
            {p.value.toLocaleString('en-US', { maximumFractionDigits: 1 })}
          </span>
        </p>
      ))}
    </div>
  );
}

export default function PlanCostChart({ planBefore, planAfter }: PlanCostChartProps) {
  const data = [
    {
      metric: 'Total Cost',
      Before: Math.round(planBefore.totalCost),
      After: Math.round(planAfter.totalCost),
    },
    {
      metric: 'Est. Rows',
      Before: planBefore.estimatedRows,
      After: planAfter.estimatedRows,
    },
    {
      metric: 'Exec Time (ms)',
      Before: Math.round(planBefore.executionTime ?? 0),
      After: Math.round(planAfter.executionTime ?? 0),
    },
  ];

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} barCategoryGap="30%" barGap={4}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis
          dataKey="metric"
          tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v: number) =>
            v >= 1000000
              ? `${(v / 1000000).toFixed(1)}M`
              : v >= 1000
                ? `${(v / 1000).toFixed(1)}K`
                : String(v)
          }
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'var(--secondary)' }} />
        <Bar dataKey="Before" name="Before" radius={[3, 3, 0, 0]}>
          {data.map((_, i) => (
            <Cell key={`cell-before-${i}`} fill="var(--muted-foreground)" opacity={0.5} />
          ))}
        </Bar>
        <Bar dataKey="After" name="After" radius={[3, 3, 0, 0]}>
          {data.map((_, i) => (
            <Cell key={`cell-after-${i}`} fill="var(--positive)" />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
