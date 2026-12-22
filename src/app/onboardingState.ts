import { create } from 'zustand';

const KEY = 'lt-onboarded';
/** Set once the Android first-run permissions were asked (by onboarding or the pop-ups). */
export const FIRST_RUN_KEY = 'lt-android-permissions-asked';

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return true;
  }
}
function write(k: string) {
  try {
    localStorage.setItem(k, '1');
  } catch {
    /* fine */
  }
}

/**
 * Whether first-run onboarding is out of the way on this device. Onboarding asks for reminders
 * and Health Connect itself, so the first-run pop-ups (useFirstRunPermissions) wait for it:
 * - finished or skipped: onboarding had its chance to ask, so no pop-ups afterwards;
 * - never shown because you already have data (an update, or sync on sign-in): the pop-ups ask.
 */
export const useOnboarding = create<{ done: boolean; finish: () => void; skipBecauseOfData: () => void }>()((set) => ({
  done: read(),
  finish: () => {
    write(KEY);
    write(FIRST_RUN_KEY);
    set({ done: true });
  },
  skipBecauseOfData: () => {
    write(KEY);
    set({ done: true });
  },
}));
