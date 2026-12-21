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
  const known = ['', 'today', 'capture', 'tasks', 'books', 'games', 'shop', 'achievements', 'settings'];
  if (!known.includes(path.split('/')[0])) return '/';
  return `/${path === 'today' ? '' : path}${m[2] ?? ''}`;
}
