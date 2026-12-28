import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { useSyncExternalStore } from 'react';
import { getCurrentWebview } from '@tauri-apps/api/webview';

/**
 * Adapter for the Windows app (Tauri v2, src-tauri/). Everything here is a no-op, or falls back to
 * the browser, when the app runs in a normal browser (Vercel preview, phone), so screens can call
 * it freely. Window work (sizes, hiding, showing) is done by Rust commands in src-tauri/src/lib.rs.
 */

/** Events sent by the Rust side (tray, global shortcut, timers) to the web windows. */
export type DesktopEvent =
  | 'panel:capture' // his key to add something: show the pop-up with the field for it
  | 'panel:placed' // it stands at another corner (payload: at the right, at the bottom)
  | 'app:front' // the app's own window came to the front or left it (payload: true or false)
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

/** The corner of the screen the pop-up belongs to: it opens away from it. */
export interface Corner { right: boolean; bottom: boolean }
const corner = ([right, bottom]: [boolean, boolean]): Corner => ({ right, bottom });

/**
 * Make the pop-up's window as big as what it shows. Called once per change, never from a size
 * observer: following the content made Windows loop. `small`: it hides while the app itself is in front.
 */
export async function setPanelWindowSize(box: { width: number; height: number }, small: boolean): Promise<Corner> {
  return corner(isTauri() ? await invoke<[boolean, boolean]>('panel_resize', { ...box, small }) : [true, false]);
}
export const onPlaced = (cb: (c: Corner) => void): (() => void) => onDesktopEvent<[boolean, boolean]>('panel:placed', (c) => cb(corner(c)));

/** He holds the pop-up: nothing comes up on it meanwhile. */
let pulled = 0;
export const isPulled = (): boolean => pulled > 0 && Date.now() - pulled < 60_000;
if (typeof window !== 'undefined') onDesktopEvent('panel:placed', () => (pulled = 0));

/**
 * Drag the frameless pop-up by its picture, the strip or a card. Pressing alone does nothing, so taps
 * and the buttons keep working (also on something with `data-drag`, which can be tapped and dragged);
 * once the pointer moves a few px with the button held, the Rust side takes over the move, and puts it
 * at the edge when he lets go close to one.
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
    pulled = Date.now();
    void invoke('panel_drag').catch(() => (pulled = 0));
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);
}

/** Hide the pop-up until then (Rust timer, survives a sleeping webview). */
export async function hidePanel(till: number): Promise<void> {
  if (isTauri()) await invoke('hide_panel', { till });
}
/** How long he has neither typed nor clicked anywhere, in ms: only the time, never what. */
export const idleMs = async (): Promise<number> => (isTauri() ? invoke<number>('idle_ms').catch(() => Infinity) : Infinity);
/** Is the mouse close to the pop-up? */
export const panelNear = async (): Promise<boolean> => (isTauri() ? invoke<boolean>('panel_near').catch(() => true) : false);
/** "Not seen when I share my screen". False: this Windows can't. */
export const panelPrivate = async (on: boolean): Promise<boolean> => (isTauri() ? invoke<boolean>('panel_private', { on }).catch(() => false) : false);
/** The pop-up has the keyboard only while he writes in it. */
export const panelKeyboard = async (on: boolean): Promise<void> => void (isTauri() && (await invoke('panel_keyboard', { on }).catch(() => undefined)));
/** His two keys. Answers those that don't work, because another program has them. */
export const setKeys = async (add: string | null, show: string | null): Promise<string[]> => (isTauri() ? invoke<string[]>('set_keys', { add, show }).catch(() => []) : []);

/* Is the app's own window in front? In a browser each page is on its own: the app is, the pop-up's page isn't. */
let front = !isTauri() && !(typeof location !== 'undefined' && location.hash.startsWith('#/panel'));
const told = new Set<() => void>();
const setFront = (is: boolean) => {
  if (is === front) return;
  front = is;
  told.forEach((f) => f());
};
if (isTauri()) {
  void invoke<boolean>('app_front').then(setFront, () => undefined);
  onDesktopEvent<boolean>('app:front', setFront);
}
const onFront = (f: () => void) => (told.add(f), () => void told.delete(f));
export const useFront = (): boolean => useSyncExternalStore(onFront, () => front);

/**
 * Open a route of the main app. On the desktop this shows the main window and navigates it; in
 * the browser it navigates this tab. Without a route the window comes as he left it.
 */
export async function openInMain(hashPath?: string): Promise<void> {
  if (isTauri()) await invoke('open_main', { path: hashPath ?? null });
  else location.hash = hashPath ?? '/';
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
