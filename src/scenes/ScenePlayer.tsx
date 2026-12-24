// The picture behind everything, still or moving, and the turn to the next one
// (docs/DESIGN.md "Playing the pictures").
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { create } from 'zustand';
import { cx } from '../components/kit';
import type { Light } from '../rules/sun';
import { useSettings } from '../data/hooks';
import { useLight } from '../theme/light';
import { useThemeStore } from '../theme/themeStore';
import type { ThemeId } from '../theme/vocabulary';
import { floorOf } from './floor';
import { aboutPicture, filmOf, stillOf, type Device, type PictureName } from './pictures';
import { useStillness } from './still';
import { Turn } from './Turn';
import css from './scene.module.css';

interface Props {
  name: PictureName;
  device?: Device;
  /** Lists and settings: the picture is only a colour behind them, blurred and still. */
  blur?: boolean;
  /** This picture stands still whatever happens (small pictures). */
  still?: boolean;
  /** Not the light of now. */
  light?: Light;
  theme?: ThemeId;
  /** The film runs once and stays on its last frame (the wrap's map). */
  once?: boolean;
  className?: string;
}

/** Done was pressed: if the picture changes now, it turns in the way of this world. */
const useTurning = create<{ until: number }>()(() => ({ until: 0 }));
export const turnNext = (): void => useTurning.setState({ until: Date.now() + 1500 });

interface Layer {
  key: string;
  name: PictureName;
  theme: ThemeId;
  light: Light;
  how: 'cut' | 'fade' | 'turn';
}

export function useReduceMotion(): boolean {
  const own = useSettings().reduceMotion;
  const [system, setSystem] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setSystem(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return own || system;
}

export function ScenePlayer({ name, device = 'phone', blur, still, light, theme, once, className }: Props) {
  const lightNow = useLight();
  const own = useThemeStore((s) => s.theme);
  const less = useReduceMotion();
  const want = { name, theme: theme ?? own, light: light ?? lightNow };
  const key = `${want.theme}/${want.light}/${want.name}`;
  const [layers, setLayers] = useState<Layer[]>([{ ...want, key, how: 'cut' }]);
  const top = layers[layers.length - 1];
  if (top.key !== key) {
    const turn = !less && top.theme === want.theme && top.light === want.light && Date.now() < useTurning.getState().until;
    setLayers([top, { ...want, key, how: turn ? 'turn' : 'fade' }]);
  }
  const settled = (k: string) => setLayers((ls) => (ls[ls.length - 1].key === k ? ls.slice(-1) : ls));
  return (
    <div className={cx(css.stage, css[device], blur && css.blur, className)} aria-hidden data-picture={name}>
      {layers.map((l, i) => {
        const pic = <Moving key={l.key} layer={l} device={device} still={!!still || !!blur || less || i < layers.length - 1} once={once} />;
        return i === 0 || l.how === 'cut' ? pic : l.how === 'turn' ? (
          <Turn key={l.key} theme={l.theme} wide={device === 'laptop'} onEnd={() => settled(l.key)}>{pic}</Turn>
        ) : (
          <div key={l.key} className={css.fade} onAnimationEnd={() => settled(l.key)}>{pic}</div>
        );
      })}
    </div>
  );
}

/** Only one film plays at a time: the one that was asked for last. */
let playing: { stop: () => void } | null = null;

function Moving({ layer, device, still, once }: { layer: Layer; device: Device; still: boolean; once?: boolean }) {
  const { name, theme, light } = layer;
  const src = stillOf(device, theme, light, name);
  const film = filmOf(device, theme, light, name);
  const video = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);
  const moves = useThemeStore((s) => s.moves);
  const { idle, hidden, saving, covers } = useStillness();
  const floor = useFloor(src, device);

  const off = still || !moves || !film;
  const freeze = hidden || covers > 0;
  const rest = idle || saving;

  // The film is fetched as a whole, so it can start at any frame wherever the app runs.
  const [url, setUrl] = useState<string | null>(null);
  const wanted = !off && !rest;
  useEffect(() => {
    if (!wanted || url || !film) return;
    const stop = new AbortController();
    let made = '';
    fetch(film, { signal: stop.signal })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((b) => setUrl((made = URL.createObjectURL(new Blob([b], { type: 'video/webm' })))))
      .catch(() => {}); // The still picture is enough.
    return () => {
      if (!made) stop.abort();
    };
  }, [wanted, film, url]);
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  const { stillAt } = aboutPicture(name);
  useEffect(() => {
    const v = video.current;
    if (!v || !url) return;
    let gone = false;
    let frame = 0;
    const show = () => !gone && setShown(true);
    if (off) {
      v.pause();
      setShown(false);
    } else if (freeze) v.pause();
    else if (!rest) {
      playing?.stop();
      const me = { stop: () => { v.pause(); setShown(false); } };
      playing = me;
      const go = () => void v.play().then(() => (v.requestVideoFrameCallback ? v.requestVideoFrameCallback(show) : show()), () => {});
      if (shown) go();
      else {
        v.addEventListener('seeked', go, { once: true });
        v.currentTime = once ? 0 : stillAt;
      }
      return () => {
        gone = true;
        v.removeEventListener('seeked', go);
        if (playing === me) playing = null;
      };
    } else if (shown && !v.paused) {
      // On to the frame of the still picture, and stop there.
      let before = v.currentTime;
      const look = () => {
        const t = v.currentTime;
        if ((before <= stillAt && t >= stillAt) || (t < before && t >= stillAt) || v.ended) {
          v.pause();
          setShown(false);
        } else {
          before = t;
          frame = requestAnimationFrame(look);
        }
      };
      frame = requestAnimationFrame(look);
    } else if (shown) setShown(false);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, off, freeze, rest]);

  // While it moves, the cards are nearly solid instead of blurred glass.
  useEffect(() => {
    if (!shown) return;
    document.documentElement.dataset.moving = device;
    return () => void delete document.documentElement.dataset.moving;
  }, [shown, device]);

  return (
    <div className={css.pic} style={{ backgroundColor: floor } as CSSProperties}>
      <img className={css.img} src={src} alt="" decoding="async" draggable={false} />
      {url && <video ref={video} className={cx(css.img, css.film, shown && css.on)} src={url} muted playsInline loop={!once} preload="auto" disablePictureInPicture tabIndex={-1} />}
      <div className={css.grain} />
    </div>
  );
}

/** The colour of the floor, for screens that are longer than the picture. */
function useFloor(src: string, device: Device): string | undefined {
  const [colour, setColour] = useState<string>();
  useLayoutEffect(() => {
    if (device !== 'phone') return;
    let gone = false;
    void floorOf(src).then((c) => !gone && setColour(c));
    return () => {
      gone = true;
    };
  }, [src, device]);
  return colour;
}

