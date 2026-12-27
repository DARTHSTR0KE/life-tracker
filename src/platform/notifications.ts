import { isAndroid } from './native';

/**
 * May the phone show notifications? What they say and when is in rules/notes.ts, and the phone rings by
 * itself from the widget snapshot (android/…/Notes.kt). Nothing to do in the browser and on Windows.
 */

/** The module, never the plugin itself: awaiting a Capacitor plugin never ends (see health.ts). */
const ln = () => import('@capacitor/local-notifications');

export type NotifyPermission = 'granted' | 'denied' | 'prompt' | 'unsupported';

export async function notificationPermission(): Promise<NotifyPermission> {
  if (!isAndroid()) return 'unsupported';
  const { LocalNotifications } = await ln();
  const p = await LocalNotifications.checkPermissions();
  return p.display === 'granted' ? 'granted' : p.display === 'denied' ? 'denied' : 'prompt';
}

export async function requestNotificationPermission(): Promise<NotifyPermission> {
  if (!isAndroid()) return 'unsupported';
  const { LocalNotifications } = await ln();
  const p = await LocalNotifications.requestPermissions();
  return p.display === 'granted' ? 'granted' : p.display === 'denied' ? 'denied' : 'prompt';
}

/**
 * Until Phase 12 this plugin held the notifications itself. Whatever an older version left waiting is
 * taken off once, so nothing is said twice.
 */
export async function dropOldNotifications(): Promise<void> {
  if (!isAndroid()) return;
  const { LocalNotifications } = await ln();
  const { notifications } = await LocalNotifications.getPending();
  if (notifications.length) await LocalNotifications.cancel({ notifications: notifications.map((n) => ({ id: n.id })) });
}
