// Why the watch stayed silent, in words. The codes: WatchModel.kt. The phone's own notifications
// say the same (Notes.kt `because`); a test keeps the two together.

/** none: no word from it in 20 seconds. far: it isn't near. */
export type WatchWhy = 'off' | 'charging' | 'bedtime' | 'theatre' | 'dnd' | 'far' | 'none';

/** The second line of the phone's note. */
export const BECAUSE: Record<WatchWhy, string> = {
  off: 'Your watch may not show notifications.',
  charging: 'Your watch is charging.',
  bedtime: 'Your watch is in Bedtime mode.',
  theatre: 'Your watch is in Theatre mode.',
  dnd: 'Your watch is on Do not disturb.',
  far: 'Your watch is out of reach.',
  none: 'Your watch didn’t answer.',
};
/** What to do about it. */
export const THEN: Record<WatchWhy, string> = {
  off: 'On the watch: Settings, Apps, Life Tracker, Notifications.',
  charging: 'It buzzes again when you wear it.',
  bedtime: 'Swipe down on the watch and switch Bedtime mode off.',
  theatre: 'Swipe down on the watch and switch Theatre mode off.',
  dnd: 'Swipe down on the watch and switch Do not disturb off.',
  far: 'Bring it closer, or open Galaxy Wearable.',
  none: 'Open Life Tracker on the watch once, then try again.',
};
/** One that is newer than this app: as if it had not answered. */
export const whyOf = (w: string | null): WatchWhy | null => (w === null ? null : w in BECAUSE ? (w as WatchWhy) : 'none');
/** "the watch was charging", for what has been. */
export const wasSo = (w: WatchWhy): string => BECAUSE[w].replace(/^Your/, 'the').replace(' is ', ' was ').replace(' may not ', ' could not ').replace(/\.$/, '');
