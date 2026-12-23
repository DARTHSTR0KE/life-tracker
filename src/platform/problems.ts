// What went wrong lately, kept on this device only, for Settings > Report a problem.
const KEY = 'lt-problems';
const KEEP = 8;
export interface Problem {
  at: string;
  where: string;
  text: string;
}

export function problems(): Problem[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Problem[];
    return Array.isArray(list) ? list.filter((p) => p && typeof p.text === 'string') : [];
  } catch {
    return [];
  }
}

export function noteProblem(where: string, error: unknown): void {
  const text = (error instanceof Error ? `${error.name}: ${error.message}` : String(error)).replace(/\s+/g, ' ').slice(0, 300);
  const before = problems();
  if (before[0]?.text === text && before[0].where === where) before.shift();
  try {
    localStorage.setItem(KEY, JSON.stringify([{ at: new Date().toISOString(), where, text }, ...before].slice(0, KEEP)));
  } catch {
    /* storage blocked: nothing to keep it in */
  }
}

/** Everything a page or a timer throws without anyone catching it. */
export function watchProblems(): void {
  window.addEventListener('error', (e) => e.error && noteProblem(window.location.hash || 'start', e.error));
  window.addEventListener('unhandledrejection', (e) => noteProblem(window.location.hash || 'start', e.reason));
}
