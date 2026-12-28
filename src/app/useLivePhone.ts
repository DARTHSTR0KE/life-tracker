import { useEffect, useRef } from 'react';
import { addPhone } from '../data/live';
import { useSync } from '../data/sync/syncStore';
import { forgetLive, liveUnsent, setUpLive } from '../platform/live';

/** Signed in, this phone listens while its app is closed (docs/FEATURE-ROUND-3.md § 12); signed out it stops. */
export function useLivePhone() {
  const { email, pending, lastSyncedAt } = useSync();
  const was = useRef(false);
  const told = useRef(false);
  // At every start: its address at Firebase may be a new one. Until his account has heard of it, after each sync.
  useEffect(() => {
    if (email) was.current = true;
    else if (was.current) {
      was.current = told.current = false;
      void forgetLive();
    }
    if (!email || told.current) return;
    void (async () => {
      const me = await setUpLive(import.meta.env.VITE_SUPABASE_URL as string, import.meta.env.VITE_SUPABASE_ANON_KEY as string);
      if (me) told.current = await addPhone(me).catch(() => false);
    })();
  }, [email, lastSyncedAt]);
  const some = !!email && pending > 0;
  useEffect(() => void liveUnsent(some), [some]);
}
