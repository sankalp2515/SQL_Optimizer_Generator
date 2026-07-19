'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import AppLogo from '@/components/ui/AppLogo';
import {
  Zap,
  Database,
  MessageSquare,
  History,
  Settings,
  ChevronLeft,
  ChevronRight,
  Shield,
  Activity,
  BookOpen,
} from 'lucide-react';

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: number;
  group: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'nav-optimize', label: 'Optimize', href: '/', icon: <Zap size={18} />, group: 'core' },
  { id: 'nav-analytics', label: 'Analytics', href: '/analytics', icon: <MessageSquare size={18} />, group: 'core' },
  { id: 'nav-schema', label: 'Schema', href: '/schema', icon: <Database size={18} />, group: 'core' },
  { id: 'nav-history', label: 'History', href: '/history', icon: <History size={18} />, badge: 5, group: 'tools' },
  { id: 'nav-docs', label: 'API Docs', href: '/docs', icon: <BookOpen size={18} />, group: 'tools' },
  { id: 'nav-settings', label: 'Settings', href: '/settings', icon: <Settings size={18} />, group: 'system' },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export default function Sidebar({ collapsed, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const groups = {
    core: NAV_ITEMS.filter((n) => n.group === 'core'),
    tools: NAV_ITEMS.filter((n) => n.group === 'tools'),
    system: NAV_ITEMS.filter((n) => n.group === 'system'),
  };

  const renderNavItem = (item: NavItem) => {
    const active = isActive(item.href);
    return (
      <Link
        key={item.id}
        href={item.href}
        className={`
          relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
          transition-all duration-150 group
          ${active
            ? 'bg-primary/10 text-primary border border-primary/20' :'text-muted-foreground hover:text-foreground hover:bg-secondary border border-transparent'
          }
          ${collapsed ? 'justify-center' : ''}
        `}
        title={collapsed ? item.label : undefined}
      >
        <span className={`flex-shrink-0 ${active ? 'text-primary' : ''}`}>
          {item.icon}
        </span>
        {!collapsed && (
          <span className="flex-1 truncate">{item.label}</span>
        )}
        {!collapsed && item.badge != null && (
          <span className="flex items-center justify-center w-5 h-5 text-2xs font-semibold rounded-full bg-primary/20 text-primary">
            {item.badge}
          </span>
        )}
        {collapsed && item.badge != null && (
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-primary" />
        )}
        {collapsed && (
          <div
            className="
              absolute left-full ml-3 px-2.5 py-1.5 rounded-md text-xs font-medium
              bg-card border border-border text-foreground
              opacity-0 group-hover:opacity-100 pointer-events-none
              transition-opacity duration-150 whitespace-nowrap z-50
              shadow-lg
            "
          >
            {item.label}
          </div>
        )}
      </Link>
    );
  };

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`
          relative flex flex-col bg-muted border-r border-border z-30
          transition-all duration-300 ease-in-out flex-shrink-0
          ${collapsed ? 'w-16' : 'w-60'}
          hidden lg:flex
        `}
      >
        {/* Logo */}
        <div className={`flex items-center h-14 px-3 border-b border-border ${collapsed ? 'justify-center' : 'gap-2.5'}`}>
          <div className="flex items-center gap-2.5">
            <AppLogo size={28} />
            {!collapsed && (
              <span className="font-semibold text-sm tracking-tight text-foreground">
                SQLens
              </span>
            )}
          </div>
        </div>

        {/* Privacy badge */}
        {!collapsed && (
          <div className="mx-3 mt-3 px-2.5 py-1.5 rounded-md bg-positive/10 border border-positive/20 flex items-center gap-1.5">
            <Shield size={11} className="text-positive flex-shrink-0" />
            <span className="text-2xs font-medium text-positive">Privacy-first mode active</span>
          </div>
        )}
        {collapsed && (
          <div className="mx-auto mt-3">
            <Shield size={14} className="text-positive" aria-label="Privacy-first mode" />
          </div>
        )}

        {/* Nav groups */}
        <nav className="flex-1 overflow-y-auto scrollbar-thin px-2 py-3 space-y-4">
          <div className="space-y-0.5">
            {!collapsed && (
              <p className="px-3 mb-1.5 text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
                Workflows
              </p>
            )}
            {groups.core.map(renderNavItem)}
          </div>

          <div className="space-y-0.5">
            {!collapsed && (
              <p className="px-3 mb-1.5 text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
                Tools
              </p>
            )}
            {groups.tools.map(renderNavItem)}
          </div>
        </nav>

        {/* System + collapse */}
        <div className="px-2 pb-3 space-y-0.5 border-t border-border pt-3">
          {groups.system.map(renderNavItem)}

          <button
            onClick={onToggleCollapse}
            className={`
              w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
              text-muted-foreground hover:text-foreground hover:bg-secondary
              transition-all duration-150
              ${collapsed ? 'justify-center' : ''}
            `}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={16} /> : (
              <>
                <ChevronLeft size={16} />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>

        {/* Status indicator */}
        {!collapsed && (
          <div className="px-3 pb-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-secondary border border-border">
              <Activity size={11} className="text-positive" />
              <span className="text-2xs text-muted-foreground font-mono">API healthy</span>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}