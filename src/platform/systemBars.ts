// The clock and the battery at the top of the phone, and its bar at the bottom: dark over a light
// picture, light over a dark one. Without this they follow the phone's own dark mode, and the app
// follows the sun.
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import type { Light } from '../rules/sun';
import { isAndroid } from './native';

let page: Light = 'day';
let over: Light | null = null;

function paint(): void {
  if (!isAndroid()) return;
  void SystemBars.setStyle({ style: (over ?? page) === 'day' ? SystemBarsStyle.Light : SystemBarsStyle.Dark }).catch(() => {});
}
/** The light of the app. */
export function barsOn(light: Light): void {
  page = light;
  paint();
}
/** Something that lies over the whole app and has its own light (the yearly wrap); null when it closes. */
export function barsOver(light: Light | null): void {
  over = light;
  paint();
}
