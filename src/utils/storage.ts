import type { HistoryEntry, NormalizedFreightResponse } from '../types/freight';
import { normalizeFreightResponse } from './freight';

export const HISTORY_STORAGE_KEY = 'freightiq_history_v1';
export const MAX_HISTORY_ENTRIES = 10;

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

/** The backend's own answer, without the wrappers older versions added on every save. */
function originalResponse(data: unknown): unknown {
  let current = data;
  while (current && typeof current === 'object' && 'raw' in current && current.raw) {
    current = (current as { raw: unknown }).raw;
  }
  return current;
}

export function loadHistory(storage: StorageLike | null = getDefaultStorage()): HistoryEntry[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((entry) => entry && typeof entry === 'object' && 'data' in entry)
      .slice(0, MAX_HISTORY_ENTRIES)
      .map((entry, idx) => {
        const record = entry as Record<string, unknown>;
        return {
          id: typeof record.id === 'string' && record.id ? record.id : `history-${idx}`,
          savedAt:
            typeof record.savedAt === 'string' && record.savedAt
              ? record.savedAt
              : new Date().toISOString(),
          isDemo: Boolean(record.isDemo),
          data: { ...normalizeFreightResponse(record.data), raw: originalResponse(record.data) },
        };
      });
  } catch {
    return [];
  }
}

export function saveHistoryEntry(
  result: NormalizedFreightResponse,
  options?: { isDemo?: boolean },
  storage: StorageLike | null = getDefaultStorage()
): HistoryEntry[] {
  const existing = loadHistory(storage);
  const fingerprint = `${result.po.poNumber || ''}|${result.fileName}|${result.generatedAt}`;

  const entry: HistoryEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    savedAt: new Date().toISOString(),
    isDemo: Boolean(options?.isDemo),
    data: result,
  };

  const deduped = existing.filter((item) => {
    const itemFingerprint = `${item.data.po.poNumber || ''}|${item.data.fileName}|${item.data.generatedAt}`;
    return itemFingerprint !== fingerprint;
  });

  const next = [entry, ...deduped].slice(0, MAX_HISTORY_ENTRIES);

  if (storage) {
    try {
      storage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota or privacy-mode storage errors
    }
  }

  return next;
}

export function removeHistoryEntry(
  id: string,
  storage: StorageLike | null = getDefaultStorage()
): HistoryEntry[] {
  const existing = loadHistory(storage);
  const next = existing.filter((item) => item.id !== id);
  if (storage) {
    try {
      storage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function clearHistory(storage: StorageLike | null = getDefaultStorage()): HistoryEntry[] {
  if (storage) {
    try {
      storage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return [];
}
