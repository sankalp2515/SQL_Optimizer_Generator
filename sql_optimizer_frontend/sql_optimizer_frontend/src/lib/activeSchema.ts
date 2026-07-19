'use client';

import { useEffect, useSyncExternalStore } from 'react';
import type { SchemaMetadata } from './types';
import { getSampleSchema } from './api';

/**
 * Global "active schema" store — the single source of truth for which
 * database schema every feature (Optimize, Analytics, Schema) works
 * against. Lives at module scope so it survives tab navigation, and is
 * subscribable so the header and all pages stay in sync.
 */

export type SchemaSource = 'sample' | 'uploaded' | 'live';

export interface ActiveSchemaState {
  schema: SchemaMetadata | null;
  source: SchemaSource;
  isLoading: boolean;
  loadError: boolean;
}

let state: ActiveSchemaState = {
  schema: null,
  source: 'sample',
  isLoading: false,
  loadError: false,
};

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const STORAGE_KEY = 'sqlens.activeSchema';

function persist(): void {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ schema: state.schema, source: state.source })
    );
  } catch {
    // storage full/unavailable — non-fatal, in-memory state still works
  }
}

function hydrateFromStorage(): boolean {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { schema: SchemaMetadata | null; source: SchemaSource };
    if (!parsed.schema) return false;
    state = { schema: parsed.schema, source: parsed.source, isLoading: false, loadError: false };
    return true;
  } catch {
    return false;
  }
}

export function setActiveSchema(schema: SchemaMetadata, source: SchemaSource): void {
  state = { schema, source, isLoading: false, loadError: false };
  persist();
  emit();
}

let fetchInFlight = false;

/** Load the active schema once: restore from this browser session if
 *  available, otherwise fall back to the sample schema. */
export function ensureSchemaLoaded(): void {
  if (state.schema || fetchInFlight) return;
  if (hydrateFromStorage()) {
    emit();
    return;
  }
  fetchInFlight = true;
  state = { ...state, isLoading: true, loadError: false };
  emit();
  getSampleSchema()
    .then((s) => {
      if (!state.schema) {
        state = { schema: s, source: 'sample', isLoading: false, loadError: false };
      }
    })
    .catch(() => {
      state = { ...state, isLoading: false, loadError: true };
    })
    .finally(() => {
      fetchInFlight = false;
      emit();
    });
}

/** Retry after a failed load (e.g. backend was down). */
export function retrySchemaLoad(): void {
  state = { ...state, loadError: false };
  ensureSchemaLoaded();
}

export function useActiveSchema(): ActiveSchemaState {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => state,
    () => state
  );
  useEffect(() => {
    ensureSchemaLoaded();
  }, []);
  return snapshot;
}
