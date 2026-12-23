/**
 * Device-only nudge bookkeeping for the desktop panel: when nudges were sent (for the daily cap
 * and the 90-minute gap) and "Pause nudges 1 h" from the tray. Kept in localStorage: it is about
 * this device's notifications, so it is never synced.
 */
const LOG_KEY = 'lt-nudge-log';
const EVENING_KEY = 'lt-evening-day';
const PAUSE_KEY = 'lt-nudges-paused-until';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode or blocked storage: nudges just won't be capped across restarts */
  }
}

interface Log {
  day: string;
  sent: string[];
}

/** Nudges sent on this app day (ISO times). */
export function sentOn(day: string): string[] {
  try {
    const log = JSON.parse(read(LOG_KEY) ?? 'null') as Log | null;
    return log?.day === day ? log.sent : [];
  } catch {
    return [];
  }
}

export function recordNudge(day: string, at: Date): void {
  write(LOG_KEY, JSON.stringify({ day, sent: [...sentOn(day), at.toISOString()] }));
}

/** The evening reminder comes once a day and is not one of the nudges. */
export const eveningSaid = (day: string): boolean => read(EVENING_KEY) === day;
export const recordEvening = (day: string): void => write(EVENING_KEY, day);

export function pausedUntil(): number | null {
  const v = Number(read(PAUSE_KEY));
  return Number.isFinite(v) && v > 0 ? v : null;
}

export function pauseNudges(minutes: number, from: Date): void {
  write(PAUSE_KEY, String(from.getTime() + minutes * 60_000));
}
