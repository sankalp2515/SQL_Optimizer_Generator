'use client';

import React, { useState } from 'react';
import AppLayout from '@/components/AppLayout';
import type { AppSettings, SqlDialect } from '@/lib/types';
import { Settings, Database, Shield, Globe, Moon, Sun, Monitor, Save, RotateCcw, CheckCircle2,  } from 'lucide-react';
import Icon from '@/components/ui/AppIcon';


const DEFAULT_SETTINGS: AppSettings = {
  defaultDialect: 'postgresql',
  theme: 'dark',
  maxRowsPerQuery: 25,
  maxRowsAnalytics: 500,
  enableQueryHistory: true,
  autoValidateSchema: true,
  privacyMode: true,
  apiEndpoint: 'http://localhost:8005/api/v1',
  requestTimeoutMs: 60000,
  enableExecutionPlans: true,
  enableIndexSuggestions: true,
  enableCostEstimation: true,
  autoFormatSql: false,
  showRiskFlags: true,
  llmModel: 'llama-3.3-70b-versatile',
};

const DIALECTS: { value: SqlDialect; label: string }[] = [
  { value: 'postgresql', label: 'PostgreSQL' },
  { value: 'mysql', label: 'MySQL' },
  { value: 'sqlite', label: 'SQLite' },
  { value: 'bigquery', label: 'BigQuery' },
  { value: 'snowflake', label: 'Snowflake' },
];

const THEMES = [
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'system', label: 'System', icon: Monitor },
] as const;

interface ToggleProps {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}

function Toggle({ checked, onChange, disabled }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 flex-shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50 ${
        checked ? 'bg-primary' : 'bg-secondary'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform duration-200 ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

interface SectionProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}

function Section({ title, description, icon, children }: SectionProps) {
  return (
    <div className="rounded-xl bg-card border border-border overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-secondary/30">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 text-primary">
          {icon}
        </div>
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          <p className="text-2xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="px-5 py-4 space-y-4">{children}</div>
    </div>
  );
}

interface FieldRowProps {
  label: string;
  description?: string;
  children: React.ReactNode;
}

function FieldRow({ label, description, children }: FieldRowProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && <p className="text-2xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    setSaved(false);
  };

  return (
    <AppLayout>
      <div className="flex flex-col h-full overflow-y-auto">
        {/* Header */}
        <div className="flex-shrink-0 px-6 py-5 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10 border border-primary/20">
                <Settings size={18} className="text-primary" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-foreground">Settings</h1>
                <p className="text-xs text-muted-foreground mt-0.5">Configure platform behavior and preferences</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleReset}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary border border-border transition-all"
              >
                <RotateCcw size={13} />
                Reset
              </button>
              <button
                onClick={handleSave}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-all"
              >
                {saved ? <CheckCircle2 size={13} /> : <Save size={13} />}
                {saved ? 'Saved!' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 px-6 py-5 space-y-4 max-w-3xl">
          {/* SQL & Query */}
          <Section
            title="SQL & Query"
            description="Default dialect and query execution settings"
            icon={<Database size={15} />}
          >
            <FieldRow label="Default SQL Dialect" description="Used when no dialect is specified">
              <select
                value={settings.defaultDialect}
                onChange={(e) => update('defaultDialect', e.target.value as SqlDialect)}
                className="px-3 py-1.5 text-sm bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50"
              >
                {DIALECTS.map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </FieldRow>

            <div className="h-px bg-border" />

            <FieldRow label="Max Analytics Rows" description="Maximum rows returned in analytics queries">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={10}
                  max={5000}
                  step={50}
                  value={settings.maxRowsAnalytics}
                  onChange={(e) => update('maxRowsAnalytics', Number(e.target.value))}
                  className="w-24 px-3 py-1.5 text-sm bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50"
                />
                <span className="text-xs text-muted-foreground">rows</span>
              </div>
            </FieldRow>

            <div className="h-px bg-border" />

            <FieldRow label="Auto-Validate Schema" description="Automatically validate schema on upload">
              <Toggle
                checked={settings.autoValidateSchema}
                onChange={(v) => update('autoValidateSchema', v)}
              />
            </FieldRow>

            <div className="h-px bg-border" />

            <FieldRow label="Enable Query History" description="Store past optimization and analytics sessions">
              <Toggle
                checked={settings.enableQueryHistory}
                onChange={(v) => update('enableQueryHistory', v)}
              />
            </FieldRow>
          </Section>

          {/* Privacy */}
          <Section
            title="Privacy"
            description="Data handling and schema redaction settings"
            icon={<Shield size={15} />}
          >
            <FieldRow
              label="Privacy-First Mode"
              description="Never send raw data to LLM — schema metadata only"
            >
              <Toggle
                checked={settings.privacyMode}
                onChange={(v) => update('privacyMode', v)}
              />
            </FieldRow>

            {settings.privacyMode && (
              <div className="flex items-start gap-2.5 px-3 py-2.5 rounded-lg bg-positive/5 border border-positive/20">
                <Shield size={13} className="text-positive mt-0.5 flex-shrink-0" />
                <p className="text-2xs text-positive leading-relaxed">
                  Privacy-first mode is active. Only table names, column names, types, PK/FK flags, indexes, and approximate row counts are sent to the LLM. Raw data values are never transmitted.
                </p>
              </div>
            )}
          </Section>

          {/* API Connection */}
          <Section
            title="API Connection"
            description="Backend endpoint and request configuration"
            icon={<Globe size={15} />}
          >
            <FieldRow label="API Endpoint" description="FastAPI backend base URL">
              <input
                type="text"
                value={settings.apiEndpoint}
                onChange={(e) => update('apiEndpoint', e.target.value)}
                className="w-72 px-3 py-1.5 text-sm bg-input border border-border rounded-lg text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50"
              />
            </FieldRow>

            <div className="h-px bg-border" />

            <FieldRow label="Request Timeout" description="Maximum time to wait for API responses">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={5000}
                  max={300000}
                  step={5000}
                  value={settings.requestTimeoutMs}
                  onChange={(e) => update('requestTimeoutMs', Number(e.target.value))}
                  className="w-28 px-3 py-1.5 text-sm bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50"
                />
                <span className="text-xs text-muted-foreground">ms</span>
              </div>
            </FieldRow>
          </Section>

          {/* Appearance */}
          <Section
            title="Appearance"
            description="Theme and display preferences"
            icon={<Monitor size={15} />}
          >
            <FieldRow label="Theme" description="Color scheme for the interface">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-secondary border border-border">
                {THEMES.map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    onClick={() => update('theme', value)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                      settings.theme === value
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Icon size={12} />
                    {label}
                  </button>
                ))}
              </div>
            </FieldRow>
          </Section>
        </div>
      </div>
    </AppLayout>
  );
}
