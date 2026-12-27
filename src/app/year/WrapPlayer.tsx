// The yearly wrap: full pictures, one number each. A tap on the right goes on, on the left goes back,
// holding stops it, × or Esc closes it. Nothing goes on by itself (docs/FEATURE-YEARLY-WRAP.md § 6).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/kit';
import { wrapOf, type CardWords } from '../../content/year';
import { kmOf, partOf, type WrapWish, type Year } from '../../rules/year';
import { barsOver } from '../../platform/systemBars';
import { ClockContext, useHeldClock } from '../../scenes/clock';
import { art, stillOf } from '../../scenes/pictures';
import { useReduceMotion } from '../../scenes/ScenePlayer';
import { useStillness } from '../../scenes/still';
import { Turn } from '../../scenes/Turn';
import { useWide } from '../../theme/useWide';
import { dropFilms, fetchAhead } from './films';
import { Keep, Poster } from './Keep';
import { needs, sceneOf, toneOf } from './scenes';
import { WrapPicture } from './WrapPicture';
import { LOOKS, WrapWords } from './WrapWords';
import css from './year.module.css';

/** Longer than this is holding, not a tap. */
const HOLD_MS = 220;
const SWIPE = 44;
const SEEN_MS = 900;
/** The words wait until the picture has come in (s). */
const WAIT = { cut: 0.1, fade: 0, slide: 0.24, back: 0.24, turn: 0.5 };
type How = keyof typeof WAIT;
interface Layer {
  /** Every time a card comes it is a new one: it plays again. */
  n: number;
  at: number;
  how: How;
}

interface Props {
  y: Year;
  /** Made-up numbers: it says so on every picture. */
  example?: boolean;
  /** The card he stopped at. */
  from?: string | null;
  onPlace?: (card: string) => void;
  onClose: () => void;
  wish?: WrapWish;
  onWish: (w: WrapWish) => void;
}
export function WrapPlayer({ y, example, from, onPlace, onClose, wish, onWish }: Props) {
  const wide = useWide();
  const less = useReduceMotion();
  const hidden = useStillness((s) => s.hidden);
  const cards = useMemo(() => wrapOf(y, wide ? 'Click' : 'Tap'), [y, wide]);
  const [layers, setLayers] = useState<Layer[]>(() => [{ n: 0, at: Math.max(0, cards.findIndex((c) => c.id === from)), how: 'cut' }]);
  const [down, setDown] = useState(false);
  const top = layers[layers.length - 1];
  const now = cards[Math.min(top.at, cards.length - 1)];
  const held = down || hidden;

  const go = useCallback(
    (by: 1 | -1) =>
      setLayers((ls) => {
        const l = ls[ls.length - 1];
        const at = l.at + by;
        if (at < 0 || at >= cards.length) return ls;
        const how: How = less ? 'fade' : by < 0 ? 'back' : partOf(cards[l.at].id) === partOf(cards[at].id) ? 'slide' : 'turn';
        return [l, { n: l.n + 1, at, how }];
      }),
    [cards, less],
  );
  const settled = (n: number) => setLayers((ls) => (ls[ls.length - 1].n === n ? ls.slice(-1) : ls));
  useEffect(() => onPlace?.(now.id), [now.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // The next picture is fetched while this one is on.
  useEffect(() => {
    const next = [cards[top.at], cards[top.at + 1]].filter(Boolean).map((c) => needs(c.id, y));
    fetchAhead(next.flatMap((n) => n.films), next.flatMap((n) => n.stills));
  }, [cards, top.at, y]);
  useEffect(() => {
    fetchAhead([], [art('ui/cardrive.webp'), art('ui/swing.webp')]);
    return dropFilms;
  }, []);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const onButton = (e.target as Element | null)?.closest?.('button, a');
      if (e.key === 'ArrowRight' || (!onButton && (e.key === ' ' || e.key === 'Enter'))) go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape') onClose();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    // Before the shortcuts of the app.
    window.addEventListener('keydown', on, true);
    return () => window.removeEventListener('keydown', on, true);
  }, [go, onClose]);

  // His answer is seen for a moment, then it goes on.
  const picked = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(picked.current), [top.n]);
  const pick = (w: WrapWish) => {
    onWish(w);
    clearTimeout(picked.current);
    picked.current = setTimeout(() => go(1), SEEN_MS);
  };

  /* ---- Fingers ---- */
  const press = useRef<{ x: number; y: number; long: boolean; timer: ReturnType<typeof setTimeout> } | null>(null);
  const start = (e: PointerEvent) => {
    if (e.button || !e.isPrimary || (e.target as Element).closest('button, a')) return;
    const p = { x: e.clientX, y: e.clientY, long: false, timer: setTimeout(() => { p.long = true; setDown(true); }, HOLD_MS) };
    press.current = p;
  };
  const end = (e: PointerEvent, tap: boolean) => {
    const p = press.current;
    if (!p || !e.isPrimary) return;
    press.current = null;
    clearTimeout(p.timer);
    setDown(false);
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
    if (!tap) return;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    else if (!p.long && Math.hypot(dx, dy) < 12) {
      const box = e.currentTarget.getBoundingClientRect();
      go(!wide && e.clientX - box.left < box.width / 3 ? -1 : 1);
    }
  };
  useEffect(() => () => clearTimeout(press.current?.timer), []);

  const root = useRef<HTMLDivElement>(null);
  const unit = useUnits(root, wide);
  const scene = sceneOf(now.id, y);
  const tone = toneOf(scene, y.world);
  // The strip above is dark on a light sky and light on a dark one.
  const paper = 'flat' in scene && scene.flat === 'paper';
  const dark = wide ? tone.ink !== LIGHT[y.world] && scene.light === 'day' && !tone.shade : paper || (scene.light === 'day' && !('film' in scene && scene.film === 'wr_hero'));
  useEffect(() => barsOver(dark ? 'day' : 'night'), [dark]);
  useEffect(() => () => barsOver(null), []);
  return (
    <div
      ref={root}
      className={cx(css.wrap, wide && css.wide)}
      data-preview={y.world}
      data-card={now.id}
      style={unit}
      onPointerDown={start}
      onPointerUp={(e) => end(e, true)}
      onPointerCancel={(e) => end(e, false)}
      onContextMenu={(e) => e.preventDefault()}
      role="region"
      aria-label={`Your year ${y.year}`}
    >
      {layers.map((l, i) => {
        const card = <Card key={l.n} w={cards[l.at]} y={y} how={l.how} held={held || i < layers.length - 1} wide={wide} unit={unit} still={less} wish={wish} onNext={() => go(1)} onWish={pick} />;
        if (i === 0 || l.how === 'cut') return <div key={l.n} className={cx(css.layer, layers.length > 1 && (layers[1].how === 'slide' ? css.outLeft : layers[1].how === 'back' && css.outRight))}>{card}</div>;
        if (l.how === 'turn') return <Turn key={l.n} theme={y.world} wide={wide} onEnd={() => settled(l.n)}>{card}</Turn>;
        return (
          <div key={l.n} className={cx(css.layer, l.how === 'slide' ? css.inRight : l.how === 'back' ? css.inLeft : css.fadeIn)} onAnimationEnd={(e) => e.target === e.currentTarget && settled(l.n)}>
            {card}
          </div>
        );
      })}
      <div className={cx(css.strip17, dark && css.onLight)} aria-hidden>
        {cards.map((c, i) => <i key={c.id} className={cx(i <= top.at && css.past)} />)}
      </div>
      {example && <p className={cx(css.example17, dark && css.onLight)}>Example</p>}
      <button className={cx(css.close, dark && css.onLight)} onClick={onClose} aria-label="Close">
        <span><Icon name="close" size={20} /></span>
      </button>
      {wide && (
        <div className={css.keys} style={{ color: tone.ink }}>
          <button onClick={() => go(-1)} aria-label="The picture before" disabled={top.at === 0}><Icon name="back" size={22} /></button>
          <button onClick={() => go(1)} aria-label="The next picture" disabled={top.at === cards.length - 1}><Icon name="forward" size={22} /></button>
          <span aria-hidden>or click</span>
        </div>
      )}
      <p className="sr-only" aria-live="polite">{now.all}</p>
      {!wide && (
        <div className="sr-only">
          <button onClick={() => go(-1)}>The picture before</button>
          <button onClick={() => go(1)}>The next picture</button>
        </div>
      )}
    </div>
  );
}
const LIGHT: Record<Year['world'], string> = { vice: '#fff2e4', skyline: '#f7f9fc', firstlight: '#fbf3de' };

interface CardProps {
  w: CardWords;
  y: Year;
  how: How;
  held: boolean;
  wide: boolean;
  unit: CSSProperties;
  still: boolean;
  wish: WrapWish | undefined;
  onNext: () => void;
  onWish: (w: WrapWish) => void;
}
function Card({ w, y, how, held, wide, unit, still, wish, onNext, onWish }: CardProps) {
  // First the picture comes in, then the numbers begin.
  const [waits, setWaits] = useState(!still);
  useEffect(() => {
    const id = setTimeout(() => setWaits(false), WAIT[how] * 1000);
    return () => clearTimeout(id);
  }, [how]);
  const stop = held || waits;
  const clock = useHeldClock(stop);
  const s = sceneOf(w.id, y);
  const tone = toneOf(s, y.world);
  const flat = 'flat' in s ? s.flat : null;
  const box = useRef<HTMLDivElement>(null);
  useShrink(box, unit);
  const look = w.id === 'keep' ? null : LOOKS[w.id];
  return (
    <ClockContext.Provider value={clock}>
      <div
        data-is={w.id}
        className={cx(css.page, flat && css[flat], stop && css.stops)}
        style={{ '--floor': tone.shade ?? tone.floor, '--ground': tone.floor, '--clear': `${tone.shade ?? tone.floor}00`, '--low': tone.shade && !wide ? (w.id === 'map' ? 470 : 414) : 900, color: tone.ink, '--ink': tone.ink, '--wall': flat === 'wall' ? `url(${stillOf('phone', y.world, 'night', 'pushups')})` : undefined } as CSSProperties}
      >
        <div className={css.pic}>
          {w.id === 'keep' ? wide && <Poster y={y} held={held} still={still} /> : <WrapPicture card={w.id} km={w.id === 'map' ? kmOf(y.steps) : undefined} y={y} held={held} still={still} />}
          <div className={css.shade} />
        </div>
        <div className={css.grain} />
        {look ? (
          <div ref={box} className={css.words} style={{ '--top': look.top } as CSSProperties} aria-hidden={!['open', 'next'].includes(w.id)}>
            <WrapWords w={w} y={y} still={still} onStart={onNext} wish={wish} onWish={onWish} />
          </div>
        ) : (
          <Keep y={y} held={held} still={still} wide={wide} />
        )}
      </div>
    </ClockContext.Provider>
  );
}

/** --s: one unit of the picture, --p: one unit of the words, --lift: how far a short screen pushes the picture up. */
function useUnits(root: React.RefObject<HTMLDivElement | null>, wide: boolean): CSSProperties {
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setSize((s) => (el.clientWidth && (s.w !== el.clientWidth || s.h !== el.clientHeight) ? { w: el.clientWidth, h: el.clientHeight } : s));
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [root]);
  return useMemo(() => {
    const { w, h } = size;
    if (wide) return { '--s': `${Math.min(h / 470, (w * 0.52) / 390)}px`, '--p': `${Math.max(0.72, Math.min(h / 900, w / 1440))}px`, '--lift': '0px' } as CSSProperties;
    // Wider than a phone: a column as tall as the screen.
    const s = (w <= 520 ? w : Math.min(w, (h * 390) / 780)) / 390;
    return { '--s': `${s}px`, '--p': `${s}px`, '--lift': `${Math.max(0, Math.min(64 * s, 844 * s - h))}px` } as CSSProperties;
  }, [size, wide]);
}
/** Words that don't fit get smaller, all of them alike. */
function useShrink(box: React.RefObject<HTMLDivElement | null>, unit: CSSProperties): void {
  useLayoutEffect(() => {
    const p = parseFloat((unit as Record<string, string>)['--p']);
    const fit = () => {
      const el = box.current;
      if (!el) return;
      let k = 1;
      el.style.setProperty('--p', `${p}px`);
      while (k > 0.6 && el.scrollHeight > el.clientHeight + 1) {
        k -= 0.04;
        el.style.setProperty('--p', `${p * k}px`);
      }
    };
    fit();
    void document.fonts?.ready.then(fit);
  }, [box, unit]);
}
