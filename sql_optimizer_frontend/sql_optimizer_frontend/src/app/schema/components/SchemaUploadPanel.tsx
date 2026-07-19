'use client';

import React, { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { Upload, X, FileJson, AlertCircle, ChevronDown } from 'lucide-react';
import type { SchemaMetadata, SqlDialect } from '@/lib/types';
import { uploadSchema } from '@/lib/api';

interface SchemaUploadPanelProps {
  onUploaded: (schema: SchemaMetadata) => void;
  onCancel: () => void;
}

interface UploadFormValues {
  schemaName: string;
  dialect: SqlDialect;
  schemaJson: string;
}

const DIALECTS: { value: SqlDialect; label: string }[] = [
  { value: 'postgresql', label: 'PostgreSQL' },
  { value: 'mysql', label: 'MySQL' },
  { value: 'bigquery', label: 'BigQuery' },
  { value: 'snowflake', label: 'Snowflake' },
  { value: 'sqlite', label: 'SQLite' },
];

const SAMPLE_TABLES = [
  { name: 'orders', schema_name: 'public', row_count_estimate: 500000, columns: [
    { name: 'id', data_type: 'bigint', is_primary_key: true, is_nullable: false },
    { name: 'user_id', data_type: 'bigint', is_foreign_key: true, references: 'users.id', is_nullable: false },
    { name: 'status', data_type: 'varchar(20)', is_nullable: false },
    { name: 'total_amount', data_type: 'numeric(12,2)', is_nullable: false },
    { name: 'created_at', data_type: 'timestamptz', is_nullable: false },
  ], indexes: [
    { name: 'orders_pkey', columns: ['id'], is_unique: true },
    { name: 'orders_user_id_idx', columns: ['user_id'], is_unique: false },
  ]},
  { name: 'users', schema_name: 'public', row_count_estimate: 50000, columns: [
    { name: 'id', data_type: 'bigint', is_primary_key: true, is_nullable: false },
    { name: 'email', data_type: 'varchar(255)', is_nullable: false },
    { name: 'tier', data_type: 'varchar(16)', is_nullable: false },
  ], indexes: [
    { name: 'users_pkey', columns: ['id'], is_unique: true },
    { name: 'users_email_idx', columns: ['email'], is_unique: true },
  ]},
];

export default function SchemaUploadPanel({ onUploaded, onCancel }: SchemaUploadPanelProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<UploadFormValues>({
    defaultValues: { schemaName: '', dialect: 'postgresql', schemaJson: '' },
  });

  const jsonValue = watch('schemaJson');

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setValue('schemaJson', ev.target?.result as string);
      setParseError(null);
    };
    reader.readAsText(file);
  };

  const handleLoadSample = () => {
    setValue('schemaJson', JSON.stringify(SAMPLE_TABLES, null, 2));
    setValue('schemaName', 'ecommerce_prod');
    setValue('dialect', 'postgresql');
    setParseError(null);
  };

  const onSubmit = async (data: UploadFormValues) => {
    setParseError(null);
    try {
      JSON.parse(data.schemaJson);
    } catch {
      setParseError('Invalid JSON — ensure your schema file is valid JSON before uploading');
      return;
    }
    setIsUploading(true);
    try {
      const result = await uploadSchema({
        schemaJson: data.schemaJson,
        dialect: data.dialect,
        name: data.schemaName || 'uploaded_schema',
      });
      onUploaded(result);
    } catch (err: unknown) {
      setParseError((err as { message?: string })?.message || 'Upload failed — check your connection and retry');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden animate-slide-up">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-muted/50">
        <div className="flex items-center gap-2">
          <Upload size={14} className="text-muted-foreground" />
          <span className="text-xs font-semibold text-foreground">Upload Schema Metadata</span>
        </div>
        <button
          onClick={onCancel}
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5" htmlFor="schemaName">
              Schema Name
            </label>
            <p className="text-2xs text-muted-foreground mb-2">A descriptive identifier for this schema context</p>
            <input
              id="schemaName"
              type="text"
              placeholder="e.g. ecommerce_prod"
              {...register('schemaName', { required: 'Schema name is required' })}
              className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring font-mono"
            />
            {errors.schemaName && (
              <p className="mt-1 text-2xs text-danger">{errors.schemaName.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5" htmlFor="dialect">
              SQL Dialect
            </label>
            <p className="text-2xs text-muted-foreground mb-2">Target database engine for type-specific validation</p>
            <div className="relative">
              <select
                id="dialect"
                {...register('dialect')}
                className="w-full appearance-none bg-secondary border border-border rounded-lg pl-3 pr-8 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer"
              >
                {DIALECTS.map((d) => (
                  <option key={`upload-dialect-${d.value}`} value={d.value}>{d.label}</option>
                ))}
              </select>
              <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-foreground" htmlFor="schemaJson">
              Schema JSON
            </label>
            <div className="flex items-center gap-2">
              <button type="button" onClick={handleLoadSample} className="text-2xs text-primary hover:text-primary/80 transition-colors">
                Load sample
              </button>
              <span className="text-border text-2xs">·</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1 text-2xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <FileJson size={11} />
                Browse file
              </button>
              <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleFileSelect} />
            </div>
          </div>
          <p className="text-2xs text-muted-foreground mb-2">
            Paste your schema JSON or upload a .json file. Must include table names, column types, and relationships.
          </p>
          <textarea
            id="schemaJson"
            rows={10}
            placeholder={'[\n  {\n    "name": "orders",\n    "columns": [...]\n  }\n]'}
            {...register('schemaJson', { required: 'Schema JSON is required' })}
            className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-xs text-foreground font-mono placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-ring resize-none scrollbar-thin leading-relaxed"
          />
          <div className="flex items-center justify-between mt-1">
            {errors.schemaJson ? (
              <p className="text-2xs text-danger">{errors.schemaJson.message}</p>
            ) : (
              <p className="text-2xs text-muted-foreground font-tabular">
                {jsonValue ? `${jsonValue.length.toLocaleString()} characters` : 'No content'}
              </p>
            )}
          </div>
        </div>

        {parseError && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-danger/10 border border-danger/20">
            <AlertCircle size={13} className="text-danger flex-shrink-0 mt-0.5" />
            <p className="text-xs text-danger">{parseError}</p>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1 border-t border-border">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary border border-border transition-all duration-150 active:scale-95"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isUploading}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 active:scale-95 min-w-[120px] justify-center"
          >
            {isUploading ? (
              <>
                <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Uploading…
              </>
            ) : (
              <>
                <Upload size={13} />
                Upload Schema
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
