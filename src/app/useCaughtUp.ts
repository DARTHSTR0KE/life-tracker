import { useEffect, useState } from 'react';
import { useSync } from '../data/sync/syncStore';

/** Without an answer from his account he doesn't wait longer than this. */
const WAIT_MS = 8_000;

/**
 * Since the app came to the front it has everything from his account, or can't get it now. Until then the
 * phone keeps what it heard while the app was closed: the app's own picture would be an older one.
 */
export function useCaughtUp(): boolean {
  const [since, setSince] = useState(() => Date.now());
  const [over, setOver] = useState(false);
  const { status, lastSyncedAt } = useSync();
  useEffect(() => {
    const seen = () => {
      if (document.visibilityState !== 'visible') return;
      setOver(false);
      setSince(Date.now());
    };
    document.addEventListener('visibilitychange', seen);
    return () => document.removeEventListener('visibilitychange', seen);
  }, []);
  useEffect(() => {
    const id = setTimeout(() => setOver(true), WAIT_MS);
    return () => clearTimeout(id);
  }, [since]);
  // Not yet signed in looks like signed out for a moment at the start: that waits too, unless there is no account.
  return over || status === 'off' || status === 'offline' || status === 'error' || (!!lastSyncedAt && Date.parse(lastSyncedAt) >= since);
}
