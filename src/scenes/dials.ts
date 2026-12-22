// The drawings inside the screens: the day's route, the focus dial and the habit rings
// (ported from design/final/source/app.py: rail, gauge, watch, habit).
import { figure } from '../characters/figure';
import { circle, group, n, path, rect, stroke, times } from '../characters/svg';
import type { ThemeId } from '../theme/vocabulary';

/** Now on the laptop's day line, 44 by 26: his car, a diamond on the web, the watch. */
export const lineMark = (t: ThemeId): string =>
  t === 'vice'
    ? rect(0, 0, 44, 26, 12, '#36C9D9') + rect(12, 5, 19, 16, 4, '#17102B') + rect(26, 6, 5, 14, 2, '#7DE6F2')
    : t === 'skyline'
      ? path('M22,0 L41,13 L22,26 L3,13Z', '#32D2EE') + circle(22, 13, 5, '#04161C')
      : watch(22, 13, 20, 0.72);

/** The theme colours these drawings need as real values (CSS variables work inside inline SVG). */
const C = { s2: 'var(--surface-2)', bg: 'var(--bg)', text: 'var(--text)', muted: 'var(--text-muted)', accent: 'var(--accent)', ink: 'var(--ink)', done: 'var(--done)', points: 'var(--points)' };
const butt = 'stroke-linecap="butt"';
/** x of the route line. */
export const RAIL_X = 31;

export type StopState = 'done' | 'now' | 'next';
export interface RailStop {
  y: number;
  state: StopState;
}

/** The route down the left edge, `h` px high. */
export function rail(t: ThemeId, stops: readonly RailStop[], h: number): string {
  const x = RAIL_X;
  const nowY = stops.find((s) => s.state === 'now')?.y ?? 0;
  if (t === 'vice') {
    // The road comes out of the scene from the right, however wide the phone is.
    const d = `M900,18 H100 Q31,18 31,86 V${h}`;
    return (
      stroke(d, '#2C2150', 40, butt) +
      stroke(d, '#FFC98A', 3, 'stroke-dasharray="14 14" opacity=".9"') +
      stops.map(({ y, state }) => (state === 'done' ? circle(x, y, 12, C.done) + stroke(`M${x - 5},${y} l4,4 l7,-8`, C.ink, 3) : state === 'next' ? circle(x, y, 8, '#2C2150', `stroke="${C.muted}" stroke-width="3"`) : '')).join('')
    );
  }
  if (t === 'skyline') {
    let o = rect(8, 0, 46, h, 0, '#0D3342') + rect(4, 0, 54, 9, 1, '#2E7D95') + stroke(`M8,0 V${h} M54,0 V${h}`, '#1F6076', 2);
    // Windows light up behind him as the day gets done.
    for (let y = 24; y < h; ) {
      if (stops.some((s) => Math.abs(y + 8 - s.y) < 22)) {
        y += 14;
        continue;
      }
      const lit = y < nowY - 24 ? '#FFD98A' : '#0A2530';
      o += rect(15, y, 12, 17, 1, lit) + rect(35, y, 12, 17, 1, lit);
      y += 28;
    }
    o += stops.map(({ y, state }) => (state === 'done' ? rect(x - 14, y - 14, 28, 28, 4, C.done) + stroke(`M${x - 6},${y} l5,5 l8,-10`, C.ink, 3.4) : state === 'next' ? rect(x - 11, y - 11, 22, 22, 3, '#0D3342', `stroke="${C.muted}" stroke-width="3"`) : '')).join('');
    return o + (nowY > 30 ? stroke(`M${x},0 V${nowY - 30}`, '#CFF7FF', 1.6) : '');
  }
  return (
    stroke(`M${x},0 V${h}`, '#5B4732', 2, 'stroke-dasharray="2 7"') +
    stroke(`M${x},0 V${nowY}`, C.accent, 2.4) +
    times(Math.ceil((h - 20) / 26), (i) => stroke(`M${x - 14},${20 + i * 26} h7`, '#5B4732', 2)) +
    stops
      .map(({ y, state }) =>
        state === 'done'
          ? group(rect(-9, -9, 18, 18, 1, C.done), x, y, 45) + stroke(`M${x - 4},${y} l3,3 l6,-7`, C.ink, 2.8)
          : state === 'next'
            ? group(rect(-7, -7, 14, 14, 1, C.bg, `stroke="${C.muted}" stroke-width="2.4"`), x, y, 45)
            : '',
      )
      .join('')
  );
}

/** What stands at "now" on the route: his car, Ro on a line, or the watch. */
export function nowMark(t: ThemeId, f: number): { svg: string; box: [number, number, number, number] } {
  if (t === 'vice')
    return {
      box: [-24, -28, 48, 94],
      svg:
        rect(-14, -26, 28, 52, 10, '#36C9D9') + rect(-10, -10, 20, 24, 5, '#17102B') + rect(-9, 12, 18, 7, 3, '#7DE6F2') + rect(-9, -4, 18, 12, 3, '#FFF1DC') + circle(0, 2, 6, '#D9D7DA') +
        rect(-12, 22, 7, 5, 2, '#FFE9A8') + rect(5, 22, 7, 5, 2, '#FFE9A8') + path('M-12,26 L-22,64 H22 L12,26Z', '#FFE9A8', 'opacity=".25"'),
    };
  if (t === 'skyline')
    return { box: [-31, -48, 66, 104], svg: group(figure('ro', 'skyline', { pose: 'line', mood: 'happy', shadow: false }), -31, -48, 0, 0, 0, 0.31) };
  return { box: [-28, -28, 56, 56], svg: watch(0, 0, 25, f) };
}

/** A dive watch with the time left as an arc. */
export function watch(x: number, y: number, r: number, f: number, hands = true): string {
  const a = 2 * Math.PI * Math.min(0.9999, Math.max(0, f));
  const at = (q: number, k: number) => `${(x + r * k * Math.sin(q)).toFixed(1)},${(y - r * k * Math.cos(q)).toFixed(1)}`;
  return (
    circle(x, y, r, '#0E0B08', `stroke="#CFC0AA" stroke-width="${(r * 0.09).toFixed(1)}"`) +
    times(12, (i) => {
      const q = (i * Math.PI) / 6;
      return stroke(`M${at(q, 0.92)} L${at(q, i % 3 ? 0.8 : 0.72)}`, '#F4EEE4', Math.max(1.4, r * 0.035));
    }) +
    (f > 0 ? stroke(`M${x},${n(y - r * 0.64)} A${(r * 0.64).toFixed(1)},${(r * 0.64).toFixed(1)} 0 ${f > 0.5 ? 1 : 0} 1 ${at(a, 0.64)}`, C.accent, r * 0.14) : '') +
    (hands ? stroke(`M${x},${y} L${at(a, 0.4)} M${x},${y} l${(r * 0.2).toFixed(1)},${(-r * 0.16).toFixed(1)}`, '#F4EEE4', r * 0.09) : '')
  );
}

/** The focus dial, `s` px wide: a speedometer, a web that fills, or the watch. `f` = part done. */
export function gauge(t: ThemeId, s: number, f: number): string {
  const c = s / 2;
  const p = (a: number, r: number) => `${(c + r * Math.sin(a)).toFixed(1)},${(c - r * Math.cos(a)).toFixed(1)}`;
  if (t === 'firstlight') return watch(c, c, c - 4, f, false);
  if (t === 'vice') {
    const [a0, a1] = [-2.3, 2.3];
    const needle = a0 + (a1 - a0) * f;
    return (
      times(24, (i) => {
        const a = a0 + ((a1 - a0) * i) / 23;
        return stroke(`M${p(a, c - 8)} L${p(a, c - 26)}`, i / 23 <= f && f > 0 ? (i < 16 ? C.accent : C.points) : C.s2, 7);
      }) + stroke(`M${p(needle, c - 34)} L${p(needle, c - 52)}`, '#FFF4E6', 5)
    );
  }
  const ring = (r: number) => `<path d="M${Array.from({ length: 8 }, (_, i) => p((i * Math.PI) / 4, r)).join(' L')}Z" fill="none" stroke="${C.s2}" stroke-width="3"/>`;
  return (
    ring(c - 6) +
    ring(c - 30) +
    times(8, (i) => {
      const [a, b] = [(i * Math.PI) / 4, ((i + 1) * Math.PI) / 4];
      return ((i + 1) / 8 <= f + 0.06 ? stroke(`M${p(a, c - 18)} L${p(b, c - 18)}`, C.accent, 13, butt) : '') + stroke(`M${p(a, c - 2)} L${p(a, c - 46)}`, '#CFF7FF', 2);
    })
  );
}

/** A habit ring (six-sided in Skyline), filled with a tick when done. */
export function habitRing(t: ThemeId, s: number, f: number, label: string): string {
  const c = s / 2;
  const r = c - 3;
  const full = f >= 1;
  const hex = `M${Array.from({ length: 7 }, (_, i) => `${(c + r * Math.sin((i * Math.PI) / 3)).toFixed(1)},${(c - r * Math.cos((i * Math.PI) / 3)).toFixed(1)}`).join(' L')}`;
  if (full) return (t === 'skyline' ? path(`${hex}Z`, C.done, `stroke="${C.done}" stroke-width="5" stroke-linejoin="round"`) : circle(c, c, c - 0.5, C.done)) + stroke(`M${c - 7},${c} l5,5 l9,-10`, C.ink, 3.6);
  const ring =
    t === 'skyline'
      ? stroke(hex, C.s2, 5) + (f > 0 ? stroke(hex, C.accent, 5, `stroke-dasharray="${(6 * r * f).toFixed(1)} 400"`) : '')
      : `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${C.s2}" stroke-width="5"/>` +
        (f > 0 ? `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${C.accent}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(2 * Math.PI * r * f).toFixed(1)} 400" transform="rotate(-90 ${c} ${c})"/>` : '');
  return `${ring}<text x="${c}" y="${c + 4.5}" text-anchor="middle" font-family="Inter, sans-serif" font-weight="600" font-size="${s < 46 ? 12 : 13}" fill="${C.text}">${label}</text>`;
}
