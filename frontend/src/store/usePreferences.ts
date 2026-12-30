import { useState, useCallback } from 'react';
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

function readFromStorage(): Preferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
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

export function usePreferences() {
  const [preferences, setPreferencesState] = useState<Preferences>(readFromStorage);

  const setPreferences = useCallback((value: Partial<Preferences>) => {
    setPreferencesState((prev) => {
      const next = { ...prev, ...value };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearPreferences = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setPreferencesState(defaultPreferences);
  }, []);

  return { preferences, setPreferences, clearPreferences };
}
