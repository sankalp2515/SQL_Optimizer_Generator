/**
 * UI kit barrel — import primitives from '@/components/ui'.
 * See README.md in this directory for the architecture and usage guide.
 */

export { Button, IconButton } from './Button';
export type { ButtonProps, ButtonVariant, ButtonSize, IconButtonProps } from './Button';

export { Field, Input, Textarea, Select } from './Field';
export type { FieldProps, SelectProps, SelectOption } from './Field';

export { AsyncSection } from './AsyncSection';
export type { AsyncSectionProps } from './AsyncSection';

export { DataTable } from './DataTable';
export type { DataTableProps, ColumnDef } from './DataTable';

export { Spinner } from './Spinner';
export type { SpinnerProps } from './Spinner';

export { default as Modal } from './Modal';
export { default as EmptyState } from './EmptyState';
export { default as StatusBadge, riskLevelToVariant } from './StatusBadge';
export {
  Skeleton,
  OptimizeResultsSkeleton,
  AnalyticsResultsSkeleton,
  SchemaTableSkeleton,
} from './LoadingSkeleton';
