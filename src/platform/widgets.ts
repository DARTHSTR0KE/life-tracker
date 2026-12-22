import { registerPlugin } from '@capacitor/core';
import type { WidgetSnapshot } from '../rules/widgets';
import { isAndroid } from './native';

/**
 * The home-screen widgets (Phase 5, android/app/src/main/java/com/lifetracker/app/widgets/).
 * The app hands them one snapshot; taps on their Done buttons wait in a queue until the app
 * applies them (src/data/widgetActions.ts). No-ops outside the Android app.
 */
interface WidgetBridgePlugin {
  /** Store the snapshot and redraw every widget. */
  saveSnapshot(options: { json: string }): Promise<void>;
  /** Taps waiting to be applied. */
  pendingActions(): Promise<{ actions: unknown[] }>;
  /** Forget the taps that were applied (or no longer apply). */
  clearActions(options: { ids: string[] }): Promise<void>;
}

const WidgetBridge = registerPlugin<WidgetBridgePlugin>('WidgetBridge');

export async function saveWidgetSnapshot(s: WidgetSnapshot): Promise<void> {
  if (!isAndroid()) return;
  await WidgetBridge.saveSnapshot({ json: JSON.stringify(s) }).catch(() => undefined);
}

export async function pendingWidgetActions(): Promise<unknown[]> {
  if (!isAndroid()) return [];
  try {
    return (await WidgetBridge.pendingActions()).actions ?? [];
  } catch {
    return [];
  }
}

export async function clearWidgetActions(ids: string[]): Promise<void> {
  if (!isAndroid() || ids.length === 0) return;
  await WidgetBridge.clearActions({ ids }).catch(() => undefined);
}
