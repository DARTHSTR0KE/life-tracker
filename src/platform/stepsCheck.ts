import { create } from 'zustand';
import type { HealthStatus, StepsReading } from './health';

/**
 * What the app saw the last time it read steps, for the Steps check in Settings. Kept on this
 * device only (each phone has its own Health Connect), in localStorage so it survives a restart.
 */
export interface StepsCheckState {
  /** Last time the app tried to read (ISO). */
  attemptAt: string | null;
  /** Last time a read worked (ISO). */
  readAt: string | null;
  /** The raw number Health Connect gave for today (from midnight) on the last good read. */
  raw: number | null;
  /** The range of the last read (ISO), so the check can show it starts at midnight. */
  range: { start: string; end: string } | null;
  /** The permission state at the last attempt. */
  status: HealthStatus['kind'] | null;
  /** What went wrong on the last attempt, if anything. */
  error: string | null;
  /** The last attempt found no step records for today at all (Samsung Health isn't sharing). */
  noRecords: boolean;
}

const KEY = 'lt-steps-check';
const EMPTY: StepsCheckState = { attemptAt: null, readAt: null, raw: null, range: null, status: null, error: null, noRecords: false };

function load(): StepsCheckState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<StepsCheckState>) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function save(s: StepsCheckState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage blocked: the check still shows this session's values */
  }
}

/** The next state after an attempt: a failed read keeps the last good number and time. */
export function afterAttempt(prev: StepsCheckState, at: Date, status: HealthStatus['kind'], reading: StepsReading | null): StepsCheckState {
  const base = { ...prev, attemptAt: at.toISOString(), status, noRecords: false };
  if (status !== 'granted') return { ...base, error: status === 'denied' ? 'Steps permission not given' : `Health Connect ${status}` };
  if (!reading) return { ...base, error: 'No reading' };
  if (reading.noRecords) return { ...base, raw: null, range: { start: reading.start, end: reading.end }, error: null, noRecords: true };
  if (reading.steps === null) return { ...base, range: { start: reading.start, end: reading.end }, error: reading.error ?? 'No reading' };
  return { ...base, readAt: at.toISOString(), raw: reading.steps, range: { start: reading.start, end: reading.end }, error: null };
}

interface Store extends StepsCheckState {
  record(at: Date, status: HealthStatus['kind'], reading: StepsReading | null): void;
}

export const useStepsCheck = create<Store>((set, get) => ({
  ...load(),
  record(at, status, reading) {
    const next = afterAttempt(get(), at, status, reading);
    save(next);
    set(next);
  },
}));
