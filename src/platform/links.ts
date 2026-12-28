// An address of his own, in his browser. Only https ever gets here (rules/comics.ts, safeLink).
import { openUrl } from '@tauri-apps/plugin-opener';
import { isDesktop } from './desktop';
import { isAndroid } from './native';

export async function openLink(url: string): Promise<boolean> {
  if (!url.startsWith('https://')) return false;
  if (isDesktop()) return openUrl(url).then(() => true, () => false);
  // Capacitor hands every address that isn't the app's own to the phone.
  if (isAndroid()) window.open(url, '_blank');
  else window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}
