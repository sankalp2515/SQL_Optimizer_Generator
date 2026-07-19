'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Database,
  Plug,
  FileJson,
  FlaskConical,
  Zap,
  MessageSquare,
  History,
  Settings,
  BookOpen,
} from 'lucide-react';
import { useActiveSchema, type SchemaSource } from '@/lib/activeSchema';

const MOBILE_NAV = [
  { href: '/', label: 'Optimize', icon: Zap },
  { href: '/analytics', label: 'Analytics', icon: MessageSquare },
  { href: '/schema', label: 'Schema', icon: Database },
  { href: '/history', label: 'History', icon: History },
  { href: '/docs', label: 'Docs', icon: BookOpen },
  { href: '/settings', label: 'Settings', icon: Settings },
];

/** Horizontal nav shown only below lg, where the sidebar is hidden. */
function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="lg:hidden flex items-center gap-1 px-3 h-11 border-b border-border bg-muted overflow-x-auto scrollbar-thin flex-shrink-0"
    >
      {MOBILE_NAV.map(({ href, label, icon: Icon }) => {
        const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              active
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
            }`}
          >
            <Icon size={13} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

const SOURCE_CONFIG: Record<
  SchemaSource,
  { label: string; icon: React.ComponentType<{ size?: number; className?: string }>; className: string }
> = {
  sample: { label: 'Sample data', icon: FlaskConical, className: 'bg-warning/10 text-warning border-warning/20' },
  uploaded: { label: 'Uploaded schema', icon: FileJson, className: 'bg-primary/10 text-primary border-primary/20' },
  live: { label: 'Live import', icon: Plug, className: 'bg-positive/10 text-positive border-positive/20' },
};

/**
 * Slim header shown on every page: which schema is active, where it came
 * from, and a link to change it. The single answer to "what database am
 * I working against right now?"
 */
export default function ActiveSchemaBar() {
  const { schema, source, isLoading } = useActiveSchema();
  const cfg = SOURCE_CONFIG[source];
  const SourceIcon = cfg.icon;

  return (
    <>
      <MobileNav />
      <div className="flex items-center gap-3 h-11 px-4 lg:px-8 xl:px-10 border-b border-border bg-muted/40 flex-shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <Database size={13} className="text-muted-foreground flex-shrink-0" aria-hidden="true" />
        <span className="text-2xs text-muted-foreground uppercase tracking-wider font-semibold flex-shrink-0">
          Active schema
        </span>
        {isLoading ? (
          <span className="text-xs text-muted-foreground animate-pulse">Loading…</span>
        ) : schema ? (
          <>
            <span className="text-xs font-mono font-semibold text-foreground truncate">{schema.name}</span>
            <span className="text-2xs text-muted-foreground flex-shrink-0">
              {schema.tables.length} tables · {schema.dialect}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-2xs font-medium flex-shrink-0 ${cfg.className}`}
            >
              <SourceIcon size={10} aria-hidden="true" />
              {cfg.label}
            </span>
          </>
        ) : (
          <span className="text-xs text-danger">No schema — backend unreachable</span>
        )}
      </div>
      <Link
        href="/schema"
        className="ml-auto text-2xs font-medium text-primary hover:text-primary/80 transition-colors flex-shrink-0"
      >
        Change schema →
      </Link>
      </div>
    </>
  );
}
