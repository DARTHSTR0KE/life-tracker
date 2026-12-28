// The little secrets that are out now, on top of the picture and below everything else. A tap that no
// card and no button takes for itself finds the one it falls on.
import { useEffect, type CSSProperties } from 'react';
import { cx } from '../components/kit';
import type { Picture } from '../rules/scene';
import { art, type Device } from './pictures';
import css from './scene.module.css';
import { overlap, spotOf } from './secretSpots';

const SIZE = { phone: { w: 390, h: 844 }, laptop: { w: 1440, h: 900 } } as const;
const pc = (n: number, of: number) => `${(n / of) * 100}%`;
/** Never smaller than a finger. */
const REACH = 44;

export interface SecretsOut {
  codes: ReadonlySet<string>;
  hat: number;
  week: string;
  onFind: (code: string) => void;
}

/** Is this tap on something that is there to be tapped, or on a card? */
function taken(target: EventTarget | null): boolean {
  for (let el = target as Element | null; el && el !== document.body; el = el.parentElement) {
    // He himself ("Call the mentor") covers the whole picture: a secret on it wins.
    if (el.matches('[data-ro]')) continue;
    if (el.matches('a, button, input, textarea, select, label, summary, [role=button], [role=dialog], [role=alertdialog]')) return true;
    const st = getComputedStyle(el);
    if (st.backgroundImage !== 'none' || !/^(rgba\(.*, 0\)|transparent)$/.test(st.backgroundColor)) return el.id !== 'root' && el.tagName !== 'MAIN';
  }
  return false;
}

/** The secret under a finger at this place, the nearest one. */
export function secretAt(x: number, y: number): string | null {
  let best: { code: string; far: number } | null = null;
  for (const el of document.querySelectorAll<HTMLElement>('[data-secret]')) {
    const r = el.getBoundingClientRect();
    const [dx, dy] = [Math.abs(x - (r.left + r.right) / 2), Math.abs(y - (r.top + r.bottom) / 2)];
    if (dx > Math.max(REACH, r.width) / 2 || dy > Math.max(REACH, r.height) / 2) continue;
    if (!best || dx + dy < best.far) best = { code: el.dataset.secret!, far: dx + dy };
  }
  return best?.code ?? null;
}

export function SecretLayer({ picture, device, out }: { picture: Picture; device: Device; out: SecretsOut }) {
  const { onFind } = out;
  useEffect(() => {
    const tap = (e: MouseEvent) => {
      const code = taken(e.target) ? null : secretAt(e.clientX, e.clientY);
      if (code) onFind(code);
    };
    document.addEventListener('click', tap);
    return () => document.removeEventListener('click', tap);
  }, [onFind]);
  const { w, h } = SIZE[device];
  const all = [...out.codes].flatMap((code) => ((s) => (s ? [{ code, s }] : []))(spotOf(code, picture, device, out.hat, out.week)));
  // The find of the month waits where something else stands: next week it has another place.
  const spots = all.filter((x) => !x.code.startsWith('find-') || !all.some((y) => y !== x && overlap(x.s, y.s)));
  return (
    <div className={cx(css.stage, css[device], css.over)} aria-hidden>
      <div className={cx(css.img, css.secrets)}>
        {spots.map(({ code, s }) => {
          if (!s.img) return <i key={code} data-secret={code} style={{ left: pc(s.x - s.w / 2, w), top: pc(s.y - s.w / 2, h), width: pc(s.w, w), height: pc(s.w, h) }} />;
          return (
            <span key={code} data-secret={code} className={cx(css.secret, s.thread && css.hangs)} style={{ left: pc(s.x - s.w / 2, w), bottom: pc(h - s.y, h), width: pc(s.w, w), '--rope': code === 'upside_down' ? '34%' : '50%' } as CSSProperties}>
              <img src={art(code === 'thread_spider' ? 'ui/spider.webp' : `ui/secret-${s.img}.webp`)} alt="" draggable={false} />
            </span>
          );
        })}
      </div>
    </div>
  );
}
