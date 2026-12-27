// What bursts out of the card when something is finished: a star with the points, a comic burst, a stamp.
import { useThemeStore } from '../theme/themeStore';
import { star } from './HabitDial';
import css from './marks.module.css';

const burst = (n: number, R: number, r: number, cx: number, cy: number) =>
  Array.from({ length: 2 * n }, (_, i) => {
    const k = (i % 2 ? r : R) * (1 + 0.1 * Math.sin(i * 2.4));
    return `${(cx + k * Math.sin((i * Math.PI) / n)).toFixed(1)},${(cy - k * Math.cos((i * Math.PI) / n)).toFixed(1)}`;
  }).join(' ');

export function DoneBadge({ points, scale = 1 }: { points?: number; scale?: number }) {
  const theme = useThemeStore((s) => s.theme);
  const text = { textAnchor: 'middle', style: { fontFamily: 'var(--font-head)' } } as const;
  if (theme === 'vice')
    return (
      <svg className={css.badge} width={120 * scale} height={120 * scale} viewBox="0 0 120 120" aria-hidden>
        <polygon points={star(60, 62, 58, 34)} fill="#ffb52e" stroke="#ff5f94" strokeWidth="6" strokeLinejoin="round" />
        <text x="60" y="73" {...text} fontWeight="700" fontSize={points && points > 999 ? 22 : 30} fill="#3a1138">{points ? `+${points}` : 'Done'}</text>
      </svg>
    );
  if (theme === 'skyline') {
    const p = burst(11, 72, 46, 75, 60);
    return (
      <svg className={css.badge} width={150 * scale} height={120 * scale} viewBox="0 0 150 120" aria-hidden>
        <polygon points={p} transform="translate(4 5)" fill="#15233a" />
        <polygon points={p} fill="#ffcf4a" stroke="#15233a" strokeWidth="4" strokeLinejoin="round" />
        <text x="75" y="69" {...text} fontSize="25" fill="#e8412f" stroke="#15233a" strokeWidth="1" transform="rotate(-6 75 60)">Done!</text>
      </svg>
    );
  }
  return (
    <svg className={css.badge} width={124 * scale} height={124 * scale} viewBox="0 0 124 124" aria-hidden>
      <g transform="rotate(-13 62 62)" fill="none" stroke="#f0c878">
        <circle cx="62" cy="62" r="57" strokeWidth="4" />
        <circle cx="62" cy="62" r="49" strokeWidth="1.6" />
        <text x="62" y="70" {...text} fontWeight="600" fontSize="29" fill="#f0c878" stroke="none">Done</text>
        <path d="M34 82H90M34 42H90" strokeWidth="1.6" />
      </g>
    </svg>
  );
}
