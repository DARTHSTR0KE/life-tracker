import { popupPrefs, type PopupPrefs } from '../rules/popup';
import { sharedStore } from './shared';

/** How big the pop-up is, whether it goes see-through, its keys (rules/popup.ts). Only on this laptop. */
export const [usePopup, setPopup] = sharedStore<PopupPrefs>('lt-popup', popupPrefs);
/** What Windows said to it: whether it can be left out of a shared screen, and which keys another program has. */
export const [usePopupCan, setPopupCan] = sharedStore<{ private: boolean; taken: string[] }>('lt-popup-can', (x) => {
  const c = (x ?? {}) as { private?: boolean; taken?: string[] };
  return { private: c.private !== false, taken: Array.isArray(c.taken) ? c.taken : [] };
});
