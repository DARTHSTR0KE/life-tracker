import { useEffect, useRef } from 'react';
import { mayDo } from '../data/answers';
import { applyWidgetActions } from '../data/widgetActions';
import { clearWidgetActions, onWidgetAction, pendingWidgetActions, saveWidgetSnapshot } from '../platform/widgets';
import { useFeedback } from './feedback';
import { useCaughtUp } from './useCaughtUp';
import { useSnapshot } from './useSnapshot';

/**
 * Keeps the home-screen widgets in step with the app (Android only): a new snapshot whenever
 * the data changes (and every 15 minutes), and the widgets' Done taps applied on open and resume.
 */
export function useWidgets() {
  const report = useFeedback((s) => s.report);
  const busy = useRef(false);
  // While the app was closed the phone heard of things this database doesn't know yet.
  const ready = useCaughtUp();

  // Widget taps: applied through the repositories (rules engine + ledger), then cleared.
  useEffect(() => {
    if (!ready) return;
    const apply = async () => {
      if (busy.current) return;
      busy.current = true;
      try {
        const waiting = await pendingWidgetActions();
        if (!waiting.length) return;
        // What the phone has sent as well may be done by the laptop already.
        const { now, elsewhere } = await mayDo(waiting);
        const { handled, outcome } = await applyWidgetActions(now);
        await clearWidgetActions([...handled, ...elsewhere]);
        if (outcome.xp || outcome.pts || outcome.unlocked.length) report(outcome);
      } finally {
        busy.current = false;
      }
    };
    void apply();
    const onVisible = () => document.visibilityState === 'visible' && void apply();
    document.addEventListener('visibilitychange', onVisible);
    // An answer on a notification or the watch while the app is still in memory: done at once.
    const off = onWidgetAction(() => void apply());
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      off();
    };
  }, [report, ready]);

  const snapshot = useSnapshot();
  // Debounced: a burst of edits redraws the widgets once.
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => void saveWidgetSnapshot(snapshot), 800);
    return () => clearTimeout(id);
  }, [snapshot, ready]);
}
