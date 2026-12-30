import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/**
 * Remembers how far this history entry was scrolled and returns there on back.
 * `ready` must be true only once the page has its full height.
 */
export function useScrollRestoration(ready: boolean) {
  const { key } = useLocation();
  const isReturn = useRef(useNavigationType() === 'POP');

  useLayoutEffect(() => {
    if (!ready) return;
    const storageKey = `ca_scroll:${key}`;
    if (isReturn.current) {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) window.scrollTo({ top: Number(saved), behavior: 'instant' });
      isReturn.current = false;
    }
    const save = () => sessionStorage.setItem(storageKey, String(window.scrollY));
    save();
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, [ready, key]);
}
