import { useCallback, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import i18n from 'i18next';

const STORAGE_KEY = 'ca_compare';
export const MAX_COMPARE = 4;

// Shared by every page, and kept while the browser session lasts
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cached: number[] = [];

/** Returns the same array until the stored value changes, as React requires */
function readFromStorage(): number[] {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      const parsed = JSON.parse(raw ?? '[]');
      cached = Array.isArray(parsed)
        ? parsed.filter((id) => Number.isInteger(id) && id > 0).slice(0, MAX_COMPARE)
        : [];
    } catch {
      cached = [];
    }
  }
  return cached;
}

function write(ids: number[]) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function clearCompare() {
  write([]);
}

export function removeFromCompare(id: number) {
  const ids = readFromStorage();
  if (ids.includes(id)) write(ids.filter((v) => v !== id));
}

export function useCompare() {
  const selectedIds = useSyncExternalStore(subscribe, readFromStorage);

  const toggleCompare = useCallback((id: number) => {
    const ids = readFromStorage();
    if (ids.includes(id)) {
      removeFromCompare(id);
    } else if (ids.length >= MAX_COMPARE) {
      toast(i18n.t('compare.limit', { count: MAX_COMPARE }), { id: 'compare-limit' });
    } else {
      write([...ids, id]);
    }
  }, []);

  return { selectedIds, toggleCompare };
}
