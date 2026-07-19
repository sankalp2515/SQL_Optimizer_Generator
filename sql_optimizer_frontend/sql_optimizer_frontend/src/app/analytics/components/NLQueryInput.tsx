'use client';

import React, { useRef } from 'react';
import { Send, Loader2 } from 'lucide-react';

interface NLQueryInputProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
  suggestions: string[];
  onSuggestion: (s: string) => void;
}

export default function NLQueryInput({
  value,
  onChange,
  onSubmit,
  isLoading,
  suggestions,
  onSuggestion,
}: NLQueryInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="p-4 pb-0">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="e.g. Which product categories generated the highest revenue last month?"
          rows={3}
          className="
            w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground
            resize-none focus:outline-none leading-relaxed
          "
          disabled={isLoading}
          aria-label="Natural language business question"
        />
      </div>

      {/* Suggestions */}
      <div className="px-4 py-2 flex flex-wrap gap-1.5 border-t border-border/50">
        {suggestions.slice(0, 4).map((s) => (
          <button
            key={`suggestion-${s.slice(0, 20)}`}
            onClick={() => onSuggestion(s)}
            disabled={isLoading}
            className="
              text-2xs px-2.5 py-1 rounded-full bg-secondary border border-border
              text-muted-foreground hover:text-foreground hover:border-primary/40
              transition-all duration-150 disabled:opacity-50
              whitespace-nowrap max-w-[200px] truncate
            "
            title={s}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Submit bar */}
      <div className="px-4 py-3 bg-muted/30 border-t border-border flex items-center justify-between">
        <p className="text-2xs text-muted-foreground">
          <kbd className="px-1.5 py-0.5 rounded border border-border bg-secondary font-mono text-2xs">⌘</kbd>
          {' '}+{' '}
          <kbd className="px-1.5 py-0.5 rounded border border-border bg-secondary font-mono text-2xs">↵</kbd>
          {' '}to submit
        </p>
        <button
          onClick={onSubmit}
          disabled={isLoading || !value.trim()}
          className="
            flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan text-background
            font-semibold text-xs hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed
            transition-all duration-150 active:scale-95
          "
        >
          {isLoading ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <Send size={13} />
          )}
          {isLoading ? 'Generating…' : 'Ask Question'}
        </button>
      </div>
    </div>
  );
}