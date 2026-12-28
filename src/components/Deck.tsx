// The card on Today: the thing that is on with its one button, and nothing behind it. Done: it flies
// off to the right, a badge bursts, and the next one comes up.
import { useEffect, useRef, useState, type ReactNode } from 'react';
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
  /** Next to its button (laptop): the card is stacked then, and all of them stand under the line. */
  more?: (c: DeckCard) => ReactNode;
  /** At the lower edge of the card: the way back to what waits. */
  under?: (c: DeckCard) => ReactNode;
  /** What the mentor says about it, for a moment, in the place of its name. */
  says?: (c: DeckCard) => string | null;
}
export function Deck({ cards, big, onAct, onOpen, pointsOf, more, under, says }: Props) {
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
  const next = cards.find((c) => c.id !== gone?.card.id);
  const act = (c: DeckCard) =>
    c.act && (
      <button type="button" className={cx(ui.btn, ui.primary, css.act)} onClick={() => press(c)} aria-label={`${ACT_LABEL[c.act]}: ${c.title}`}>
        {ACT_LABEL[c.act]}
      </button>
    );
  const words = (c: DeckCard) => {
    const line = says?.(c);
    return line ? (
      <span className={css.says} role="status">
        {line}
      </span>
    ) : (
      <>
        <span className={css.sub}>{c.sub}</span>
        <span className={css.title}>
          <Fit least={0.75}>{c.title}</Fit>
        </span>
      </>
    );
  };
  const card = (c: DeckCard, off: boolean) => (
    <section key={c.id} className={cx(ui.glass, more && ui.solid, css.card, off ? css.gone : gone && css.up)} aria-label={off ? undefined : 'Now'} aria-hidden={off} inert={off}>
      <div className={css.in}>
        <button type="button" className={css.open} onClick={() => onOpen(c)}>
          {words(c)}
        </button>
        {!more && act(c)}
      </div>
      <div className={css.line}>{c.f !== null && <TaskLine f={c.f} big={big} />}</div>
      {more && (
        <div className={css.acts}>
          {act(c)}
          {more(c)}
        </div>
      )}
      {under?.(c)}
    </section>
  );
  return (
    <div className={cx(css.deck, big && css.big, more && css.stacked)}>
      {gone && card(gone.card, true)}
      {next && card(next, false)}
      {badge && (
        <span key={gone?.n ?? n.current} className={css.badge}>
          <DoneBadge points={gone?.points} scale={big ? 1.2 : 1} />
        </span>
      )}
    </div>
  );
}
