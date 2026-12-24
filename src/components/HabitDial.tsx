// One habit: a dial that turns into a star, a web that turns into a green hexagon, a watch bezel
// that turns gold.
import { useThemeStore } from '../theme/themeStore';
import type { ThemeId } from '../theme/vocabulary';
import { Icon, type IconName } from './Icon';
import css from './marks.module.css';

const polar = (c: number, r: number, deg: number, cy = c) => [c + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)] as const;
const points = (ps: (readonly [number, number])[]) => ps.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
/** The star of Vice Nights: also on the badge for a finished task. */
export const star = (cx: number, cy: number, outer: number, inner: number) => points(Array.from({ length: 10 }, (_, i) => polar(cx, i % 2 ? inner : outer, i * 36 - 90, cy)));

const DONE_INK: Record<ThemeId, string> = { vice: '#3a1138', skyline: '#fff', firstlight: '#2b1a04' };

function Ring({ s, f }: { s: number; f: number }) {
  const [c, r] = [s / 2, s / 2 - 3];
  if (f >= 1) return <polygon points={star(c, c + 1.5, s * 0.56, s * 0.33)} fill="#ffb52e" stroke="#ffb52e" strokeWidth="5" strokeLinejoin="round" />;
  const len = 2 * Math.PI * r * 0.75;
  const arc = { cx: c, cy: c, r, fill: 'none', strokeWidth: 5, strokeLinecap: 'round', transform: `rotate(135 ${c} ${c})` } as const;
  const [x, y] = polar(c, r, 135 + 270 * f);
  return (
    <>
      <circle {...arc} stroke="var(--rest)" strokeDasharray={`${len} 400`} />
      {f > 0 && <circle {...arc} stroke="var(--acc)" strokeDasharray={`${len * f} 400`} />}
      {f > 0 && <circle cx={x} cy={y} r="5" fill="#ff5f94" stroke="#fff8ee" strokeWidth="2" />}
    </>
  );
}

function Web({ s, f }: { s: number; f: number }) {
  const c = s / 2;
  const corners = Array.from({ length: 6 }, (_, i) => polar(c, c - 2.5, 60 * i - 90));
  const shape = { points: points(corners), strokeLinejoin: 'round' } as const;
  if (f >= 1) return <polygon {...shape} fill="#1f7a4d" stroke="#1f7a4d" strokeWidth="4" />;
  return (
    <>
      {corners.map(([x, y], i) => <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="var(--rest)" strokeWidth="1.3" />)}
      <polygon {...shape} fill="none" stroke="var(--rest)" strokeWidth="4" />
      {f > 0 && <polygon {...shape} pathLength={100} fill="none" stroke="var(--acc)" strokeWidth="4.4" strokeLinecap="round" strokeDasharray={`${f * 100} 200`} />}
    </>
  );
}

function Bezel({ s, f }: { s: number; f: number }) {
  const c = s / 2;
  const done = f >= 1;
  return (
    <>
      {Array.from({ length: 24 }, (_, i) => {
        const [x1, y1] = polar(c, c - 1, 15 * i - 90);
        const [x2, y2] = polar(c, c - (i % 6 ? 5.5 : 8), 15 * i - 90);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i / 24 < f ? 'var(--acc)' : 'var(--rest)'} strokeWidth="2" />;
      })}
      <circle cx={c} cy={c} r={c - 10} fill={done ? '#c08f3e' : 'none'} stroke={done ? '#c08f3e' : 'var(--rest)'} strokeWidth="1.6" />
    </>
  );
}

const SHAPE = { vice: Ring, skyline: Web, firstlight: Bezel };

/** f: how much of it is done, 0 to 1. `text` stands in the middle instead of the icon (the plank's seconds). */
export function HabitDial({ icon, f, size = 44, text }: { icon: IconName; f: number; size?: number; text?: string }) {
  const theme = useThemeStore((s) => s.theme);
  const Shape = SHAPE[theme];
  const done = f >= 1;
  return (
    <span className={css.dial} style={{ width: size, height: size }} data-done={done || undefined}>
      <svg width={size} height={size} className={css.dialShape} aria-hidden>
        <Shape s={size} f={Math.max(0, f)} />
      </svg>
      <span className={css.dialIcon} style={done ? { color: DONE_INK[theme] } : undefined}>
        {text && !done ? <b className={css.dialText}>{text}</b> : <Icon name={done ? 'tick' : icon} size={size < 50 ? (theme === 'firstlight' ? 17 : 20) : 24} />}
      </span>
    </span>
  );
}
