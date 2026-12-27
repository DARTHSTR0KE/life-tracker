import { Capacitor } from '@capacitor/core';

/**
 * Is this the Android app (Capacitor)? Everything in src/platform/ that talks to Android checks
 * this first and is a no-op in the browser (Vercel preview) and the Windows app.
 */
export function isAndroid(): boolean {
  return Capacitor.getPlatform() === 'android';
}

/**
 * Turn a deep link into an app route. `lifetracker://capture` → "/capture",
 * `lifetracker://tasks?task=abc` → "/tasks?task=abc". Anything else → null.
 */
export function routeFromDeepLink(url: string): string | null {
  const m = /^lifetracker:\/\/([^?#]*)(\?[^#]*)?/i.exec(url.trim());
  if (!m) return null;
  const path = m[1].replace(/^\/+|\/+$/g, '');
  const known = ['', 'today', 'capture', 'quick-note', 'partner', 'time', 'tasks', 'books', 'games', 'shop', 'achievements', 'settings', 'us', 'live', 'shelf', 'me', 'plan', 'evening', 'focus', 'fits', 'goodnight', 'special', 'saved'];
  if (!known.includes(path.split('/')[0])) return '/';
  return `/${path === 'today' ? '' : path}${m[2] ?? ''}`;
}

/**
 * Done with Quick note: on Android, go back to wherever you were (the app moves to the
 * background, like pressing Home). Returns false elsewhere, so the screen can navigate instead.
 */
export async function leaveApp(): Promise<boolean> {
  if (!isAndroid()) return false;
  const { App } = await import('@capacitor/app');
  await App.minimizeApp();
  return true;
}
