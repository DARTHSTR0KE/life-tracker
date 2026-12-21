import { Link } from 'react-router-dom';
import { ThemeSwitchButton } from '../components/ThemeToggle';
import { money, useLayout, useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import s from './todayHero.module.css';

const nf = (n: number) => n.toLocaleString('en-IN');

interface Props {
  date: string;
  streak: number;
  best: number;
  pts: number;
  level: { level: number; into: number; needed: number };
  levelText: string;
}

/**
 * Today's hero for the square-cornered themes (docs/DESIGN-THEMES-V2.md):
 * First Light big number + segmented clearance bar, Skyline red block + XP line,
 * Frontier chapter page with a black-and-white picture. Vice keeps its sunset (LockHero).
 */
export function TodayHero({ date, streak, best, pts, level, levelText }: Props) {
  const v = useVocab();
  const layout = useLayout();
  const pct = Math.max(0, Math.min(1, level.into / level.needed));
  const toAchievements = `Open ${v.titles.achievements}`;

  if (layout.hero === 'bar') {
    return (
      <>
        <section className={`${s.hero} ${s.bar}`}>
          <div className={s.barTop}>
            <span className={s.date}>{date}</span>
            <Link to="/achievements" className={s.rankChip} aria-label={`${v.level} ${levelText}. ${toAchievements}`}>
              {v.level} {levelText}
            </Link>
            <ThemeSwitchButton />
          </div>
          <p className={s.inline} aria-label={`${streak} ${v.streakDays}`}>
            <span className={s.bigNum}>{streak}</span>
            <span className={s.inlineLabel}>{v.streakDays}</span>
          </p>
          <div className={s.xpRow}>
            <span className={s.xpLine} aria-hidden>
              <span style={{ width: `${pct * 100}%` }} />
            </span>
            <span className={s.xpText}>
              {nf(level.into)} / {nf(level.needed)} XP
            </span>
          </div>
        </section>
        <div className={s.tiles}>
          <Link to="/shop" className={s.tile}>
            <span className={s.tileLabel}>{v.stat.points}</span>
            <span className={`${s.tileValue} ${s.points}`}>{nf(pts)}</span>
          </Link>
          <div className={s.tile}>
            <span className={s.tileLabel}>{v.stat.streak}</span>
            <span className={s.tileValue}>
              {best} {v.streakDays.split(' ')[0]}
            </span>
          </div>
        </div>
      </>
    );
  }

  if (layout.hero === 'chapter') {
    return (
      <section className={`${s.hero} ${s.chapter}`}>
        <div className={s.chapterTop}>
          <span className={s.chapterTitle}>{fill(v.chapter, { n: streak })}</span>
          <span className={s.chapterDate}>{date}</span>
          <ThemeSwitchButton />
        </div>
        <div className={s.chapterBody}>
          <Landscape />
          <div className={s.chapterText}>
            <p className={s.chapterNum} aria-label={`${streak} ${v.streakDays}`}>
              {streak} {streak === 1 ? 'day' : 'days'}
            </p>
            <p className={s.chapterSub} aria-hidden>
              {v.streakDays.replace(/^days? /, '')}
            </p>
            <Link to="/achievements" className={s.chapterStats} aria-label={`${money(v, pts)}, ${v.level} ${levelText}. ${toAchievements}`}>
              <span className={s.points}>{money(v, pts)}</span>
              <span>
                {v.level} {levelText}
              </span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // 'cover' (First Light)
  const segments = 7;
  const lit = Math.round(pct * segments);
  return (
    <section className={`${s.hero} ${s.cover}`}>
      <div className={s.coverTop}>
        <span className={s.date}>{date}</span>
        <ThemeSwitchButton />
      </div>
      <p className={s.inline} aria-label={`${streak} ${v.streakDays}`}>
        <span className={s.bigNum}>{streak}</span>
        <span className={s.inlineLabel}>{v.streakDays}</span>
      </p>
      <Link to="/achievements" className={s.clearance} aria-label={`${v.level} ${levelText}, ${money(v, pts)}. ${toAchievements}`}>
        <span className={s.clearanceRow}>
          <span>
            {v.level} {levelText}
          </span>
          <span className={s.points}>{money(v, pts)}</span>
        </span>
        <span className={s.segments} aria-hidden>
          {Array.from({ length: segments }, (_, i) => (
            <span key={i} className={i < lit ? s.segOn : undefined} />
          ))}
        </span>
      </Link>
    </section>
  );
}

/** Original drawn landscape for the Frontier chapter page (shown in black and white). */
function Landscape() {
  return (
    <svg className={`${s.picture} lt-picture`} viewBox="0 0 120 90" aria-hidden focusable="false">
      <rect width="120" height="90" fill="#8a8a8a" />
      <rect width="120" height="50" fill="#b9b9b9" />
      <circle cx="88" cy="40" r="7" fill="#eeeeee" />
      <path d="M0 70 L22 46 L38 60 L58 38 L80 62 L96 52 L120 66 L120 90 L0 90 Z" fill="#3a3a3a" />
      <path d="M0 80 Q40 72 70 80 T120 78 L120 90 L0 90 Z" fill="#222222" />
    </svg>
  );
}

export interface HabitRowItem {
  key: string;
  name: string;
  done: boolean;
  /** Right-hand value: "6,420", "Not yet", "Done", "4 of 10". */
  value: string;
  /** The next habit to do, shown with the theme's Selected style. */
  selected: boolean;
  label: string;
  pressed?: boolean;
  onTap: () => void;
}

/** Habits as tick rows (First Light, Frontier). */
export function HabitRows({ items }: { items: readonly HabitRowItem[] }) {
  return (
    <div className={s.rows}>
      {items.map((h) => (
        <button
          key={h.key}
          type="button"
          className={`${s.habitRow} ${h.done ? s.habitDone : ''} ${h.selected ? 'lt-selected' : ''}`}
          onClick={h.onTap}
          aria-label={h.label}
          aria-pressed={h.pressed}
        >
          <span className={s.box} aria-hidden>
            {h.done && (
              <svg viewBox="0 0 16 16" width="16" height="16" focusable="false">
                <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" />
              </svg>
            )}
          </span>
          <span className={s.habitName}>{h.name}</span>
          <span className={s.habitValue}>{h.value}</span>
        </button>
      ))}
    </div>
  );
}

/** "Now, from {box}" card with the step and a progress line (square-cornered themes). */
export function NowCard({ eyebrow, title, sub, progress, to, action }: { eyebrow: string; title: string; sub: string; progress: number; to: string; action: React.ReactNode }) {
  return (
    <div className={s.now}>
      <Link to={to} className={s.nowLink}>
        <span className={s.nowEyebrow}>{eyebrow}</span>
        <span className={s.nowTitle}>{title}</span>
        <span className={s.nowSub}>{sub}</span>
        <span className={s.nowBar} aria-hidden>
          <span style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%` }} />
        </span>
      </Link>
      {action}
    </div>
  );
}
