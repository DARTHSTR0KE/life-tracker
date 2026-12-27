// Turning to the next picture after Done: a car brings it, he swings over with it, or a camera
// closes and opens on it. Sizes are those of a 390 × 844 screen.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import type { ThemeId } from '../theme/vocabulary';
import { art } from './pictures';
import css from './scene.module.css';

export const TURN_MS = 600;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };

export function Turn({ theme, wide, onEnd, children }: { theme: ThemeId; wide: boolean; onEnd: () => void; children: ReactNode }) {
  const next = useRef<HTMLDivElement>(null);
  const sprite = useRef<HTMLImageElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const el = next.current!;
    const { width: W, height: H } = el.getBoundingClientRect();
    // The car and he are as big as on the phone; the way is as long as the window is wide.
    const u = wide ? Math.min(1.5, H / 844) : W / 390;
    const [p1, p2] = svg.current ? [...svg.current.children] as SVGElement[] : [];
    if (sprite.current) sprite.current.style.width = `${(theme === 'vice' ? 330 : 170) * u}px`;
    if (sprite.current && theme === 'vice') sprite.current.style.top = `${wide ? H - 330 * u : 262 * u}px`;
    let id = 0;
    let from = 0;
    const draw = (q: number) => {
      const s = sprite.current;
      if (theme === 'vice') {
        const x = -340 * u + (W + 370 * u) * (q * 0.8 + 0.2 * smooth(q));
        s!.style.transform = `translateX(${x}px)`;
        el.style.clipPath = `inset(0 ${W - Math.max(0, Math.min(W, x + 120 * u))}px 0 0)`;
      } else if (theme === 'skyline') {
        const slant = 150 * u;
        const x = -160 * u + (W + 350 * u) * smooth(q);
        el.style.clipPath = `polygon(-10px 0, ${x}px 0, ${x - slant}px ${H}px, -10px ${H}px)`;
        const d = `M${x} -10L${x - slant} ${H + 10}`;
        p1.setAttribute('d', d);
        p2.setAttribute('d', d);
        s!.style.transform = `translate(${x - 120 * u}px, ${(-30 + 190 * Math.sin(Math.PI * clamp((x + 60 * u) / (W + 130 * u)))) * u}px) rotate(${24 - 48 * smooth(q)}deg)`;
      } else {
        const full = Math.hypot(W / 2, H * 0.61);
        const r = q < 0.46 ? full * (1 - q / 0.46) ** 1.7 : q > 0.54 ? full * ((q - 0.54) / 0.46) ** 1.7 : 0;
        const cy = H * 0.39;
        el.style.opacity = q > 0.5 ? '1' : '0';
        p1.setAttribute('d', `M0 0H${W}V${H}H0ZM${W / 2 - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`);
        p2.setAttribute('d', r > 1 ? `M${W / 2 - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z` : '');
      }
    };
    const step = (t: number) => {
      from ||= t;
      const q = clamp((t - from) / TURN_MS);
      draw(q);
      if (q < 1) id = requestAnimationFrame(step);
      else onEnd();
    };
    draw(0);
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <div ref={next} className={css.next}>{children}</div>
      {theme !== 'firstlight' && <img ref={sprite} className={theme === 'vice' ? css.car : css.swing} src={art(theme === 'vice' ? 'ui/cardrive.webp' : 'ui/swing.webp')} alt="" />}
      {theme !== 'vice' && (
        <svg ref={svg} className={css.cut}>
          {theme === 'skyline' ? <><path stroke="#101c33" strokeWidth="11" fill="none" /><path stroke="#fffaf0" strokeWidth="6" fill="none" /></> : <><path fill="#0c1a1c" fillRule="evenodd" /><path fill="none" stroke="#e6b85c" strokeWidth="5" /></>}
        </svg>
      )}
    </>
  );
}
