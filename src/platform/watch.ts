import { registerPlugin } from '@capacitor/core';
import { isAndroid } from './native';

/** What the phone knows of the watch (android/…/watch/WatchLink.kt). */
export interface WatchStatus {
  /** Its name, e.g. "Galaxy Watch6 Classic". Null: no watch with this phone. */
  watch: string | null;
  near: boolean;
  /** Our watch app is on it. */
  app: boolean;
  /** The face it has, e.g. "vicespecial", and whether that one is showing. */
  face: string | null;
  active: boolean;
  problem: string | null;
  /** The watch app is from before something new on the face. */
  old?: boolean;
  /** When plans last went out, in ms. 0: never. */
  sentAt: number;
}
/** What the watch says about a test. */
export interface WatchTested {
  answered: boolean;
  /** Notifications are allowed there. */
  may: boolean;
  /** A question may fill the screen. */
  full: boolean;
  /** Do not disturb or bedtime is on. */
  quiet: boolean;
  buzzed: boolean;
}
interface WatchPlugin {
  status(): Promise<WatchStatus>;
  test(): Promise<WatchTested>;
  send(): Promise<{ sent: boolean }>;
}
const Watch = registerPlugin<WatchPlugin>('Watch');

const NONE: WatchStatus = { watch: null, near: false, app: false, face: null, active: false, problem: null, sentAt: 0 };
export const watchStatus = async (): Promise<WatchStatus> => (isAndroid() ? Watch.status().catch(() => NONE) : NONE);
/** Plans and faces again, whatever the watch already has. False: it couldn't be reached. */
export const sendToWatch = async (): Promise<boolean> => (isAndroid() ? Watch.send().then((r) => r.sent, () => false) : false);
/** A test question, the way a real one goes. */
export const testWatch = async (): Promise<WatchTested> => {
  const none = { answered: false, may: false, full: false, quiet: false, buzzed: false };
  return isAndroid() ? Watch.test().catch(() => none) : none;
};
