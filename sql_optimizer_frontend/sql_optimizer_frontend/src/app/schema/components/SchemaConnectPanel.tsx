'use client';

import React, { useState } from 'react';
import { Plug, X, ShieldCheck, TerminalSquare } from 'lucide-react';
import type { SchemaMetadata } from '@/lib/types';
import { introspectSchema } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';

interface SchemaConnectPanelProps {
  onImported: (schema: SchemaMetadata) => void;
  onCancel: () => void;
}

const STEPS = [
  {
    title: 'Create a read-only user (recommended)',
    detail: 'In your database, run: CREATE USER sqlens_ro WITH PASSWORD \'…\'; GRANT SELECT ON ALL TABLES IN SCHEMA public TO sqlens_ro;',
  },
  {
    title: 'Paste your connection string below',
    detail: 'Format: postgresql://user:password@host:5432/database — it is used once to read table structure, then discarded. Never stored, never logged.',
  },
  {
    title: 'Click Import — done',
    detail: 'Only structure is read (tables, columns, keys, indexes, row estimates). Your data is never selected or transmitted.',
  },
];

export default function SchemaConnectPanel({ onImported, onCancel }: SchemaConnectPanelProps) {
  const [connectionString, setConnectionString] = useState('');
  const [name, setName] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImport = async () => {
    if (!connectionString.trim()) {
      setError('Paste a connection string first.');
      return;
    }
    setError(null);
    setIsImporting(true);
    try {
      const schema = await introspectSchema({
        connectionString: connectionString.trim(),
        name: name.trim() || undefined,
      });
      setConnectionString(''); // clear credentials from the form immediately
      onImported(schema);
    } catch (err: unknown) {
      setError((err as { message?: string })?.message || 'Import failed — check the connection string.');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden animate-slide-up">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-muted/50">
        <div className="flex items-center gap-2">
          <Plug size={14} className="text-muted-foreground" aria-hidden="true" />
          <span className="text-xs font-semibold text-foreground">Connect a Live Database</span>
        </div>
        <button
          onClick={onCancel}
          aria-label="Close connect panel"
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      <div className="p-5 space-y-5">
        {/* Guided steps */}
        <ol className="space-y-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 border border-primary/20 text-primary text-2xs font-bold">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">{step.title}</p>
                <p className="text-2xs text-muted-foreground leading-relaxed break-words">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_220px] gap-4">
          <Field
            label="Connection string"
            hint="Supported: postgresql:// and sqlite:// — used once, then discarded"
            error={error}
            required
          >
            <Input
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder="postgresql://sqlens_ro:password@host:5432/mydb"
              value={connectionString}
              onChange={(e) => setConnectionString(e.target.value)}
              className="font-mono"
            />
          </Field>
          <Field label="Schema name" hint="Optional display name">
            <Input
              placeholder="e.g. production"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
        </div>

        {/* Privacy + offline alternative */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex items-start gap-2 p-3 rounded-lg bg-positive/10 border border-positive/20">
            <ShieldCheck size={13} className="text-positive flex-shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-2xs text-positive leading-relaxed">
              Structure only, ever. The connection is closed and forgotten as soon as the
              table list is read. Prefer not to share credentials at all? Use the offline script →
            </p>
          </div>
          <div className="flex-1 flex items-start gap-2 p-3 rounded-lg bg-secondary border border-border">
            <TerminalSquare size={13} className="text-muted-foreground flex-shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-2xs text-muted-foreground leading-relaxed">
              <span className="font-semibold text-foreground">Offline option:</span> run{' '}
              <code className="font-mono text-foreground">python tools/introspect.py &quot;&lt;your-db-url&gt;&quot;</code>{' '}
              on your machine, then use Upload Schema with the generated schema.json. Credentials never leave your computer.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1 border-t border-border">
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            size="sm"
            leftIcon={Plug}
            isLoading={isImporting}
            loadingLabel="Importing database structure"
            onClick={handleImport}
          >
            {isImporting ? 'Importing…' : 'Import Structure'}
          </Button>
        </div>
      </div>
    </div>
  );
}
