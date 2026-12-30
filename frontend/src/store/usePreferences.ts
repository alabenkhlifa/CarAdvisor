import { useCallback, useSyncExternalStore } from 'react';
import type { BodyType } from '@shared/types';

export interface Preferences {
  /** [min, max] per market code, since each market has its own currency */
  budgets: Record<string, [number, number]>;
  condition: 'new' | 'used' | 'both' | null;
  bodyTypes: BodyType[];
  fuelType: string | null;
  transmission: 'manual' | 'automatic' | null;
}

const STORAGE_KEY = 'ca_preferences';

const defaultPreferences: Preferences = {
  budgets: {},
  condition: null,
  bodyTypes: [],
  fuelType: null,
  transmission: null,
};

// Shared by every usePreferences() so the results page's chips and lists agree
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cached = defaultPreferences;

function parse(raw: string | null): Preferences {
  try {
    if (raw) {
      // Visitors from before several types could be chosen have a single `bodyType`
      const { bodyType, ...saved } = JSON.parse(raw);
      return { ...defaultPreferences, bodyTypes: bodyType ? [bodyType] : [], ...saved };
    }
  } catch {
    // ignore parse errors
  }
  return defaultPreferences;
}

/** Returns the same object until the stored value changes, as React requires */
function readFromStorage(): Preferences {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parse(raw);
  }
  return cached;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function usePreferences() {
  const preferences = useSyncExternalStore(subscribe, readFromStorage);

  const setPreferences = useCallback((value: Partial<Preferences>) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readFromStorage(), ...value }));
    notify();
  }, []);

  const clearPreferences = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    notify();
  }, []);

  return { preferences, setPreferences, clearPreferences };
}
