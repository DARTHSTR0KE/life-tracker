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
  /** Why it would not buzz now (src/content/watchWords.ts). Null: it would. */
  quiet?: string | null;
  /** When plans last went out, in ms. 0: never. */
  sentAt: number;
}
/** One that was due: when, what, why the watch could not (null: it buzzed), and whether the phone rang. */
export interface LastBuzz {
  at: number;
  name: string;
  why: string | null;
  phone: boolean;
}
interface WatchPlugin {
  status(o: { look: boolean }): Promise<WatchStatus>;
  test(o: { both: boolean }): Promise<{ why: string | null }>;
  last(): Promise<{ list: LastBuzz[] }>;
  send(): Promise<{ sent: boolean }>;
}
const Watch = registerPlugin<WatchPlugin>('Watch');

const NONE: WatchStatus = { watch: null, near: false, app: false, face: null, active: false, problem: null, sentAt: 0 };
/** look: ask the watch itself, which may take a few seconds. */
export const watchStatus = async (look = false): Promise<WatchStatus> => (isAndroid() ? Watch.status({ look }).catch(() => NONE) : NONE);
/** Plans and faces again, whatever the watch already has. False: it couldn't be reached. */
export const sendToWatch = async (): Promise<boolean> => (isAndroid() ? Watch.send().then((r) => r.sent, () => false) : false);
/** A test, the way a real one goes; why it did not buzz, or null. Then the phone rings, and with `both` it always does. */
export const testWatch = async (both = false): Promise<string | null> => (isAndroid() ? Watch.test({ both }).then((r) => r.why ?? null, () => 'none') : 'none');
/** The last five, newest first. Kept on the phone only. */
export const lastBuzzes = async (): Promise<LastBuzz[]> => (isAndroid() ? Watch.last().then((r) => r.list, () => []) : []);
