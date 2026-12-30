import { useCallback, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'ca_favorites';

// Shared by every useFavorites() so a removed heart also leaves the favourites page
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cached: number[] = [];

function parse(raw: string | null): number[] {
  try {
    const parsed = JSON.parse(raw ?? '[]');
    if (Array.isArray(parsed)) {
      return parsed.filter((id) => Number.isInteger(id) && id > 0 && id <= 2147483647);
    }
  } catch {
    // ignore parse errors
  }
  return [];
}

/** Returns the same array until the stored value changes, as React requires */
function readFromStorage(): number[] {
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

export function useFavorites() {
  const favorites = useSyncExternalStore(subscribe, readFromStorage);

  const toggleFavorite = useCallback((id: number) => {
    const prev = readFromStorage();
    const next = prev.includes(id) ? prev.filter((fav) => fav !== id) : [...prev, id];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    notify();
  }, []);

  const isFavorite = useCallback(
    (id: number) => favorites.includes(id),
    [favorites],
  );

  const clearFavorites = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    notify();
  }, []);

  return { favorites, toggleFavorite, isFavorite, clearFavorites };
}
