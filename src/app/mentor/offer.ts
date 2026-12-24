// "Plan your day" comes once a morning: this device remembers that he had it, also when he said no.
import { create } from 'zustand';

const KEY = 'lt-planned-day';
const read = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
export const usePlanned = create<{ day: string | null }>()(() => ({ day: read() }));
export const markPlanned = (day: string): void => {
  usePlanned.setState({ day });
  try {
    localStorage.setItem(KEY, day);
  } catch {
    /* fine: it may be offered again */
  }
};
