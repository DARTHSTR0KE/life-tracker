import { create } from 'zustand';
import { endsAt, stillHidden, type OnlyMine } from '../rules/onlyMine';

const KEY = 'lt-only-mine';
const read = (): number | null => {
  const until = Number(localStorage.getItem(KEY));
  return until && stillHidden(until, Date.now(), Date.now()) ? until : null;
};
/** On this device only; it is never synced. Prototype: "tomorrow" is nine in the morning. */
export const useOnlyMine = create<{ until: number | null; set: (m: OnlyMine) => void }>()((set) => ({
  until: read(),
  set: (mode) => {
    const nine = new Date();
    nine.setDate(nine.getDate() + 1);
    nine.setHours(9, 0, 0, 0);
    const until = endsAt(mode, Date.now(), nine.getTime());
    if (until) localStorage.setItem(KEY, String(until));
    else localStorage.removeItem(KEY);
    set({ until });
  },
}));
export const useHidden = (): boolean => useOnlyMine((s) => s.until !== null);
