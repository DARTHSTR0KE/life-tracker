// The reasons as stones on the road, with his own numbers: Sunday's talk by night, the yearly wrap by
// day. The places, sizes and times are drawn ones (art/wrap/layers.json).
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import layers from '../../art/wrap/layers.json';
import { cx } from '../components/kit';
import type { Light } from '../rules/sun';
import type { SlipReason } from '../rules/slips';
import { useThemeStore } from '../theme/themeStore';
import type { ThemeId } from '../theme/vocabulary';
import { useClock } from './clock';
import { art, WORLD, type Device } from './pictures';
import { useReduceMotion } from './ScenePlayer';
import css from './scene.module.css';

export interface StonesOut {
  /** The biggest first; four of them have a place. */
  list: readonly { code: SlipReason; n: number }[];
  /** They fall and roll in, and each number counts up. Else they lie there already. */
  arrive?: boolean;
  onTap?: (code: SlipReason) => void;
}
const PLACES = layers.worlds.vice.stones;
const { arrive: ARRIVE, laptop: WIDE } = layers.stones;
const HOW = [css.drop, css.fromRight, css.fromLeft, css.drop];
/** How long a stone is on its way (s), and how long its number counts. */
const WAY = [0.3, 0.42, 0.42, 0.3];
const COUNT = 0.7;
/** The letters of a world are not equally big. */
const LETTERS: Record<ThemeId, number> = { vice: 1, skyline: 0.84, firstlight: 1.04 };
const FINGER = 44;

export function Stones({ device, aside, light, out }: { device: Device; aside?: boolean; light: Light; out: StonesOut }) {
  const theme = useThemeStore((s) => s.theme);
  const less = useReduceMotion();
  const box = useRef<SVGSVGElement>(null);
  const wide = device === 'laptop';
  const arrive = !!out.arrive && !less;
  const tap = useRef(out.onTap);
  tap.current = out.onTap;
  // The picture never catches a touch: a tap that no card and no button takes finds its stone.
  useEffect(() => {
    const on = (e: MouseEvent) => {
      if (!tap.current || (e.target as Element | null)?.closest?.('a, button, input, section')) return;
      const hit = [...(box.current?.querySelectorAll<SVGGElement>('[data-stone]') ?? [])]
        .map((g) => ({ code: g.dataset.stone as SlipReason, r: g.getBoundingClientRect() }))
        .map(({ code, r }) => ({ code, dx: Math.abs(e.clientX - (r.left + r.right) / 2) / Math.max(FINGER, r.width), dy: Math.abs(e.clientY - (r.top + r.bottom) / 2) / Math.max(FINGER, r.height) }))
        .filter((s) => s.dx <= 0.5 && s.dy <= 0.5)
        .sort((a, b) => a.dx + a.dy - b.dx - b.dy)[0];
      if (hit) tap.current(hit.code);
    };
    document.addEventListener('click', on);
    return () => document.removeEventListener('click', on);
  }, []);
  const stones = <StoneMarks list={out.list} theme={theme} light={light} arrive={arrive} />;
  return (
    <div className={cx(css.stage, css[device], css.over, aside && css.aside)} aria-hidden>
      <div className={cx(css.img, !wide && css.secrets)}>
        <svg ref={box} className={css.stones} viewBox={wide ? '0 0 1440 900' : '0 0 390 844'} preserveAspectRatio="xMidYMax slice">
          {wide ? <g transform={`scale(${WIDE.zoom}) translate(${WIDE.dx} ${WIDE.dy})`}>{stones}</g> : stones}
        </svg>
      </div>
    </div>
  );
}

/** The stones themselves, in the measures of a phone's picture. */
export function StoneMarks({ list, theme, light, arrive }: { list: StonesOut['list']; theme: ThemeId; light: Light; arrive: boolean }) {
  return list.slice(0, PLACES.length).map((s, i) => {
    const p = PLACES[i];
    return (
      <g key={s.code} data-stone={s.code} className={cx(css.stone, arrive && css.arrives, arrive && HOW[i])} style={{ '--at': `${ARRIVE[i]}s`, '--there': `${ARRIVE[i] + WAY[i]}s` } as CSSProperties}>
        <g>
          <image href={art(`wrap/${WORLD[theme]}/stone-${i + 1}-${s.code}-${light}.webp`)} x={p.x} y={p.y} width={p.w} height={p.h} />
          <text x={p.number.x} y={p.number.baseline} fontSize={p.number.size * LETTERS[theme]}>
            <Counting to={s.n} from={arrive ? ARRIVE[i] + WAY[i] : null} />
          </text>
        </g>
      </g>
    );
  });
}

const slower = (p: number) => 1 - (1 - p) ** 3;
/** From nothing up to his number, slower at the end. `from`: seconds until it begins; null: it stands there. */
export function Counting({ to, from, seconds = COUNT, first = 0, way = slower }: { to: number; from: number | null; seconds?: number; first?: number; /** How far it is (0 to 1) after which part of the time. */ way?: (p: number) => number }) {
  const [n, setN] = useState(from === null ? to : first);
  const clock = useClock();
  useEffect(() => {
    if (from === null) return setN(to);
    const start = clock.now() + from;
    let frame = 0;
    const step = () => {
      const p = Math.max(0, Math.min(1, (clock.now() - start) / seconds));
      setN(Math.round(first + (to - first) * way(p)));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to, from, seconds, first, way, clock]);
  return <>{n.toLocaleString('en-IN')}</>;
}
