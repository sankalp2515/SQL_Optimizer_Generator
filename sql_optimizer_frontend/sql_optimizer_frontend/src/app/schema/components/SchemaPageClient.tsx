'use client';

import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Database, Upload, CheckCircle2, AlertCircle, RefreshCw, Plug } from 'lucide-react';
import type { SchemaMetadata, TableMetadata } from '@/lib/types';
import { validateSchema } from '@/lib/api';
import { retrySchemaLoad, setActiveSchema, useActiveSchema, type SchemaSource } from '@/lib/activeSchema';
import StatusBadge from '@/components/ui/StatusBadge';
import SchemaTableList from './SchemaTableList';
import SchemaTableDetail from './SchemaTableDetail';
import SchemaUploadPanel from './SchemaUploadPanel';
import SchemaConnectPanel from './SchemaConnectPanel';

export default function SchemaPageClient() {
  const { schema, source, isLoading, loadError } = useActiveSchema();
  const [selectedTable, setSelectedTable] = useState<TableMetadata | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [showConnect, setShowConnect] = useState(false);

  // Keep the selected table in sync with whichever schema is active.
  useEffect(() => {
    if (!schema) {
      setSelectedTable(null);
      return;
    }
    setSelectedTable((prev) => {
      const stillThere = prev && schema.tables.find((t) => t.name === prev.name);
      return stillThere ?? schema.tables[0] ?? null;
    });
  }, [schema]);

  useEffect(() => {
    if (loadError) toast.error('Could not load schema from backend — is the server running?');
  }, [loadError]);

  const handleValidate = async () => {
    if (!schema) return;
    setIsValidating(true);
    try {
      const updated = await validateSchema(schema.id);
      setActiveSchema(updated, source);
      toast.success('Schema validated — all tables and relationships verified');
    } catch {
      toast.error('Schema validation failed — check your connection and retry');
    } finally {
      setIsValidating(false);
    }
  };

  const applyNewSchema = (newSchema: SchemaMetadata, newSource: SchemaSource) => {
    setActiveSchema(newSchema, newSource);
    setSelectedTable(newSchema.tables[0] ?? null);
    setShowUpload(false);
    setShowConnect(false);
    toast.success(`Schema "${newSchema.name}" is now active — ${newSchema.tables.length} tables`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        <span className="w-5 h-5 border-2 border-muted-foreground/30 border-t-muted-foreground rounded-full animate-spin mr-3" />
        Loading schema…
      </div>
    );
  }

  if (!schema) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground space-y-3">
        <Database size={32} className="opacity-40" />
        <p className="text-sm">Failed to load schema — check backend is running on port 8005</p>
        <button onClick={retrySchemaLoad} className="text-xs text-primary underline">
          Retry
        </button>
      </div>
    );
  }

  const validationVariant = schema.validationStatus === 'valid' ? 'positive'
    : schema.validationStatus === 'invalid' ? 'danger'
    : 'warning';

  const validationLabel = schema.validationStatus === 'valid' ? 'Valid'
    : schema.validationStatus === 'invalid' ? 'Invalid'
    : 'Pending';

  const totalRows = schema.tables.reduce((acc, t) => acc + (t.rowCountEstimate ?? t.rowCount ?? 0), 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Database size={18} className="text-accent" />
            <h1 className="text-xl font-semibold text-foreground">Schema Manager</h1>
            <StatusBadge label={validationLabel} variant={validationVariant} dot />
          </div>
          <p className="text-sm text-muted-foreground">
            Define and validate schema metadata used by the optimizer and analytics engine.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleValidate}
            disabled={isValidating}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary border border-border transition-all duration-150 active:scale-95 disabled:opacity-50"
          >
            {isValidating ? <RefreshCw size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
            {isValidating ? 'Validating…' : 'Validate Schema'}
          </button>
          <button
            onClick={() => { setShowConnect((v) => !v); setShowUpload(false); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-cyan/10 text-cyan border border-cyan/20 hover:bg-cyan/20 transition-all duration-150 active:scale-95"
          >
            <Plug size={13} />
            Connect Database
          </button>
          <button
            onClick={() => { setShowUpload((v) => !v); setShowConnect(false); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:opacity-90 transition-all duration-150 active:scale-95"
          >
            <Upload size={13} />
            Upload Schema
          </button>
        </div>
      </div>

      {/* Schema meta bar */}
      <div className="flex flex-wrap items-center gap-4 p-3.5 bg-card border border-border rounded-lg text-xs">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Schema:</span>
          <span className="font-semibold font-mono text-foreground">{schema.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Dialect:</span>
          <StatusBadge label={schema.dialect} variant="primary" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Tables:</span>
          <span className="font-semibold font-tabular text-foreground">{schema.tables.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Total rows:</span>
          <span className="font-semibold font-tabular text-foreground">{totalRows.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-2 ml-auto text-2xs text-muted-foreground font-mono">
          ID: {schema.id}
        </div>
      </div>

      {/* Validation errors */}
      {schema.validationStatus === 'invalid' && schema.validationErrors && schema.validationErrors.length > 0 && (
        <div className="p-3.5 rounded-lg bg-danger/10 border border-danger/20 space-y-1.5">
          <div className="flex items-center gap-2">
            <AlertCircle size={14} className="text-danger" />
            <p className="text-xs font-semibold text-danger">Schema validation failed</p>
          </div>
          <ul className="list-disc list-inside space-y-0.5">
            {schema.validationErrors.map((e, i) => (
              <li key={`val-err-${i}`} className="text-2xs text-danger/80">{e}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Connect panel */}
      {showConnect && (
        <SchemaConnectPanel
          onImported={(s) => applyNewSchema(s, 'live')}
          onCancel={() => setShowConnect(false)}
        />
      )}

      {/* Upload panel */}
      {showUpload && (
        <SchemaUploadPanel
          onUploaded={(s) => applyNewSchema(s, 'uploaded')}
          onCancel={() => setShowUpload(false)}
        />
      )}

      {/* Main split layout */}
      {selectedTable && (
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] xl:grid-cols-[300px_1fr] 2xl:grid-cols-[320px_1fr] gap-4">
          <SchemaTableList
            tables={schema.tables}
            selectedTable={selectedTable}
            onSelect={setSelectedTable}
          />
          <SchemaTableDetail table={selectedTable} dialect={schema.dialect} />
        </div>
      )}
    </div>
  );
}
