import { registerPlugin } from '@capacitor/core';
import { isAndroid } from './native';

/** The phone's side of "it hears the laptop while its app is closed" (android/…/live/). */
export interface Hears {
  /** Firebase is in this build, and this phone has its address there. */
  set: boolean;
  /** When a message last came, in ms. 0: never. */
  heardAt: number;
}
interface LivePlugin {
  /** Makes the phone's own name and key, once. `hash`: of the key, which never leaves the phone otherwise. */
  setUp(o: { url: string; key: string }): Promise<{ id: string; hash: string; token: string | null }>;
  status(): Promise<Hears>;
  /** Changes made here that are not in his account yet: until then nothing older may come in over them. */
  unsent(o: { some: boolean }): Promise<void>;
  /** Signed out: it stops looking, and forgets its name and key. */
  forget(): Promise<void>;
}
const Live = registerPlugin<LivePlugin>('Live');

export const setUpLive = async (url: string, key: string) => (isAndroid() ? Live.setUp({ url, key }).catch(() => null) : null);
export const liveStatus = async (): Promise<Hears> => (isAndroid() ? Live.status().catch(() => ({ set: false, heardAt: 0 })) : { set: false, heardAt: 0 });
export const liveUnsent = async (some: boolean): Promise<void> => void (isAndroid() && (await Live.unsent({ some }).catch(() => undefined)));
export const forgetLive = async (): Promise<void> => void (isAndroid() && (await Live.forget().catch(() => undefined)));
