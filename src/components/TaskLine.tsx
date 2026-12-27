// How far the task on now is: a road with his car, a thread with a spider, a scale with a marker.
import { art } from '../scenes/pictures';
import { useSettings } from '../data/hooks';
import { useHold } from '../app/useHold';
import { tapSecret } from '../app/useSecretsOut';
import { useThemeStore } from '../theme/themeStore';
import css from './marks.module.css';

const SCAN_MS = 5000;
let scan = 0;
/** For a moment everything but the task on now steps back. */
function onlyWhatMatters(): void {
  document.documentElement.dataset.scan = 'on';
  clearTimeout(scan);
  scan = window.setTimeout(() => delete document.documentElement.dataset.scan, SCAN_MS);
}

/** f: 0 to 1. `big` on the laptop. */
export function TaskLine({ f, big, label = 'How far you are' }: { f: number; big?: boolean; label?: string }) {
  const theme = useThemeStore((s) => s.theme);
  const { secrets } = useSettings();
  // Two of the little secrets are found by holding the car, or the scale.
  const held = useHold(() => {
    void tapSecret(theme === 'vice' ? 'secret_station' : 'scan_mode');
    if (theme === 'firstlight') onlyWhatMatters();
  });
  const hold = secrets && f > 0 ? held : {};
  const p = Math.round(Math.max(0, Math.min(1, f)) * 1000) / 10;
  const h = big ? 40 : 32;
  const a11y = { role: 'progressbar', 'aria-label': label, 'aria-valuenow': Math.round(p), 'aria-valuemin': 0, 'aria-valuemax': 100 } as const;
  if (theme === 'vice')
    return (
      <div className={css.road} style={{ height: h }} {...a11y}>
        <i className={css.roadAll} />
        <i className={css.roadDone} style={{ width: `${p}%` }} />
        <i className={css.roadLine} />
        <img {...hold} src={art('ui/car.webp')} alt="" draggable={false} style={{ left: `calc(${p}% - ${big ? 30 : 24}px)`, width: big ? 62 : 50 }} />
      </div>
    );
  if (theme === 'skyline') {
    // Drawn 100 wide and pulled to the width of the card: the thread hangs a little in the middle.
    const thread = `M0 ${h - 16} Q50 ${h - 3} 100 ${h - 16}`;
    const line = (stroke: string, w: number, o = 1) => <path d={thread} fill="none" stroke={stroke} strokeWidth={w} strokeOpacity={o} vectorEffect="non-scaling-stroke" strokeLinecap="round" />;
    const y = h - 16 + 26 * (p / 100) * (1 - p / 100);
    return (
      <div className={css.thread} style={{ height: h }} {...a11y}>
        <svg viewBox={`0 0 100 ${h}`} preserveAspectRatio="none">{line('var(--ink)', 2.4, 0.38)}</svg>
        <svg viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" style={{ clipPath: `inset(-4px ${100 - p}% -4px -4px)` }}>{line('var(--acc)', 3.4)}</svg>
        <img src={art('ui/spider.webp')} alt="" style={{ left: `calc(${p}% - ${big ? 17 : 15}px)`, top: y - 15, width: big ? 34 : 30 }} />
      </div>
    );
  }
  return (
    <div className={css.scale} {...a11y} {...hold}>
      {Array.from({ length: 41 }, (_, i) => (
        <i key={i} style={{ left: `${i * 2.5}%`, height: i % 5 ? 7 : 13, background: i * 2.5 <= p ? 'var(--acc)' : undefined }} />
      ))}
      <b style={{ left: `calc(${p}% - 5px)` }} />
    </div>
  );
}
