import { useCallback, useSyncExternalStore } from 'react';
import { clearCompare } from './useCompare';

const STORAGE_KEY = 'ca_market';

function readFromStorage(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

// Shared by every useMarket() so the header and the open page stay in step
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function useMarket() {
  const market = useSyncExternalStore(subscribe, readFromStorage);

  const setMarket = useCallback((value: string) => {
    // The cars ticked for comparison belong to the previous market
    if (value !== readFromStorage()) clearCompare();
    localStorage.setItem(STORAGE_KEY, value);
    notify();
  }, []);

  const clearMarket = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    notify();
  }, []);

  return { market, setMarket, clearMarket };
}
