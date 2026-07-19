'use client';

import React from 'react';
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from 'recharts';

interface ConfidenceRadialProps {
  score: number;
  size?: number;
}

function getScoreColor(score: number): string {
  if (score >= 85) return 'var(--positive)';
  if (score >= 65) return 'var(--warning)';
  return 'var(--danger)';
}

function getScoreLabel(score: number): string {
  if (score >= 90) return 'Very High';
  if (score >= 75) return 'High';
  if (score >= 60) return 'Moderate';
  if (score >= 40) return 'Low';
  return 'Very Low';
}

export default function ConfidenceRadial({ score, size = 120 }: ConfidenceRadialProps) {
  const color = getScoreColor(score);
  const data = [{ value: score, fill: color }];

  return (
    <div className="flex flex-col items-center gap-1" style={{ width: size, height: size + 32 }}>
      <div className="relative" style={{ width: size, height: size }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            innerRadius="70%"
            outerRadius="100%"
            data={data}
            startAngle={90}
            endAngle={-270}
            barSize={8}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
            <RadialBar
              background={{ fill: 'var(--secondary)' }}
              dataKey="value"
              angleAxisId={0}
              cornerRadius={4}
            />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-bold font-tabular leading-none"
            style={{ fontSize: size * 0.22, color }}
          >
            {score}%
          </span>
        </div>
      </div>
      <span className="text-xs font-medium" style={{ color }}>
        {getScoreLabel(score)}
      </span>
    </div>
  );
}
