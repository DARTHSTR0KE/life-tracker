// Applies the app icon chosen by src/rules/appIcon.ts on each platform:
// - web: the favicon; - Windows (Tauri): window, taskbar and tray icon (Rust command set_app_icon);
// - Android: hands a plan to AppIconPlugin, which switches the launcher alias later, while the app is closed.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { invoke, isTauri } from '@tauri-apps/api/core';
import type { IconId, PlanEntry } from '../rules/appIcon';

interface AppIconNative {
  setPlan(o: { entries: PlanEntry[] }): Promise<void>;
  current(): Promise<{ id: string }>;
}
const AppIcon = registerPlugin<AppIconNative>('AppIcon');

export const iconUrl = (id: IconId) => `app-icons/${id}.png`;

export function setFavicon(id: IconId): void {
  if (typeof document === 'undefined') return;
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.type = 'image/png';
  if (!link.href.endsWith(iconUrl(id))) link.href = iconUrl(id);
}

export async function setDesktopIcon(id: IconId): Promise<void> {
  if (!isTauri()) return;
  const bytes = new Uint8Array(await (await fetch(iconUrl(id))).arrayBuffer());
  await invoke('set_app_icon', { png: Array.from(bytes) });
}

export const isAndroid = () => Capacitor.getPlatform() === 'android';

export async function sendAndroidPlan(entries: PlanEntry[]): Promise<void> {
  if (!isAndroid()) return;
  await AppIcon.setPlan({ entries });
}
