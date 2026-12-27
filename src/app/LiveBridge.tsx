import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { takeAnswers } from '../data/answers';
import { phoneListens, saveLive, wake } from '../data/live';
import { HiddenAs } from '../data/onlyMine';
import { onAnswers, onLocalWrites, signedIn, syncNow, useSync } from '../data/sync/syncStore';
import { applyWidgetActions } from '../data/widgetActions';
import { isPanelWindow } from '../platform/desktop';
import { isAndroid } from '../platform/native';
import type { WidgetSnapshot } from '../rules/widgets';
import { useFeedback } from './feedback';
import { createTeller } from './liveTeller';
import { useSnapshot } from './useSnapshot';

const LOOK_MS = 2 * 60_000;
const ANSWERS_MS = 5 * 60_000;
const FRESH_MS = 3 * 60_000;

/**
 * The laptop's side of "the phone hears the laptop" (docs/FEATURE-ROUND-3.md § 12), while he is signed in.
 * The phone's own app does this for itself (useWidgets.ts). Renders nothing.
 */
export function LiveBridge() {
  const email = useSync((s) => s.email);
  return email && !isAndroid() && !isPanelWindow() ? <Laptop /> : null;
}

function Laptop() {
  usePhoneAnswers();
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    if (phone) return;
    const look = () => void phoneListens().then((yes) => yes && setPhone(true), () => undefined);
    look();
    const id = setInterval(look, LOOK_MS);
    return () => clearInterval(id);
  }, [phone]);
  return phone ? <Teller /> : null;
}

/** What he answered on the phone or the watch while the phone's app was closed: done here, once. */
function usePhoneAnswers() {
  const report = useFeedback((s) => s.report);
  useEffect(() => {
    const take = async () => {
      // What an answer is about may have been made on the phone a moment ago.
      await syncNow();
      if (useSync.getState().status !== 'synced') return;
      const got = await takeAnswers();
      if (typeof got === 'string' || !got.length) return;
      const { outcome } = await applyWidgetActions(got);
      if (outcome.xp || outcome.pts || outcome.unlocked.length) report(outcome);
    };
    const go = () => void take().catch(() => undefined);
    go();
    const seen = () => document.visibilityState === 'visible' && go();
    const off = onAnswers(go);
    const id = setInterval(go, ANSWERS_MS);
    document.addEventListener('visibilitychange', seen);
    return () => {
      off();
      clearInterval(id);
      document.removeEventListener('visibilitychange', seen);
    };
  }, [report]);
}

function Teller() {
  const makes = useRef<{ all?: Make; mine?: Make }>({});
  const [n, setN] = useState(0);
  const synced = useSync((s) => s.lastSyncedAt);
  const teller = useRef<ReturnType<typeof createTeller>>(undefined);
  teller.current ??= createTeller({
    save: async (a, m) => {
      const user = signedIn();
      return !!user && (await saveLive(user, a, m).catch(() => false));
    },
    wake: (urgent) => wake({ urgent }).catch(() => null),
    now: Date.now,
    later: (f, ms) => void setTimeout(f, ms),
  });
  useEffect(() => onLocalWrites(() => teller.current!.here()), []);
  useEffect(() => {
    // Only what is up to date: a laptop that was offline must not tell the phone of yesterday.
    const { all, mine } = makes.current;
    if (!all || !mine || !synced || Date.now() - Date.parse(synced) > FRESH_MS) return;
    // A burst of changes is one row. Again after every sync, for what could not be saved.
    const id = setTimeout(() => void teller.current!.tell(all(), mine()), 800);
    return () => clearTimeout(id);
  }, [n, synced]);
  const give = useCallback((which: 'all' | 'mine', make: Make) => {
    makes.current[which] = make;
    setN((x) => x + 1);
  }, []);
  return (
    <>
      <HiddenAs value={false}>
        <Shot which="all" give={give} />
      </HiddenAs>
      <HiddenAs value={true}>
        <Shot which="mine" give={give} />
      </HiddenAs>
    </>
  );
}

type Make = () => WidgetSnapshot;
/** Memo: what is handed over must not make it draw again by itself. */
const Shot = memo(function Shot({ which, give }: { which: 'all' | 'mine'; give: (which: 'all' | 'mine', make: Make) => void }) {
  const make = useSnapshot();
  useEffect(() => give(which, make), [which, make, give]);
  return null;
});
