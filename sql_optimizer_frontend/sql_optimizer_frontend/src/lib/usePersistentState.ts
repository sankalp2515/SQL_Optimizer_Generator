'use client';

import { useCallback, useState } from 'react';

/**
 * Like useState, but the value survives client-side navigation.
 *
 * Page components unmount when the user switches tabs in the sidebar,
 * destroying their useState. This hook mirrors every update into a
 * module-scoped Map (which lives as long as the JS bundle), and
 * re-mounting components initialize from it. A full page reload clears
 * the store — matching normal "session" expectations.
 *
 * Keys must be globally unique; namespace them by page, e.g. 'optimize.result'.
 */
const store = new Map<string, unknown>();

export function usePersistentState<T>(key: string, initial: T | (() => T)) {
  const [value, setValue] = useState<T>(() => {
    if (store.has(key)) return store.get(key) as T;
    return typeof initial === 'function' ? (initial as () => T)() : initial;
  });

  const setPersistent = useCallback(
    (next: React.SetStateAction<T>) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        store.set(key, resolved);
        return resolved;
      });
    },
    [key]
  );

  return [value, setPersistent] as const;
}
