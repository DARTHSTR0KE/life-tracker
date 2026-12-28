// Which picture is behind the screen now. Each screen says it; one player at the bottom of the app
// shows it, so going to another screen fades from one picture to the next.
import { useLayoutEffect, useRef } from 'react';
import { create } from 'zustand';
import { useHidden } from '../data/onlyMine';
import { soloOf } from '../rules/onlyMine';
import type { Light } from '../rules/sun';
import { litAs, type PictureName } from './pictures';
import type { SecretsOut } from './SecretLayer';
import type { StonesOut } from './Stones';

export interface Backdrop {
  name: PictureName;
  /** Lists and settings: only a soft colour behind the cards. */
  blur?: boolean;
  /** How much room the cards need, in px: on a short screen the picture moves up a little. */
  cards?: number;
  /** Phone: where the cards begin in the drawing, in per cent of the width. Today's: 114.4. */
  from?: number;
  /** How far it may move up (px). */
  up?: number;
  /** Laptop: a card stands at the right, so on a small window he moves a little to the left. */
  aside?: boolean;
  light?: Light;
  still?: boolean;
  /** The little secrets that are out in it. */
  secrets?: SecretsOut | null;
  /** The stones of a week, on the road. */
  stones?: StonesOut | null;
}
const useBackdrops = create<{ all: (Backdrop & { key: object })[]; last: Backdrop | null }>()(() => ({ all: [], last: null }));

/** The picture of this screen, as long as it is open. What opened last wins; null: say nothing. */
export function usePicture(name: PictureName | null, { blur, cards, from, up, aside, light, still, secrets, stones }: Omit<Backdrop, 'name'> = {}): void {
  const key = useRef({}).current;
  useLayoutEffect(() => {
    if (!name) return;
    const mine = { key, name, blur, cards, from, up, aside, light, still, secrets, stones };
    useBackdrops.setState((s) => ({ all: s.all.some((b) => b.key === key) ? s.all.map((b) => (b.key === key ? mine : b)) : [...s.all, mine], last: mine }));
  }, [key, name, blur, cards, from, up, aside, light, still, secrets, stones]);
  useLayoutEffect(() => () => useBackdrops.setState((s) => ({ all: s.all.filter((b) => b.key !== key) })), [key, name === null]);
}
/** Between two screens the last one stays. */
/** The light of the page: a picture that exists only by night (a cinema, the stones) makes it night. */
export function usePageLight(light: Light): Light {
  const b = useBackdrop();
  return b && !b.blur ? litAs(b.name, b.light ?? light) : light;
}
export function useBackdrop(): Backdrop | null {
  const b = useBackdrops((s) => s.all.at(-1) ?? s.last);
  // While only his own things show: only him in it, also in one that stayed from before.
  return useHidden() && b ? { ...b, name: soloOf(b.name) } : b;
}
