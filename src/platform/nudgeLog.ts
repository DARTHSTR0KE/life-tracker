/**
 * What this laptop remembers about its own notes: whether "Still open today" was said, and "Pause
 * nudges 1 h" from the tray. In localStorage, never synced. The mentor's questions are counted for all
 * devices together (rules/asks.ts).
 */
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
    /* private mode or blocked storage: then it may be said twice */
  }
}

/** The evening reminder comes once a day and is not one of the mentor's questions. */
export const eveningSaid = (day: string): boolean => read(EVENING_KEY) === day;
export const recordEvening = (day: string): void => write(EVENING_KEY, day);

export function pausedUntil(): number | null {
  const v = Number(read(PAUSE_KEY));
  return Number.isFinite(v) && v > 0 ? v : null;
}

export function pauseNudges(minutes: number, from: Date): void {
  write(PAUSE_KEY, String(from.getTime() + minutes * 60_000));
}
