'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Dashboard what-if state: which members, expenses and projects are left out
 * of the calculations (specs/budgeting/04-dashboard.md).
 *
 * This never reaches the API and changes nothing about the underlying records.
 * It lives in localStorage so a refresh, or a trip to another page, does not
 * silently discard the scenario being modelled.
 */
export type ExclusionKind = 'members' | 'expenses' | 'projects';

export type ExclusionState = Record<ExclusionKind, Set<string>>;

const STORAGE_KEY = 'devscribed-admin.dashboard.exclusions';

function emptyState(): ExclusionState {
  return { members: new Set(), expenses: new Set(), projects: new Set() };
}

function readStored(): ExclusionState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return emptyState();
    }
    const parsed: unknown = JSON.parse(raw);
    // The first version of this stored a bare array of member ids.
    if (Array.isArray(parsed)) {
      return { ...emptyState(), members: new Set(parsed as string[]) };
    }
    const value = parsed as Partial<Record<ExclusionKind, string[]>>;
    return {
      members: new Set(value.members ?? []),
      expenses: new Set(value.expenses ?? []),
      projects: new Set(value.projects ?? []),
    };
  } catch {
    // A blocked or corrupt store just means nothing is excluded.
    return emptyState();
  }
}

function writeStored(state: ExclusionState): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        members: [...state.members],
        expenses: [...state.expenses],
        projects: [...state.projects],
      }),
    );
  } catch {
    // Storage being unavailable must not break the toggle itself.
  }
}

export function useExclusions() {
  const [excluded, setExcluded] = useState<ExclusionState>(emptyState);

  // Read after mount, never during render: these pages are prerendered and
  // localStorage does not exist at build time.
  useEffect(() => {
    setExcluded(readStored());
  }, []);

  const toggle = useCallback((kind: ExclusionKind, id: string) => {
    setExcluded((current) => {
      const ids = new Set(current[kind]);
      if (ids.has(id)) {
        ids.delete(id);
      } else {
        ids.add(id);
      }
      const next = { ...current, [kind]: ids };
      writeStored(next);
      return next;
    });
  }, []);

  const includeAll = useCallback((kind: ExclusionKind) => {
    setExcluded((current) => {
      const next = { ...current, [kind]: new Set<string>() };
      writeStored(next);
      return next;
    });
  }, []);

  return { excluded, toggle, includeAll };
}

/**
 * Drops ids that no longer exist, so a record deleted elsewhere cannot linger
 * as a phantom exclusion in the counts.
 */
export function pruneExclusions<T extends { id: string }>(
  rows: T[],
  ids: ReadonlySet<string>,
): Set<string> {
  return new Set(rows.filter((row) => ids.has(row.id)).map((row) => row.id));
}
