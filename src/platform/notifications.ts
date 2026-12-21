import type { PlannedNotification } from '../rules/notify';
import { isAndroid } from './native';

/**
 * Phone local notifications (Android, @capacitor/local-notifications). The schedule itself is
 * worked out by the pure planner in src/rules/notify.ts; this file only hands it to Android.
 * `reschedule` replaces everything this app scheduled before, so calling it often is safe.
 * No-ops in the browser and the Windows app (which uses toasts from the panel).
 */

const CHANNEL = 'life-tracker';

async function ln() {
  return (await import('@capacitor/local-notifications')).LocalNotifications;
}

export type NotifyPermission = 'granted' | 'denied' | 'prompt' | 'unsupported';

export async function notificationPermission(): Promise<NotifyPermission> {
  if (!isAndroid()) return 'unsupported';
  const p = await (await ln()).checkPermissions();
  return p.display === 'granted' ? 'granted' : p.display === 'denied' ? 'denied' : 'prompt';
}

export async function requestNotificationPermission(): Promise<NotifyPermission> {
  if (!isAndroid()) return 'unsupported';
  const p = await (await ln()).requestPermissions();
  return p.display === 'granted' ? 'granted' : p.display === 'denied' ? 'denied' : 'prompt';
}

let channelReady = false;

async function ensureChannel(): Promise<void> {
  if (channelReady) return;
  await (await ln()).createChannel({
    id: CHANNEL,
    name: 'Nudges and reminders',
    description: 'Morning line, nudges, bedtime and special days',
    importance: 4,
    visibility: 1,
    vibration: true,
  });
  channelReady = true;
}

/** The planned set as Android should hold it: ids → fire time, for a cheap "anything changed?" check. */
function signature(plan: readonly PlannedNotification[]): string {
  return plan.map((p) => `${p.id}@${p.at}:${p.body}`).join('|');
}

let lastSignature: string | null = null;

/**
 * Make Android's pending notifications exactly `plan`: cancel what we scheduled before, schedule
 * the new set. Skipped when nothing changed since the last call.
 */
export async function reschedule(plan: readonly PlannedNotification[]): Promise<void> {
  if (!isAndroid()) return;
  if ((await notificationPermission()) !== 'granted') return;
  const sig = signature(plan);
  if (sig === lastSignature) return;
  const n = await ln();
  await ensureChannel();
  const pending = await n.getPending();
  if (pending.notifications.length) await n.cancel({ notifications: pending.notifications.map((p) => ({ id: p.id })) });
  if (plan.length) {
    await n.schedule({
      notifications: plan.map((p) => ({
        id: p.id,
        title: p.title,
        body: p.body,
        channelId: CHANNEL,
        smallIcon: 'ic_stat_notify',
        schedule: { at: new Date(p.at), allowWhileIdle: true },
        extra: { route: p.route, key: p.key },
      })),
    });
  }
  lastSignature = sig;
}

/** Tapping a notification: call `open` with its route. Returns an unsubscribe function. */
export function onNotificationTap(open: (route: string) => void): () => void {
  if (!isAndroid()) return () => {};
  let off: (() => void) | null = null;
  let cancelled = false;
  void ln().then((n) =>
    n
      .addListener('localNotificationActionPerformed', (a) => {
        const route = (a.notification.extra as { route?: string } | undefined)?.route;
        if (route) open(route);
      })
      .then((h) => {
        if (cancelled) void h.remove();
        else off = () => void h.remove();
      }),
  );
  return () => {
    cancelled = true;
    off?.();
  };
}
