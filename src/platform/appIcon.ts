// The phone's app icon: hands the plan from src/rules/appIcon.ts to Android (AppIconPlugin), which
// switches the launcher icon later, while the app is closed. The laptop and the web always show
// Ro's face (src-tauri/icons, public/favicon.png).
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { PlanEntry } from '../rules/appIcon';

interface AppIconNative {
  setPlan(o: { entries: PlanEntry[] }): Promise<void>;
}
const AppIcon = registerPlugin<AppIconNative>('AppIcon');

export const isAndroid = () => Capacitor.getPlatform() === 'android';

export async function sendIconPlan(entries: PlanEntry[]): Promise<void> {
  await AppIcon.setPlan({ entries });
}
