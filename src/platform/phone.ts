import { registerPlugin } from '@capacitor/core';
import type { PhoneReach } from '../rules/reach';
import { isAndroid } from './native';

interface PhonePlugin {
  addWidget(o: { kind: PinWidget }): Promise<{ asked: boolean }>;
  openAppSettings(): Promise<void>;
  background(): Promise<{ free: boolean; blocked: boolean }>;
  openBackground(): Promise<void>;
  reach(): Promise<PhoneReach>;
  openReach(o: { what: ReachPlace }): Promise<void>;
  /** Android's own "save as". saved: he picked a place and the file is there. */
  saveFile(o: { name: string; text: string }): Promise<{ saved: boolean }>;
  /** A PNG into the phone's gallery, under Pictures. */
  savePicture(o: { name: string; data: string }): Promise<{ saved: boolean }>;
  version(): Promise<{ version: string; android: string; model: string }>;
}
/** Where Android (or Samsung) keeps the switch. app: its page for this app. */
export type ReachPlace = 'app' | 'exact' | 'live' | 'samsung';
export type PinWidget = 'now' | 'plan' | 'habits' | 'note';
const Phone = registerPlugin<PhonePlugin>('Phone');

/** Asks Android to put a widget on the home screen. False: this home screen can't be asked. */
export async function addWidget(kind: PinWidget): Promise<boolean> {
  if (!isAndroid()) return false;
  return Phone.addWidget({ kind }).then((r) => r.asked, () => false);
}
export async function openAppSettings(): Promise<void> {
  if (isAndroid()) await Phone.openAppSettings().catch(() => {});
}
/** May the app work while it is closed? free: Android never stops it. blocked: nothing comes in at all. Null: can't say. */
export async function backgroundState(): Promise<{ free: boolean; blocked: boolean } | null> {
  return isAndroid() ? Phone.background().then(({ free, blocked }) => ({ free, blocked }), () => null) : null;
}
/** Android's own question, or its page for the app. */
export async function openBackground(): Promise<void> {
  if (isAndroid()) await Phone.openBackground().catch(() => {});
}
/** What stands between a reminder and him on this phone. Null: not on the phone. */
export async function phoneReach(): Promise<PhoneReach | null> {
  return isAndroid() ? Phone.reach().then(({ notes, exact, free, samsung, live }) => ({ notes, exact, free, samsung, live: live ?? null }), () => null) : null;
}
export async function openReach(what: ReachPlace): Promise<void> {
  if (isAndroid()) await Phone.openReach({ what }).catch(() => {});
}
export async function phoneVersion(): Promise<{ version: string; android: string; model: string } | null> {
  return isAndroid() ? Phone.version().catch(() => null) : null;
}
/** Android's own "save as" page. False: he went back, or it could not be written. */
export async function savePhoneFile(name: string, text: string): Promise<boolean> {
  return Phone.saveFile({ name, text }).then((r) => r.saved, () => false);
}
/** `data`: a PNG in base64. False: it could not be written. */
export async function savePhonePicture(name: string, data: string): Promise<boolean> {
  return Phone.savePicture({ name, data }).then((r) => r.saved, () => false);
}
