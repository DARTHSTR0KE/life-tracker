// The picture of a card, with his own numbers in it: lit windows, stones, books, days on the wall. Everything
// is placed in the units of a phone's picture, 390 wide (art/wrap/layers.json).
import { useRef, type CSSProperties, type ReactNode } from 'react';
import layers from '../../../art/wrap/layers.json';
import { cx } from '../../components/kit';
import { count } from '../../rules/words';
import type { WrapCard, Year } from '../../rules/year';
import { KINDS } from '../../content/year';
import { useFrames } from '../../scenes/clock';
import { WORLD } from '../../scenes/pictures';
import { StoneMarks } from '../../scenes/Stones';
import { filmOut, onWall, ownFile, ROCKS, sceneOf } from './scenes';
import { WrapFilm } from './WrapFilm';
import css from './year.module.css';

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const at = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: `calc(${x} * var(--s))`, top: `calc(${y} * var(--s))`, width: `calc(${w} * var(--s))`, height: `calc(${h} * var(--s))` });

interface Props {
  y: Year;
  held: boolean;
  /** Reduce motion: everything stands where it ends. */
  still: boolean;
}

export function WrapPicture({ card, km, ...p }: Props & { card: WrapCard; km?: number }) {
  const s = sceneOf(card, p.y);
  const w = p.y.world;
  if (card === 'world' && p.y.worlds.length > 1) return <Strips {...p} />;
  if (card === 'out') return <Wall {...p} />;
  if ('flat' in s) return null;
  if ('film' in s) return <WrapFilm out={filmOut(s.film, s.light, w, s.once, km)} held={p.held} still={p.still} />;
  if (s.own === 'lights') return <Lights {...p} />;
  if (s.own === 'books') return <Books {...p} />;
  return (
    <>
      <WrapFilm out={ROCKS(w)} held={p.held} still={p.still} />
      <Marks>
        <StoneMarks list={p.y.slips.stones} theme={w} light="day" arrive={!p.still} />
      </Marks>
    </>
  );
}
const Marks = ({ children }: { children: ReactNode }) => (
  <svg className={css.marks} viewBox="0 0 390 844">
    {children}
  </svg>
);

/* ---- Every day is a window ---- */
const { window: PANE, firstX, stepX, floorY, colours } = layers.lights;
const LIT_S = 3.7;
/** So many windows are on their way at a time, and the newest ones glow a little. */
const FADE = 14;
const GLOW = 10;
function Lights({ y, still }: Props) {
  const box = useRef<HTMLCanvasElement>(null);
  const panes = y.lit.flatMap((ds, m) => ds.map((d) => ({ x: firstX + stepX * (d - 1), y: floorY[m], colour: colours[(m * 31 + d) % colours.length] })));
  useFrames((t) => {
    const c = box.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const w = Math.round(c.clientWidth * Math.min(3, window.devicePixelRatio || 1));
    if (c.width !== w) {
      c.width = w;
      c.height = Math.round((w * 470) / 390);
    }
    g.setTransform(w / 390, 0, 0, w / 390, 0, 0);
    g.clearRect(0, 0, 390, 470);
    const on = smooth(t / LIT_S) * (panes.length + FADE);
    for (let i = 0; i < panes.length && i < on; i++) {
      const p = panes[i];
      const a = clamp((on - i) / FADE);
      if (t < LIT_S && on - i < GLOW + FADE) {
        g.globalAlpha = 0.28 * a * clamp((GLOW + FADE - (on - i)) / GLOW);
        g.fillStyle = p.colour;
        g.fillRect(p.x - 2.5, p.y - 2.5, PANE.w + 5, PANE.h + 5);
      }
      g.globalAlpha = a;
      g.fillStyle = p.colour;
      g.fillRect(p.x, p.y, PANE.w, PANE.h);
    }
  }, LIT_S, still);
  const f = layers.worlds[WORLD[y.world] as keyof typeof layers.worlds].front;
  return (
    <>
      <img className={css.whole} src={ownFile(y.world, 'lights.webp')} alt="" draggable={false} />
      <canvas ref={box} className={css.panes} />
      <img className={css.placed} src={ownFile(y.world, 'lights-front.webp')} style={at(f.x, f.y, f.w, f.h)} alt="" draggable={false} />
    </>
  );
}

/* ---- The books he finished, and he on top of them ---- */
const B = layers.books;
const PILE = { from: 0.24, seconds: 3.72, reads: 4.2 };
/** Their colours in each world, and which of them are light. */
const SPINES: Record<Year['world'], string[]> = {
  vice: ['#ffb52e', '#19a596', '#ff5f94', '#5b8fd6', '#8fbf7a', '#e07a2f', '#ffb52e', '#7a5fb0', '#19a596', '#ff5f94', '#c8364e'],
  skyline: ['#ffcb3d', '#4f8fe0', '#e8412f', '#5b8fd6', '#8fbf7a', '#e07a2f', '#ffcb3d', '#7a5fb0', '#4f8fe0', '#e8412f', '#c8364e'],
  firstlight: ['#d9a441', '#3f9c99', '#c9515f', '#5b8fd6', '#8fbf7a', '#e07a2f', '#d9a441', '#7a5fb0', '#3f9c99', '#c9515f', '#c8364e'],
};
const light = (hex: string) => [1, 3, 5].reduce((s, i) => s + parseInt(hex.slice(i, i + 2), 16) / 255, 0) > 1.75;
/** The top ones have his legs in front of them. */
const LEGS = 4;
function Books({ y, still }: Props) {
  const box = useRef<SVGSVGElement>(null);
  const hold = useRef<HTMLImageElement>(null);
  const reads = useRef<HTMLImageElement>(null);
  const titles = y.books.titles.slice(-B.maxShown);
  const n = titles.length;
  const q = layers.worlds[WORLD[y.world] as keyof typeof layers.worlds].books.ro;
  useFrames((t) => {
    const f = clamp((t - PILE.from) / PILE.seconds) * n;
    const k = Math.min(n, Math.floor(f));
    const part = k < n ? smooth((f - k) / 0.75) : 0;
    const books = box.current?.children ?? [];
    for (let i = 0; i < books.length; i++) {
      // The newest one comes in at the bottom, from the right and the left in turn, and lifts the others.
      const dx = i === k ? (1 - part) * (i % 2 ? -230 : 230) : 0;
      const up = i < k ? (k - 1 - i + part) * B.bookHeight : 0;
      books[i].setAttribute('transform', `translate(${dx} ${B.bottom - up})`);
      (books[i] as SVGElement).style.visibility = i < k || (i === k && part > 0) ? '' : 'hidden';
    }
    const bob = part > 0 && part < 1 ? 3 * Math.sin(Math.PI * part) : 0;
    const top = B.bottom - (k + part) * B.bookHeight + bob - q.seat;
    const reading = t >= PILE.reads || still;
    for (const [el, on] of [[hold.current, !reading], [reads.current, reading]] as const) {
      if (!el) continue;
      el.style.transform = `translateY(calc(${top} * var(--s)))`;
      el.style.visibility = on ? '' : 'hidden';
    }
  }, PILE.reads, still);
  return (
    <>
      <img className={css.whole} src={ownFile(y.world, 'books-room.webp')} alt="" draggable={false} />
      <svg ref={box} className={css.marks} viewBox="0 0 390 844">
        {titles.map((title, i) => {
          const w = B.bookWidth * B.widthFactor[i % B.widthFactor.length];
          const x = B.centreX - w / 2 + B.offsetX[i % B.offsetX.length];
          const colour = SPINES[y.world][i % 11];
          const legs = n - LEGS > 0 ? i < LEGS : true;
          const name = title.length > (legs ? 15 : 22) ? `${title.slice(0, legs ? 14 : 21).trimEnd()}…` : title;
          return (
            <g key={i}>
              <rect x={x} y={-B.bookHeight + 1} width={w} height={B.bookHeight - 2} fill={colour} className={css.spine} />
              {[x + 9, x + w - 9].map((c) => <path key={c} d={`M${c} ${-B.bookHeight + 3.5}V-3.5`} className={css.band} />)}
              <text x={legs ? x + 18 : x + w / 2} y={-5.6} textAnchor={legs ? 'start' : 'middle'} className={cx(css.spineTitle, light(colour) && css.dark)}>
                {name}
              </text>
            </g>
          );
        })}
      </svg>
      <img ref={hold} className={css.placed} src={ownFile(y.world, 'books-ro-hold.webp')} style={at(q.x, q.y, q.w, q.h)} alt="" draggable={false} />
      <img ref={reads} className={css.placed} src={ownFile(y.world, 'books-ro.webp')} style={at(q.x, q.y, q.w, q.h)} alt="" draggable={false} />
    </>
  );
}

/* ---- The same walk in the worlds he used, side by side ---- */
/** How wide each strip ends, and where he walks in his picture. */
const WIDTHS: Record<number, number[]> = { 2: [250, 140], 3: [214, 104, 72] };
const HE: Record<Year['world'], number> = { vice: 188, skyline: 194, firstlight: 208 };
const OPENS = { from: 0.5, to: 1.8 };
function Strips({ y, held, still }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const to = WIDTHS[y.worlds.length];
  useFrames((t) => {
    const p = smooth((t - OPENS.from) / (OPENS.to - OPENS.from));
    let x = 0;
    [...(box.current?.children ?? [])].forEach((el, i) => {
      const w = 390 / to.length + (to[i] - 390 / to.length) * p;
      (el as HTMLElement).style.transform = `translateX(calc(${x} * var(--s)))`;
      (el.firstElementChild as HTMLElement).style.transform = `translateX(calc(${w / 2 - HE[y.worlds[i].id]} * var(--s)))`;
      x += w;
    });
  }, OPENS.to, still);
  return (
    <>
      <img className={css.whole} src={filmOut('walk', 'day', y.world).still} alt="" draggable={false} />
      <div ref={box} className={css.strips}>
        {y.worlds.map((w) => (
          <div key={w.id} className={css.strip}>
            <WrapFilm out={filmOut('walk', 'day', w.id)} held={held} still={still} />
          </div>
        ))}
      </div>
    </>
  );
}

/* ---- Days together, on the wall ---- */
const PLACES = [
  { x: 26, y: 100, turn: -5 },
  { x: 206, y: 84, turn: 4 },
  { x: 40, y: 300, turn: 4 },
  { x: 214, y: 288, turn: -4 },
];
/** With fewer of them they hang a little lower, in the middle. */
const FEW: Record<number, typeof PLACES> = {
  1: [{ x: 116, y: 170, turn: -3 }],
  2: [{ x: 26, y: 176, turn: -5 }, { x: 206, y: 160, turn: 4 }],
  3: [PLACES[0], PLACES[1], { x: 116, y: 300, turn: 3 }],
};
function Wall({ y, held, still }: Props) {
  const kinds = y.out.kinds;
  const places = FEW[kinds.length] ?? PLACES;
  return kinds.map((k, i) => {
    const p = places[i];
    const cut = onWall(k.picture);
    return (
      <div key={k.picture} className={css.card} style={{ ...at(p.x, p.y, 158, 186), '--turn': `${p.turn}deg`, '--i': i } as CSSProperties}>
        <div className={css.photo}>
          <div style={{ top: `calc(${-cut.top * 0.482} * var(--s))` }}>
            <WrapFilm out={filmOut(k.picture, cut.light, y.world)} held={held} still={still} />
          </div>
        </div>
        <b>{KINDS[k.picture]}</b>
        <span>{count(k.n, 'time')}</span>
      </div>
    );
  });
}
