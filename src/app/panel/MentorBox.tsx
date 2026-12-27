// The mentor on the pop-up, [87] and [88]: a question, the clock, or what they are holding. A light card,
// by day and by night.
import { Fit } from '../../components/Fit';
import { cx } from '../../components/kit';
import { startPanelDrag } from '../../platform/desktop';
import { worldArt } from '../../scenes/pictures';
import { useThemeStore } from '../../theme/themeStore';
import { Ring } from '../mentor/parts';
import { rowsOf, type CardAct, type MentorCard } from './card';
import s from './panel.module.css';

export function MentorBox({ card, clock, onAct, onOpen, inside }: { card: MentorCard; clock: { startedAt: string; planned: number } | null; onAct: (a: CardAct) => void; /** A tap on the card opens the pop-up. */ onOpen?: () => void; /** It lies on the open pop-up. */ inside?: boolean }) {
  const theme = useThemeStore((x) => x.theme);
  const Row = onOpen ? 'button' : 'div';
  return (
    <section className={cx(s.mentor, inside && s.inside)} data-preview={theme} data-light="day" data-rows={rowsOf(card)} aria-label={card.asks ? card.title : undefined} role={card.asks ? 'alertdialog' : undefined} onPointerDown={startPanelDrag}>
      <Row className={s.mentorRow} {...(onOpen ? { type: 'button' as const, 'data-drag': true, onClick: onOpen } : {})}>
        {card.face === 'ring' && clock ? <Ring size={66} width={6} startedAt={clock.startedAt} planned={clock.planned} /> : <img src={worldArt('mentor', theme, card.face === 'talk' ? '-talk' : '-calm')} alt="" className={s.face} />}
        <span className={s.mentorWords}>
          <b>
            <Fit least={0.8}>{card.title}</Fit>
          </b>
          <small>{card.small}</small>
        </span>
      </Row>
      {card.buttons.length > 0 && (
        <div className={s.answers}>
          {card.buttons.map((b, i) => (
            <button key={b.act} type="button" className={cx(s.answer, i === 0 && s.answerOn)} onClick={() => onAct(b.act)}>
              {b.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
