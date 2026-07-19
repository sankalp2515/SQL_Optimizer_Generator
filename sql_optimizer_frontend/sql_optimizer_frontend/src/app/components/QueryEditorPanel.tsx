'use client';

import React, { useRef } from 'react';
import dynamic from 'next/dynamic';
import { Database, Code2 } from 'lucide-react';
import type { SchemaMetadata, SqlDialect } from '@/lib/types';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

interface QueryEditorPanelProps {
  value: string;
  onChange: (value: string) => void;
  dialect: SqlDialect;
  schema: SchemaMetadata | null;
  readOnly?: boolean;
  height?: number;
  label?: string;

}
export default function QueryEditorPanel({
  value,
  onChange,
  dialect,
  schema,
  readOnly = false,
  height = 320,
  label,
}: QueryEditorPanelProps) {
  const editorRef = useRef<unknown>(null);

  const handleEditorMount = (editor: unknown) => {
    editorRef.current = editor;
  };

  const lineCount = value.split('\n').length;

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      {/* Editor header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-muted/50">
        <div className="flex items-center gap-2">
          <Code2 size={14} className="text-muted-foreground" />
          <span className="text-xs font-medium text-foreground">
            {label || (readOnly ? 'Optimized SQL' : 'Query Input')}
          </span>
          <span className="text-2xs text-muted-foreground font-mono">
            {dialect}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {schema && (
            <div className="flex items-center gap-1 text-2xs text-muted-foreground">
              <Database size={10} />
              <span className="font-mono">{schema.name}</span>
            </div>
          )}
          <span className="text-2xs font-mono text-muted-foreground">
            {lineCount}L
          </span>
          {readOnly && (
            <span className="text-2xs px-1.5 py-0.5 rounded bg-secondary text-muted-foreground border border-border">
              read-only
            </span>
          )}
        </div>
      </div>

      {/* Monaco Editor */}
      <div className="monaco-container">
        <MonacoEditor
          height={height}
          language="sql"
          theme="vs-dark"
          value={value}
          onChange={(v) => !readOnly && onChange(v || '')}
          onMount={handleEditorMount}
          options={{
            readOnly,
            minimap: { enabled: false },
            fontSize: 13,
            lineHeight: 20,
            fontFamily: 'var(--font-mono), "JetBrains Mono", monospace',
            fontLigatures: true,
            wordWrap: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            padding: { top: 12, bottom: 12 },
            lineNumbers: 'on',
            glyphMargin: false,
            folding: true,
            renderLineHighlight: readOnly ? 'none' : 'line',
            cursorBlinking: 'smooth',
            smoothScrolling: true,
            contextmenu: !readOnly,
            scrollbar: {
              verticalScrollbarSize: 4,
              horizontalScrollbarSize: 4,
            },
            overviewRulerBorder: false,
            hideCursorInOverviewRuler: true,
          }}
        />
      </div>
    </div>
  );
}

