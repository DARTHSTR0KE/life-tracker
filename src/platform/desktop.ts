import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

/**
 * Adapter for the Windows app (Tauri v2, src-tauri/). Everything here is a no-op, or falls back to
 * the browser, when the app runs in a normal browser (Vercel preview, phone), so screens can call
 * it freely. Window work (sizes, hiding, showing) is done by Rust commands in src-tauri/src/lib.rs.
 */

export type PanelMode = 'expanded' | 'pill';

/** Events sent by the Rust side (tray, global shortcut, timers) to the web windows. */
export type DesktopEvent =
  | 'panel:capture' // Ctrl+Shift+Space: show the panel and focus the brain dump input
  | 'panel:pill' // the panel came back after × (30 min): show it as a pill
  | 'nudges:pause' // tray "Pause nudges 1 h"
  | 'main:navigate'; // open a route in the main window (payload: hash path)

export function isDesktop(): boolean {
  return isTauri();
}

/** True inside the floating panel window (served from panel.html). */
export function isPanelWindow(): boolean {
  return typeof location !== 'undefined' && /panel\.html$/.test(location.pathname);
}

export function onDesktopEvent<T = unknown>(name: DesktopEvent, cb: (payload: T) => void): () => void {
  if (!isTauri()) return () => {};
  let off: (() => void) | null = null;
  let cancelled = false;
  void listen<T>(name, (e) => cb(e.payload)).then((un) => {
    if (cancelled) un();
    else off = un;
  });
  return () => {
    cancelled = true;
    off?.();
  };
}

/**
 * Set the panel window to one of its fixed sizes (PANEL_SIZE in rules/panel.ts). Called once per
 * mode change, never from a size observer: following the content made Windows loop.
 */
export async function setPanelWindowSize(size: { width: number; height: number }): Promise<void> {
  if (isTauri()) await invoke('panel_resize', { width: size.width, height: size.height });
}

/** × on the panel: hide it; the pill comes back after `minutes` (Rust timer, survives a sleeping webview). */
export async function hidePanelFor(minutes: number): Promise<void> {
  if (isTauri()) await invoke('hide_panel_for', { minutes });
}

/**
 * Open a route of the main app. On the desktop this shows the main window and navigates it; in
 * the browser it navigates this tab.
 */
export async function openInMain(hashPath: string): Promise<void> {
  if (isTauri()) await invoke('open_main', { path: hashPath });
  else location.hash = hashPath;
}

/** Break it up: the task's steps editor, in the main window. */
export function openStepsEditor(taskId: string): Promise<void> {
  return openInMain(`/tasks?task=${encodeURIComponent(taskId)}&steps=1`);
}

export async function showPanel(): Promise<void> {
  if (isTauri()) await invoke('show_panel');
}

/** A Windows toast. Returns false when it could not be shown (browser, or permission refused). */
export async function notify(title: string, body: string): Promise<boolean> {
  if (!isTauri()) return false;
  const n = await import('@tauri-apps/plugin-notification');
  let ok = await n.isPermissionGranted();
  if (!ok) ok = (await n.requestPermission()) === 'granted';
  if (ok) n.sendNotification({ title, body });
  return ok;
}

/** Start with Windows (on by default; Settings > Desktop can turn it off). */
export async function autostartEnabled(): Promise<boolean> {
  if (!isTauri()) return false;
  return (await import('@tauri-apps/plugin-autostart')).isEnabled();
}

export async function setAutostart(on: boolean): Promise<void> {
  if (!isTauri()) return;
  const a = await import('@tauri-apps/plugin-autostart');
  if (on) await a.enable();
  else await a.disable();
}
