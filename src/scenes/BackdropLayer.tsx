import { useEffect, useState, type CSSProperties } from 'react';
import type { Picture } from '../rules/scene';
import { useWide } from '../theme/useWide';
import { useBackdrop } from './backdrop';
import type { PictureName } from './pictures';
import { placeOf } from './place';
import { ScenePlayer } from './ScenePlayer';
import { SecretLayer } from './SecretLayer';
import { Stones } from './Stones';
import css from './scene.module.css';

function useWindowSize(): [number, number] {
  const [size, setSize] = useState<[number, number]>(() => [window.innerWidth, window.innerHeight]);
  useEffect(() => {
    const on = () => setSize([window.innerWidth, window.innerHeight]);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return size;
}

/** In these pictures the palms of Vice Nights stand behind the title. */
const PALMS: PictureName[] = ['date', 'coffee', 'walk', 'rest', 'steps'];

/** The one picture behind every screen of the app. */
export function BackdropLayer() {
  const b = useBackdrop();
  const wide = useWide();
  const [w, h] = useWindowSize();
  if (!b) return null;
  // Blurred there is no floor to stand on: it shows its top too, so nothing jumps from page to page.
  const at = wide ? placeOf(b.blur ? 0 : (b.cards ?? 0), w, h) : { down: 0, lift: 1 };
  return (
    <div style={{ '--cards': `${b.cards ?? 0}px`, '--from': `${b.from ?? 114.4}vw`, '--up': `${b.up ?? 34}px`, '--down': `${at.down}px`, '--lift': at.lift } as CSSProperties}>
      <ScenePlayer key={wide ? 'laptop' : 'phone'} device={wide ? 'laptop' : 'phone'} name={b.name} blur={b.blur} light={b.light} still={b.still} className={wide && b.aside ? css.aside : undefined} />
      {b.secrets && !b.blur && <SecretLayer picture={b.name as Picture} device={wide ? 'laptop' : 'phone'} out={b.secrets} />}
      {b.stones && !b.blur && <Stones device={wide ? 'laptop' : 'phone'} aside={wide && b.aside} light="night" out={b.stones} />}
      {!b.blur && PALMS.includes(b.name) && <div className={css.wash} />}
      {!b.blur && <div className={wide ? `${css.veil} ${css.high}` : css.veil} />}
    </div>
  );
}
