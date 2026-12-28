// A little state of this device that both windows of the Windows app know: the pop-up and the app are
// two pages of one program and share localStorage, so a change in one is in the other at once.
import { create, type StoreApi, type UseBoundStore } from 'zustand';

export function sharedStore<T extends object>(key: string, read: (saved: unknown) => T): [UseBoundStore<StoreApi<T>>, (patch: Partial<T>) => void] {
  const parse = (text: string | null): T => {
    try {
      return read(JSON.parse(text ?? 'null'));
    } catch {
      return read(null);
    }
  };
  const load = () => {
    try {
      return parse(localStorage.getItem(key));
    } catch {
      return read(null);
    }
  };
  const use = create<T>()(load);
  const set = (patch: Partial<T>) => {
    const next = { ...use.getState(), ...patch };
    use.setState(next, true);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* fine: then only this window knows */
    }
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', (e) => (e.key === key || e.key === null) && use.setState(e.key ? parse(e.newValue) : load(), true));
  return [use, set];
}
