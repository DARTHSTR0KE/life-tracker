// The small pieces of the mentor's pages: how far he is, the ring of the clock, what comes next, a tick.
import type { ReactNode } from 'react';
import { Fit } from '../../components/Fit';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/kit';
import { useHelps, useNow } from '../../data/hooks';
import { MENTOR } from '../../rules/mentor';
import { mmss, ringLeft, upTime } from '../../rules/panel';
import { TRY } from '../../rules/tries';
import css from './mentor.module.css';

/** How far a row of questions is, at the top of the page. */
export const Dots = ({ at, of }: { at: number; of: number }) => (
  <span className={css.dots} role="img" aria-label={`Step ${at} of ${of}`}>
    {Array.from({ length: of }, (_, i) => (
      <i key={i} className={i + 1 < at ? css.past : i + 1 === at ? css.here : undefined} />
    ))}
  </span>
);

/** The task he talks about, and a quiet line under it. */
export const About = ({ title, children }: { title: string; children?: ReactNode }) => (
  <>
    <h2 className={css.about}>{title}</h2>
    {children && <p className={css.line}>{children}</p>}
  </>
);
export const Line = ({ children, strong }: { children: ReactNode; strong?: boolean }) => <p className={cx(css.line, css.apart, strong && css.strong)}>{children}</p>;

/** A time or a number in big letters, and what belongs to it. */
export const Next = ({ lead, title, small }: { lead: string; title: string; small?: ReactNode }) => (
  <div className={css.next}>
    <span>{lead}</span>
    <div>
      <b>{title}</b>
      {small && <small>{small}</small>}
    </div>
  </div>
);

/** A row that is ticked by tapping anywhere on it. */
export function TickRow({ on, title, small, end, onClick, disabled }: { on: boolean; title: string; small?: ReactNode; end?: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <div className={css.tickRow}>
      <button type="button" role="checkbox" aria-checked={on} aria-label={title} className={cx(css.tick, on && css.ticked)} onClick={onClick} disabled={disabled}>
        <span className={css.box}>{on && <Icon name="tick" size={17} />}</span>
        <span className={css.words}>
          {title}
          {small && <small>{small}</small>}
        </span>
      </button>
      {end}
    </div>
  );
}
export const Ticks = ({ children, label }: { children: ReactNode; label?: string }) => (
  <div className={css.ticks} role="group" aria-label={label}>
    {children}
  </div>
);

/** The clock: a ring that runs empty, with what is left in the middle. */
/** `up`: nobody said how long; then it counts up, once round an hour. */
export function Ring({ size, width, startedAt, planned, up }: { size: number; width: number; startedAt: string | null; planned: number; up?: boolean }) {
  const now = useNow(1000);
  const start = useHelps().start;
  const since = up && startedAt ? Math.max(0, now.getTime() - Date.parse(startedAt)) : null;
  const { left, of: total } = since !== null ? { left: since, of: 3_600_000 } : ringLeft(startedAt, planned, start === TRY.two ? start : null, now);
  const r = (size - width) / 2;
  const round = 2 * Math.PI * r;
  return (
    <span className={css.ring} style={{ width: size, height: size, fontSize: size * 0.225 }} role="timer" aria-label={since !== null ? `${Math.floor(since / 60_000)} minutes` : left ? `${Math.ceil(left / 60_000)} minutes left` : 'Time is up'}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.16} strokeWidth={width} />
        <circle className={css.arc} cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={width} strokeLinecap="round" strokeDasharray={round} strokeDashoffset={round * (1 - (total ? (left / total) % 1 : 0))} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <b aria-hidden style={{ width: size - 2 * width - 6 }}>
        <Fit least={0.5}>{since !== null ? upTime(since) : mmss(left)}</Fit>
      </b>
    </span>
  );
}

/** The guesses a tap goes through: 2, 5, 10 min … 2 hours. */
export const GUESSES = [MENTOR.quick, 5, 10, 15, 20, 30, 45, 60, 75, 90, 120] as const;
export const nextGuess = (m: number): number => GUESSES.find((g) => g > m) ?? GUESSES[0];
