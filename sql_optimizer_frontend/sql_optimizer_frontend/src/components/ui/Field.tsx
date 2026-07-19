'use client';

import React, { createContext, forwardRef, useContext, useId } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * Field wires a label, optional hint, and optional error to any form
 * control via ARIA, so consumers never hand-manage ids:
 *
 *   <Field label="Schema name" hint="Shown in history" error={errors.name}>
 *     <Input placeholder="e.g. ecommerce_prod" />
 *   </Field>
 *
 * Input/Textarea/Select read the generated ids from context automatically.
 */

interface FieldContextValue {
  inputId: string;
  describedBy?: string;
  invalid: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

export function useFieldContext(): FieldContextValue | null {
  return useContext(FieldContext);
}

export interface FieldProps {
  label: string;
  /** Visually hide the label but keep it for screen readers. */
  hideLabel?: boolean;
  hint?: string;
  error?: string | null;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Field({
  label,
  hideLabel,
  hint,
  error,
  required,
  className,
  children,
}: FieldProps) {
  const id = useId();
  const inputId = `${id}-input`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

  return (
    <FieldContext.Provider value={{ inputId, describedBy, invalid: Boolean(error) }}>
      <div className={cn('flex flex-col gap-1.5', className)}>
        <label
          htmlFor={inputId}
          className={cn('text-xs font-medium text-foreground', hideLabel && 'sr-only')}
        >
          {label}
          {required && (
            <span className="text-danger ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {children}
        {hint && !error && (
          <p id={hintId} className="text-2xs text-muted-foreground">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} role="alert" className="flex items-center gap-1 text-2xs text-danger">
            <AlertCircle size={12} aria-hidden="true" />
            {error}
          </p>
        )}
      </div>
    </FieldContext.Provider>
  );
}

const controlBase = cn(
  'w-full bg-secondary border border-border rounded-lg text-sm text-foreground',
  'placeholder:text-muted-foreground',
  'transition-colors duration-150',
  'focus:outline-none focus:ring-2 focus:ring-primary/60 focus:border-primary/40',
  'disabled:opacity-50 disabled:cursor-not-allowed',
  'aria-[invalid=true]:border-danger/60 aria-[invalid=true]:focus:ring-danger/40'
);

type NativeInputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, NativeInputProps>(function Input(
  { className, ...rest },
  ref
) {
  const field = useFieldContext();
  return (
    <input
      ref={ref}
      id={field?.inputId}
      aria-describedby={field?.describedBy}
      aria-invalid={field?.invalid || undefined}
      className={cn(controlBase, 'h-9 px-3', className)}
      {...rest}
    />
  );
});

type NativeTextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = forwardRef<HTMLTextAreaElement, NativeTextareaProps>(function Textarea(
  { className, rows = 4, ...rest },
  ref
) {
  const field = useFieldContext();
  return (
    <textarea
      ref={ref}
      id={field?.inputId}
      rows={rows}
      aria-describedby={field?.describedBy}
      aria-invalid={field?.invalid || undefined}
      className={cn(controlBase, 'px-3 py-2 resize-y', className)}
      {...rest}
    />
  );
});

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
  /** Placeholder rendered as a disabled first option when value is empty. */
  placeholder?: string;
}

/** Native select — keyboard and screen-reader behavior for free. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { options, placeholder, className, ...rest },
  ref
) {
  const field = useFieldContext();
  return (
    <select
      ref={ref}
      id={field?.inputId}
      aria-describedby={field?.describedBy}
      aria-invalid={field?.invalid || undefined}
      className={cn(controlBase, 'h-9 px-3 pr-8 appearance-none cursor-pointer', className)}
      {...rest}
    >
      {placeholder && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}
      {options.map((opt) => (
        <option key={opt.value} value={opt.value} disabled={opt.disabled}>
          {opt.label}
        </option>
      ))}
    </select>
  );
});
