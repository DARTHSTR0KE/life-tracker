// What a card says: the number, the sentences, and what stands under them. The sizes and the moment each
// thing appears are those of the pages ([128] to [145]).
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/kit';
import type { CardWords } from '../../content/year';
import { RULES } from '../../rules/config';
import type { SlipReason } from '../../rules/slips';
import { WISHES, type WrapCard, type WrapWish, type Year } from '../../rules/year';
import { Counting } from '../../scenes/Stones';
import type { ThemeId } from '../../theme/vocabulary';
import { Cover } from '../shelf/Cover';
import css from './year.module.css';

/** top: where the words begin; below: where the second part begins; then the seconds at which things appear. */
interface Look {
  top: number;
  below?: number;
  size?: number;
  count?: [at: number, seconds: number];
  title?: number;
  say?: number;
  small?: number;
}
export const LOOKS: Record<Exclude<WrapCard, 'keep'>, Look> = {
  open: { top: 478, below: 726, size: 46, title: 0.6, small: 0.9 },
  world: { top: 488, below: 690, size: 100, count: [0.35, 1.3], say: 0.7, small: 1.2 },
  lights: { top: 486, size: 116, count: [0.35, 1.3], say: 0.7, small: 2.2 },
  work: { top: 486, below: 704, size: 116, count: [0.35, 1.3], say: 0.7, small: 1.2 },
  rocks: { top: 480, below: 630, size: 100, count: [0.3, 2.6], say: 0.6, small: 3.6 },
  slabs: { top: 486, size: 40, title: 0.3, small: 2.3 },
  back: { top: 486, size: 116, count: [0.35, 1.3], say: 0.7, small: 1.3 },
  map: { top: 496, size: 104, count: [0.36, 4.08], say: 0.7, small: 3.4 },
  push: { top: 486, size: 104, count: [0.35, 1.3], say: 0.7, small: 1.3 },
  sleep: { top: 486, size: 116, count: [0.35, 1.3], say: 0.7, small: 1.3 },
  game: { top: 476, below: 626, size: 100, count: [0.35, 1.3], say: 0.6, small: 1.8 },
  books: { top: 486, size: 116, count: [0.24, 3.72], say: 0.7, small: 4.2 },
  out: { top: 514, size: 104, count: [0.35, 1.3], say: 0.8, small: 1.5 },
  day: { top: 486, size: 42, title: 0.3, say: 0.7, small: 1.1 },
  name: { top: 476, size: 50, title: 1, small: 1.9 },
  next: { top: 478, below: 560, size: 34, title: 0.3 },
};
const later = (at: number, more: CSSProperties = {}) => ({ '--at': `${at}s`, ...more }) as CSSProperties;

/** The books are counted as they come in, the kilometres as he walks them. */
const WAYS: Partial<Record<WrapCard, (p: number) => number>> = { books: (p) => p, map: (p) => p * p * (3 - 2 * p) };

/** A number as big as it fits, counting up. */
function Num({ n, size, at, seconds, unit, first, way, still }: { n: number; size: number; at: number; seconds: number; unit?: string; first?: number; way?: (p: number) => number; still: boolean }) {
  const line = useRef<HTMLParagraphElement>(null);
  const full = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const fit = () => {
      const [l, f] = [line.current, full.current];
      if (!l || !f) return;
      l.style.setProperty('--fit', '1');
      const room = l.clientWidth - (l.lastElementChild === f ? 0 : 44);
      if (room > 0 && f.scrollWidth > room) l.style.setProperty('--fit', String(room / f.scrollWidth));
    };
    fit();
    void document.fonts?.ready.then(fit);
  }, [n, size]);
  return (
    <p ref={line} className={css.num} style={{ '--n': size } as CSSProperties}>
      {/* How wide it will be, before it has counted. */}
      <span ref={full} className={css.full}>
        {n.toLocaleString('en-IN')}
      </span>
      <span className={css.digits}>
        <Counting to={n} from={still ? null : at} seconds={seconds} first={first} way={way} />
      </span>
      {unit && <b style={later(at + 0.1)}>{unit}</b>}
    </p>
  );
}

interface Props {
  w: CardWords;
  y: Year;
  still: boolean;
  onStart: () => void;
  wish: WrapWish | undefined;
  onWish: (w: WrapWish) => void;
}
export function WrapWords({ w, y, still, onStart, wish, onWish }: Props) {
  if (w.id === 'keep') return null;
  const l = LOOKS[w.id];
  const below = BELOW[w.id];
  return (
    <>
      <div className={css.head} style={l.below ? ({ '--least': l.below - l.top - 16 } as CSSProperties) : undefined}>
        {w.first && <p className={css.first} style={later(0.4)}>{w.first}</p>}
        {w.title && <h1 className={cx(css.title, w.first && css.after)} style={later(l.title!, { '--n': l.size } as CSSProperties)}>{w.title}</h1>}
        {w.n !== undefined && <Num n={w.n} unit={w.unit} size={l.size!} at={l.count![0]} seconds={l.count![1]} way={WAYS[w.id]} still={still} />}
        {w.say && <p className={cx(css.say, w.title && css.quieter)} style={later(l.say!)}>{w.say}</p>}
        {w.two && (
          <div className={css.two}>
            {w.two.map((t, i) => (
              <div key={i}>
                <Num n={t.n} size={76} at={i ? 1.5 : 0.7} seconds={i ? 0.9 : 0.7} first={i ? w.two![0].n : 0} still={still} />
                <p style={later(i ? 1.7 : 0.9)}>{t.words}</p>
              </div>
            ))}
          </div>
        )}
        {w.small && !UNDER.includes(w.id) && <p className={cx(css.small, w.id === 'open' && css.larger)} style={later(l.small!)}>{w.small}</p>}
        {(w.kept || w.more) && (
          <ul className={css.kept}>
            {w.kept?.map((m, i) => (
              <li key={i} style={later(l.small! + 0.4 + i * 0.35)}>
                <b>{m.day}</b>
                <span>{m.words}</span>
              </li>
            ))}
            {w.more && <li style={later(l.small! + 0.4 + (w.kept?.length ?? 0) * 0.35)}>{w.more}</li>}
          </ul>
        )}
      </div>
      {below && <div className={css.below}>{below({ w, y, still, onStart, wish, onWish })}</div>}
      {w.small && UNDER.includes(w.id) && <p className={cx(css.small, css.under)} style={later(l.small!)}>{w.small}</p>}
    </>
  );
}
/** Here the small line stands below everything else. */
const UNDER: WrapCard[] = ['game', 'rocks'];

const BELOW: Partial<Record<WrapCard, (p: Props) => ReactNode>> = {
  open: ({ onStart }) => (
    <button className={css.go} style={later(1.3)} onClick={onStart}>
      Start
    </button>
  ),
  world: ({ w }) => w.rows && <Rows w={w} at={[1.7, 1.88]} high={38} />,
  rocks: ({ w }) => <Rows w={w} at={[1.22, 1.94, 2.6, 3.26]} high={39} />,
  work: ({ y }) => <Bars y={y} />,
  game: ({ y }) => (
    <div className={css.games}>
      {y.play.games.map((g, i) => (
        <div key={g.id} style={later(1.1 + i * 0.25)}>
          <span className={css.cover}>
            <Cover item={{ title: g.title, cover_url: g.cover }} w={92} look={g.look} />
          </span>
          <p>
            <b>{g.title}</b>
            {g.min < 60 ? `${g.min} min` : `${Math.round(g.min / 60)} h`}
          </p>
        </div>
      ))}
    </div>
  ),
  next: ({ wish, onWish }) => (
    <div className={css.wishes}>
      {WISHES.map((o, i) => (
        <button key={o.id} className={cx(wish === o.id && css.picked)} aria-pressed={wish === o.id} style={later(0.7 + i * 0.12)} onClick={() => onWish(o.id)}>
          {o.words}
          {wish === o.id && <Icon name="tick" size={22} />}
        </button>
      ))}
    </div>
  ),
};

function Rows({ w, at, high }: { w: CardWords; at: number[]; high: number }) {
  return (
    <ul className={css.rows} style={{ '--high': high } as CSSProperties}>
      {w.rows!.map((r, i) => (
        <li key={r.id} style={later(at[i])}>
          <i style={{ background: w.id === 'world' ? COLOURS[r.id as ThemeId] : `var(--why-${r.id as SlipReason})` }} />
          <span>{r.words}</span>
          <b>{r.n.toLocaleString('en-IN')}</b>
        </li>
      ))}
    </ul>
  );
}
/** The numbers of each world have this colour. */
const COLOURS: Record<ThemeId, string> = { vice: '#ff6f9c', skyline: '#ffc93c', firstlight: '#e6b85c' };

/** From his morning to his night, the busiest hours in colour. */
function Bars({ y }: { y: Year }) {
  const hours = y.tasks.hours;
  const most = Math.max(1, ...hours.map((h) => h.n));
  const label = (h: number) => `${h}:00`;
  return (
    <>
      <div className={css.bars} style={later(0.7)}>
        {hours.map((h, i) => (
          <i key={h.h} className={cx(h.n >= most * RULES.wrap.barTop && css.top)} style={later(0.9 + i * 0.03, { height: `${(h.n / most) * 97}%` })} />
        ))}
      </div>
      <div className={css.hours} style={later(0.8)}>
        <span>{label(hours[0]?.h ?? 0)}</span>
        <span>{label(hours[Math.round((hours.length - 1) / 2)]?.h ?? 0)}</span>
        <span>{label(hours.at(-1)?.h ?? 0)}</span>
      </div>
    </>
  );
}
