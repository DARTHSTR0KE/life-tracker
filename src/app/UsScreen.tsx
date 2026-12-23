import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon, type IconName } from '../components/Icon';
import { Btn, cx, Heading, SectionHead, TextLink } from '../components/kit';
import ui from '../components/ui.module.css';
import { useWide } from '../theme/useWide';
import { DateRow, headline, useUsActions } from './us/UsParts';
import { useUs } from './us/useUs';
import { useWorld } from './useWorld';
import { WideUs } from './wide/WideUs';
import { WorldScene } from './WorldScene';
import css from './us/us.module.css';

const LINKS: { to: string; icon: IconName; label: (partner: string) => string }[] = [
  { to: '/us/notes?group=ideas', icon: 'star', label: () => 'Ideas for a day' },
  { to: '/us/notes', icon: 'note', label: (p) => `Notes about ${p}` },
  { to: '/us/days', icon: 'cake', label: () => 'All special days' },
  { to: '/us/plans', icon: 'pin', label: () => 'Trips and plans' },
];
const SHOWN = 4;

/** The two of you: days together, the next date day, what is coming up. */
export function UsScreen() {
  const wide = useWide();
  const us = useUs();
  const act = useUsActions(us);
  const world = useWorld();
  const [past, setPast] = useState(false);
  if (wide) return <WideUs us={us} act={act} world={world} />;
  const h = headline(us);
  const today = us.card.kind === 'next' && us.card.inDays === 0;
  return (
    <>
      <header className={css.scene}>
        <WorldScene world={world} activity="date" at={0.51} h={190} viewH={440} top={0} />
        <div className={css.fade} />
        <div className={ui.scrim} />
        <Heading as="h1" size="screen" className={cx(css.title, ui.shade)}>
          Us
        </Heading>
        {us.together !== null && (
          <span className={cx(ui.small, css.count)}>
            <Heading as="span" className={css.countNo}>
              {us.together.toLocaleString('en-IN')}
            </Heading>
            days together
          </span>
        )}
        <div className={css.headline}>
          <Heading size="hero" className={ui.shade}>
            {h.title}
          </Heading>
          <p>{h.sub}</p>
        </div>
      </header>
      <div className={css.page}>
        <div className={css.buttons}>
          {today ? (
            <Btn icon="us" onClick={act.startDay}>
              {us.live?.kind === 'date_day' ? 'Open the day' : 'Start the day'}
            </Btn>
          ) : (
            <Btn onClick={act.planIt}>Plan it</Btn>
          )}
          {today ? (
            <Btn ghost onClick={act.planIt}>
              The plan
            </Btn>
          ) : (
            <Btn ghost icon="film" onClick={act.movieNight}>
              Movie night
            </Btn>
          )}
        </div>
        <section className={css.section}>
          <SectionHead title="Coming up" action={<TextLink onClick={act.add}>Add</TextLink>} />
          {us.coming.length ? (
            <ul className={css.rows}>
              {us.coming.slice(0, SHOWN).map((r) => (
                <DateRow key={r.id} r={r} onOpen={() => act.openRow(r)} />
              ))}
            </ul>
          ) : (
            <p className={ui.muted}>Nothing booked. Something small counts too.</p>
          )}
        </section>
        <nav className={css.links} aria-label="More about you two">
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} className={css.link}>
              <Icon name={l.icon} size={20} />
              <span className={ui.grow}>{l.label(us.partner)}</span>
              <Icon name="chev" size={18} />
            </Link>
          ))}
          {us.been.length > 0 && (
            <button type="button" className={css.link} aria-expanded={past} onClick={() => setPast(!past)}>
              <Icon name="tick" size={20} />
              <span className={ui.grow}>Been and done</span>
              <span className={ui.faint}>{us.been.length}</span>
              <span className={past ? css.down : undefined}>
                <Icon name="chev" size={18} />
              </span>
            </button>
          )}
        </nav>
        {past && (
          <ul className={css.rows}>
            {us.been.map((r) => (
              <DateRow key={r.id} r={r} onOpen={() => act.openRow(r)} />
            ))}
          </ul>
        )}
      </div>
      {act.sheets}
    </>
  );
}
