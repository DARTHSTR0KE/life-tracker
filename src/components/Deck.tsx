// The cards on Today: the thing that is on with its one button, and the next two behind it. Done:
// it flies off to the right, a badge bursts, and the next one comes up.
import { useEffect, useRef, useState } from 'react';
import { ACT_LABEL, type DeckCard } from '../rules/deck';
import { cx } from './kit';
import { DoneBadge } from './DoneBadge';
import { Fit } from './Fit';
import { TaskLine } from './TaskLine';
import ui from './ui.module.css';
import css from './Deck.module.css';

const FLY_MS = 620;
const BADGE_MS = 900;

interface Props {
  cards: readonly DeckCard[];
  big?: boolean;
  /** True when it is finished and may fly off. */
  onAct: (c: DeckCard) => boolean;
  onOpen: (c: DeckCard) => void;
  pointsOf: (c: DeckCard) => number | undefined;
}
export function Deck({ cards, big, onAct, onOpen, pointsOf }: Props) {
  const [gone, setGone] = useState<{ card: DeckCard; points?: number; n: number } | null>(null);
  const [badge, setBadge] = useState(false);
  const n = useRef(0);
  useEffect(() => {
    if (!gone) return;
    const ids = [setTimeout(() => setGone(null), FLY_MS), setTimeout(() => setBadge(false), BADGE_MS)];
    return () => ids.forEach(clearTimeout);
  }, [gone]);
  const press = (c: DeckCard) => {
    const points = pointsOf(c);
    if (!onAct(c)) return;
    setGone({ card: c, points, n: ++n.current });
    setBadge(true);
  };
  const rest = cards.filter((c) => c.id !== gone?.card.id);
  const shown = [...(gone ? [{ c: gone.card, k: -1 }] : []), ...rest.map((c, k) => ({ c, k }))];
  // There is always the look of a stack, also when nothing comes next.
  const behind = Math.max(0, 3 - rest.length);
  return (
    <div className={cx(css.deck, big && css.big)}>
      {shown.map(({ c, k }) => (
        <section key={c.id} className={cx(ui.glass, css.card, k < 0 ? css.gone : css[`k${k}`])} style={{ zIndex: k < 0 ? 5 : 3 - k }} aria-label={k === 0 ? 'Now' : undefined} aria-hidden={k !== 0} inert={k !== 0}>
          <div className={css.in}>
            <button type="button" className={css.open} onClick={() => onOpen(c)}>
              <span className={css.sub}>{c.sub}</span>
              <span className={css.title}>
                <Fit least={0.75}>{c.title}</Fit>
              </span>
            </button>
            {c.act && (
              <button type="button" className={cx(ui.btn, ui.primary, css.act)} onClick={() => press(c)} aria-label={`${ACT_LABEL[c.act]}: ${c.title}`}>
                {ACT_LABEL[c.act]}
              </button>
            )}
          </div>
          <div className={css.line}>{c.f !== null && <TaskLine f={c.f} big={big} />}</div>
        </section>
      ))}
      {Array.from({ length: behind }, (_, i) => (
        <div key={`b${i}`} className={cx(ui.glass, css.card, css[`k${2 - i}`])} style={{ zIndex: 1 + i }} aria-hidden />
      ))}
      {badge && (
        <span key={gone?.n ?? n.current} className={css.badge}>
          <DoneBadge points={gone?.points} scale={big ? 1.2 : 1} />
        </span>
      )}
    </div>
  );
}
