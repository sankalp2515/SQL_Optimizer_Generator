# UI Kit

Reusable primitives for the SQL Optimizer frontend. Everything here is
theme-token based (`bg-card`, `text-muted-foreground`, `positive/warning/danger`),
accessible by default, and imported from a single barrel:

```tsx
import { Button, Field, Input, Select, Modal, AsyncSection, DataTable } from '@/components/ui';
```

## Architecture

Three layers, dependencies point downward only:

```
Pages / feature components   (src/app/**)          — compose primitives, own data fetching
  └── UI primitives          (src/components/ui)   — stateless, theme-token styled, a11y built in
        └── cn() utility     (src/lib/cn)          — clsx + tailwind-merge
```

Rules:

1. **Never write a raw `<button>`, `<input>`, or `<select>` in a feature component.**
   Use `Button`/`IconButton`, `Input`/`Textarea`/`Select` — they carry focus rings,
   disabled semantics, and ARIA wiring you'd otherwise re-implement (and forget).
2. **Primitives never fetch data** and never import from `src/app/**` or `src/lib/api`.
3. **Style via tokens, not hex values.** If a color isn't a token, add the token first.
4. Merge caller classes with `cn()` and accept `className` on every primitive.

## Component APIs

### Button / IconButton

```tsx
<Button leftIcon={Zap} isLoading={mutation.isPending} loadingLabel="Optimizing query">
  Optimize
</Button>

<Button variant="danger" size="sm" onClick={remove}>Delete schema</Button>

// Icon-only buttons REQUIRE aria-label (enforced by the type system):
<IconButton icon={Copy} aria-label="Copy SQL to clipboard" onClick={copy} />
```

- `variant`: `primary | secondary | outline | ghost | danger` · `size`: `sm | md | lg`
- `isLoading` sets `aria-busy`, swaps the icon for a spinner, and blocks clicks
  without collapsing the layout.
- `type` defaults to `"button"` so buttons inside forms don't submit by accident.

### Field + Input / Textarea / Select

`Field` generates ids and wires `label`, `hint`, and `error` to the control via
`aria-describedby` / `aria-invalid` / `role="alert"` automatically:

```tsx
<Field label="Schema name" hint="Shown in your history" error={errors.name} required>
  <Input placeholder="e.g. ecommerce_prod" value={name} onChange={(e) => setName(e.target.value)} />
</Field>

<Field label="SQL dialect">
  <Select
    value={dialect}
    onChange={(e) => setDialect(e.target.value)}
    options={[
      { value: 'postgresql', label: 'PostgreSQL' },
      { value: 'mysql', label: 'MySQL' },
    ]}
  />
</Field>
```

Controls also work standalone (outside `Field`) — pass your own `id`/`aria-*`.

### AsyncSection — loading / error / empty / content in one place

Every data-driven view has four states. Render them consistently:

```tsx
const query = useQuery({ queryKey: ['history'], queryFn: getHistory });

<AsyncSection
  isLoading={query.isLoading}
  error={query.error}
  data={query.data}
  onRetry={() => query.refetch()}
  loadingFallback={<SchemaTableSkeleton />}
  empty={{
    icon: History,
    title: 'No history yet',
    description: 'Optimized queries and analytics questions will appear here.',
    action: { label: 'Optimize a query', onClick: () => router.push('/') },
  }}
>
  {(entries) => entries.map((e) => <HistoryCard key={e.entryId} entry={e} />)}
</AsyncSection>
```

- Loading is announced via `role="status"` + `aria-live="polite"`; errors render
  as `role="alert"` with a retry button.
- `isEmpty` defaults to "empty array"; override for object payloads.

### DataTable

```tsx
<DataTable
  caption="Analytics query results"
  rows={result.resultRows}
  rowKey={(row) => String(row.id)}
  isLoading={query.isLoading}
  columns={[
    { key: 'name', header: 'Column', cell: (r) => r.name },
    { key: 'rows', header: 'Rows', align: 'right', mono: true, cell: (r) => r.rowCount.toLocaleString() },
  ]}
/>
```

- `caption` is required — it's the screen-reader summary (visually hidden unless
  `showCaption`).
- Wide tables scroll inside the component; the page never scrolls horizontally.
- Loading skeleton and empty state are built in.

### Modal

```tsx
<Modal
  open={open}
  onClose={() => setOpen(false)}
  title="Delete schema"
  closeOnBackdrop={false}
  footer={
    <>
      <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      <Button variant="danger" onClick={confirmDelete}>Delete</Button>
    </>
  }
>
  <p className="text-sm text-muted-foreground">This cannot be undone.</p>
</Modal>
```

Handles: portal rendering, focus trap, focus restore on close, Escape,
body-scroll lock, `aria-modal` labeling, and a `max-h` cap so long content
scrolls inside the dialog on small screens.

## Best practices checklist

- **Loading**: prefer skeletons that mirror the final layout (see
  `LoadingSkeleton.tsx`) over spinners for full sections; use `Button isLoading`
  for in-place actions.
- **Empty**: every list view needs an `EmptyState` with a next step, not a blank div.
- **Errors**: always offer retry (`AsyncSection onRetry`); never swallow errors
  into an empty array.
- **Responsive**: wide content (tables, SQL, plans) scrolls in its own
  `overflow-x-auto` container. Test at 375px.
- **A11y**: interactive elements are focusable with a visible `focus-visible`
  ring; icon-only controls have `aria-label`; decorative icons get `aria-hidden`.
- **New primitive?** Only extract once the pattern appears 3+ times. Put it here,
  export it from `index.ts`, document it in this README.
