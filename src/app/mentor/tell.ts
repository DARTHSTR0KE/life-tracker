// The big window tells the pop-up which page of the mentor is open, so that it doesn't show something
// else: "Making the plan", or a task that waits for a time. Only between the windows of one laptop.
import { useEffect, useState } from 'react';

const KEY = 'lt-mentor-page';
const FRESH_MS = 20 * 60_000;
export type MentorPage = { what: 'plan' } | { what: 'came'; id: string };

const read = (): MentorPage | null => {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? 'null') as (MentorPage & { at: number }) | null;
    return x && Date.now() - x.at < FRESH_MS ? x : null;
  } catch {
    return null;
  }
};
const write = (p: MentorPage | null): void => {
  try {
    if (p) localStorage.setItem(KEY, JSON.stringify({ ...p, at: Date.now() }));
    else localStorage.removeItem(KEY);
  } catch {
    /* fine: the pop-up shows what is on */
  }
};

/** This page of the mentor is open, for as long as it is. */
export function useTell(what: MentorPage['what'], id = ''): void {
  useEffect(() => {
    const gone = () => write(null);
    write(what === 'came' ? { what, id } : { what });
    window.addEventListener('pagehide', gone);
    return () => {
      gone();
      window.removeEventListener('pagehide', gone);
    };
  }, [what, id]);
}
export function useMentorPage(): MentorPage | null {
  const [page, setPage] = useState(read);
  useEffect(() => {
    const on = (e: StorageEvent) => (e.key === KEY || e.key === null) && setPage(read());
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, []);
  return page;
}
