// "Make sure it reaches me" (docs/FEATURE-ROUND-4.md § 13): what stands between a reminder and him, a row each.
import { BECAUSE, THEN, whyOf } from '../content/watchWords';

/** What the phone says about itself (PhonePlugin.kt `reach`). live: null when its Android has no live updates. */
export interface PhoneReach {
  notes: boolean;
  exact: boolean;
  free: boolean;
  samsung: boolean;
  live: boolean | null;
}
/** What the phone knows of the watch. quiet: why it would not buzz now. */
export interface WatchReach {
  watch: string | null;
  near: boolean;
  app: boolean;
  old?: boolean;
  quiet?: string | null;
}
export type ReachId = 'notes' | 'exact' | 'battery' | 'never' | 'live' | 'watch' | 'app' | 'watchNotes' | 'modes';
export interface ReachRow {
  id: ReachId;
  label: string;
  /** What to do, while it is not so. */
  todo: string;
  ok: boolean;
  /** The button's word. Null: it is done on the watch. */
  fix: 'Fix' | 'Open' | null;
}

/** ticked: he says himself that it is among Samsung's "Never sleeping apps"; nobody can read that. */
export function reachRows(p: PhoneReach, w: WatchReach, ticked: boolean): ReachRow[] {
  const why = whyOf(w.quiet ?? null);
  const here = w.near && w.app;
  const row = (id: ReachId, label: string, ok: boolean, todo: string, fix: ReachRow['fix'] = 'Fix'): ReachRow => ({ id, label, ok, todo, fix });
  return [
    row('notes', 'Notifications on this phone', p.notes, 'Without them nothing can ring here.'),
    row('exact', 'Rings at the exact minute', p.exact, 'Android may ring some minutes late.'),
    row('battery', 'Battery: Unrestricted', p.free, 'Else Android lets the app wait while it is closed.'),
    ...(p.samsung ? [row('never', 'Never sleeping apps', ticked, 'Tap +, pick Life Tracker, then tick it here. The phone doesn’t tell me.', 'Open')] : []),
    ...(p.live === null ? [] : [row('live', 'The running clock in the Now Bar', p.live, 'Allow live notifications for Life Tracker.')]),
    row('watch', 'Your watch is connected', !!w.watch && w.near, THEN.far, null),
    ...(w.near ? [row('app', 'The watch app is new enough', w.app && !w.old, 'Put it on from the laptop, like the first time.', null)] : []),
    ...(here && !w.old ? [row('watchNotes', 'Notifications on the watch', why !== 'off', THEN.off, null), row('modes', 'The watch may buzz now', why === null || why === 'off', why && why !== 'off' ? `${BECAUSE[why]} ${THEN[why]}` : '', null)] : []),
  ];
}
/** A watch comes and goes, and is quiet on purpose: only what the phone itself lost brings the page back. */
const STAYS: readonly ReachId[] = ['notes', 'exact', 'battery', 'live'];
export const broken = (rows: readonly ReachRow[]): ReachId[] => rows.filter((r) => !r.ok && STAYS.includes(r.id)).map((r) => r.id);
/** Once after the update when anything is missing, and later only for something that was fine before. `seen`: what was missing then; null: never shown. */
export const showsItself = (seen: readonly string[] | null, rows: readonly ReachRow[]): boolean => (seen === null ? rows.some((r) => !r.ok) : broken(rows).some((id) => !seen.includes(id)));
