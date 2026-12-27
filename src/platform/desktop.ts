import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWebview } from '@tauri-apps/api/webview';
import { getCurrentWindow } from '@tauri-apps/api/window';

/**
 * Adapter for the Windows app (Tauri v2, src-tauri/). Everything here is a no-op, or falls back to
 * the browser, when the app runs in a normal browser (Vercel preview, phone), so screens can call
 * it freely. Window work (sizes, hiding, showing) is done by Rust commands in src-tauri/src/lib.rs.
 */

/** Events sent by the Rust side (tray, global shortcut, timers) to the web windows. */
export type DesktopEvent =
  | 'panel:capture' // Ctrl+Shift+Space: show the pop-up with the field to jot something down
  | 'panel:pill' // the pop-up came back after × (30 min): show it as a strip
  | 'panel:open' // tray "Show panel", or the button in Settings: all of it
  | 'panel:shown' // the pop-up is on the screen again
  | 'panel:hidden' // it isn't: ×, or it is small and the app itself is in front
  | 'nudges:pause' // tray "Pause nudges 1 h"
  | 'main:navigate'; // open a route in the main window (payload: hash path)

export function isDesktop(): boolean {
  return isTauri();
}

/** "Bigger words": everything in this window so much bigger. The pop-up's window grows with it (usePanelWindow.tsx). */
export const BIGGER = 1.15;
export async function zoomWindow(by: number): Promise<void> {
  if (isTauri()) await getCurrentWebview().setZoom(by).catch(() => undefined);
}

/** The colours of the main window's title bar. The first call also shows the window (src-tauri/src/lib.rs). */
export async function setTitleBar(bar: { bg: string; ink: string; night: boolean }): Promise<void> {
  if (isTauri() && !isPanelWindow()) await invoke('title_bar', { ...bar }).catch(() => undefined);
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
 * Make the pop-up's window as big as what it shows (panelBox in rules/panel.ts). Called once per
 * change, never from a size observer: following the content made Windows loop. True when what belongs
 * above the strip has room there. `small`: it hides while the app itself is in front.
 */
export async function setPanelWindowSize(box: { width: number; height: number; above: number }, small: boolean): Promise<boolean> {
  return isTauri() ? invoke<boolean>('panel_resize', { ...box, small }) : box.above > 0;
}

/**
 * Drag the frameless pop-up by its picture, the strip or a card. Pressing alone does nothing, so taps
 * and the buttons keep working (also on something with `data-drag`, which can be tapped and dragged);
 * once the pointer moves a few px with the button held, Windows takes over the move. We call the window API ourselves rather than
 * rely on `data-tauri-drag-region`, which did not move the unfocused, always-on-top panel. The
 * position is remembered by the Rust side (window-state plugin, saved after each move).
 */
export function startPanelDrag(e: { button: number; clientX: number; clientY: number; target: EventTarget | null }): void {
  if (!isTauri() || e.button !== 0) return;
  if (e.target instanceof Element && e.target.closest('button:not([data-drag]), input, textarea, a, [role="checkbox"]')) return;
  const x0 = e.clientX;
  const y0 = e.clientY;
  const stop = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', stop);
    window.removeEventListener('pointercancel', stop);
  };
  const move = (m: PointerEvent) => {
    if (Math.abs(m.clientX - x0) + Math.abs(m.clientY - y0) < 4) return;
    stop();
    void getCurrentWindow().startDragging().catch(() => {});
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);
}

/** × on the pop-up: hide it; the strip comes back after `minutes` (Rust timer, survives a sleeping webview). */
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
