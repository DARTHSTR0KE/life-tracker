import { useSyncExternalStore } from 'react';

/** The laptop layout starts here; below it the phone layout is used. */
const QUERY = '(min-width: 1000px)';
const media = () => (typeof window.matchMedia === 'function' ? window.matchMedia(QUERY) : null);
const subscribe = (cb: () => void) => {
  const m = media();
  m?.addEventListener('change', cb);
  return () => m?.removeEventListener('change', cb);
};

export const useWide = (): boolean => useSyncExternalStore(subscribe, () => media()?.matches ?? false, () => false);
