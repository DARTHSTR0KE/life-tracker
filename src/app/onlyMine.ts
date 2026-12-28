// Turning "Only my own things" on and off, from Settings, by holding Plans, and from the search.
import { hideFor, isHidden } from '../data/onlyMine';
import { now } from '../data/base';
import type { OnlyMine } from '../rules/onlyMine';
import { untilWords } from '../rules/onlyMine';
import { useFeedback } from './feedback';

/** A small buzz: it works with a finger on the phone, elsewhere nothing happens. */
const buzz = () => void navigator.vibrate?.(30);

/** For so long; or, when it is on, off again. */
export async function switchOnlyMine(mode: OnlyMine = isHidden() ? 'off' : 'hour'): Promise<void> {
  const until = await hideFor(mode);
  buzz();
  useFeedback.getState().say(until === null ? 'Everything is back' : `Only your own things, ${untilWords(until, now().getTime())}`);
}
