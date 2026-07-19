'use client';

import React, { forwardRef } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Spinner } from '@/components/ui/Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-foreground hover:opacity-90 border border-transparent',
  secondary: 'bg-secondary text-foreground hover:bg-secondary/80 border border-border',
  outline: 'bg-transparent text-foreground hover:bg-secondary border border-border',
  ghost:
    'bg-transparent text-muted-foreground hover:text-foreground hover:bg-secondary border border-transparent',
  danger: 'bg-danger/10 text-danger hover:bg-danger/20 border border-danger/20',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-md',
  md: 'h-9 px-4 text-sm gap-2 rounded-lg',
  lg: 'h-11 px-5 text-sm gap-2 rounded-lg',
};

const ICON_SIZES: Record<ButtonSize, number> = { sm: 14, md: 16, lg: 18 };

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /**
   * Shows a spinner, sets aria-busy, and blocks clicks while keeping the
   * label visible so layout doesn't shift.
   */
  isLoading?: boolean;
  /** Accessible text announced while loading (visually the label stays). */
  loadingLabel?: string;
  leftIcon?: LucideIcon;
  rightIcon?: LucideIcon;
  /** Stretch to the container's width. */
  fullWidth?: boolean;
}

/**
 * The app's only button. Never write a raw `<button>` for an action —
 * this one guarantees focus rings, disabled semantics, and loading states.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    isLoading = false,
    loadingLabel,
    leftIcon: LeftIcon,
    rightIcon: RightIcon,
    fullWidth = false,
    disabled,
    className,
    children,
    type = 'button',
    ...rest
  },
  ref
) {
  const iconSize = ICON_SIZES[size];
  const isDisabled = disabled || isLoading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={cn(
        'inline-flex items-center justify-center font-medium select-none',
        'transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        'disabled:opacity-50 disabled:pointer-events-none',
        VARIANTS[variant],
        SIZES[size],
        fullWidth && 'w-full',
        className
      )}
      {...rest}
    >
      {isLoading ? (
        <Spinner size="xs" label={loadingLabel ?? 'Loading'} />
      ) : (
        LeftIcon && <LeftIcon size={iconSize} aria-hidden="true" />
      )}
      {children}
      {!isLoading && RightIcon && <RightIcon size={iconSize} aria-hidden="true" />}
    </button>
  );
});

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  /** Required: icon-only buttons are invisible to screen readers without it. */
  'aria-label': string;
  size?: ButtonSize;
  variant?: Extract<ButtonVariant, 'ghost' | 'secondary' | 'danger'>;
}

/** Square icon-only button (toolbars, close affordances, row actions). */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon: Icon, size = 'md', variant = 'ghost', className, type = 'button', ...rest },
  ref
) {
  const box = { sm: 'h-8 w-8 rounded-md', md: 'h-9 w-9 rounded-lg', lg: 'h-11 w-11 rounded-lg' }[
    size
  ];
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        'disabled:opacity-50 disabled:pointer-events-none',
        VARIANTS[variant],
        box,
        className
      )}
      {...rest}
    >
      <Icon size={ICON_SIZES[size]} aria-hidden="true" />
    </button>
  );
});
