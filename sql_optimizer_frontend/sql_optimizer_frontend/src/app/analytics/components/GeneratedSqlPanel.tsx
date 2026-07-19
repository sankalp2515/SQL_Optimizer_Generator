'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { Copy, Check, Code2, ShieldCheck } from 'lucide-react';
import type { SqlDialect } from '@/lib/types';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

interface GeneratedSqlPanelProps {
  sql: string;
  dialect: SqlDialect;
}

export default function GeneratedSqlPanel({ sql, dialect }: GeneratedSqlPanelProps) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const lineCount = sql.split('\n').length;

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-muted/50">
        <div className="flex items-center gap-2">
          <Code2 size={14} className="text-muted-foreground" />
          <span className="text-xs font-medium text-foreground">Generated SQL</span>
          <span className="text-2xs text-muted-foreground font-mono">{dialect}</span>
          <span className="text-2xs text-muted-foreground font-mono">{lineCount}L</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 text-2xs text-positive font-medium">
            <ShieldCheck size={11} />
            Read-only verified
          </span>
          <button
            onClick={handleCopy}
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            aria-label="Copy generated SQL"
          >
            {copied ? <Check size={13} className="text-positive" /> : <Copy size={13} />}
          </button>
          <button
            onClick={() => setExpanded((v) => !v)}
            className="text-2xs text-muted-foreground hover:text-foreground transition-colors px-1.5"
          >
            {expanded ? 'Collapse' : 'Expand'}
          </button>
        </div>
      </div>
      {expanded && (
        <MonacoEditor
          height={Math.min(lineCount * 20 + 24, 280)}
          language="sql"
          theme="vs-dark"
          value={sql}
          options={{
            readOnly: true,
            minimap: { enabled: false },
            fontSize: 12,
            lineHeight: 20,
            fontFamily: 'var(--font-mono), monospace',
            wordWrap: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            padding: { top: 10, bottom: 10 },
            lineNumbers: 'on',
            glyphMargin: false,
            folding: false,
            renderLineHighlight: 'none',
            contextmenu: false,
            scrollbar: { verticalScrollbarSize: 4, horizontalScrollbarSize: 4 },
            overviewRulerBorder: false,
          }}
        />
      )}
    </div>
  );
}