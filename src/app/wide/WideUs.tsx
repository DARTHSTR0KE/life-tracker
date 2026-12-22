import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, cx, Heading, IconBtn, SectionHead, TextLink } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { usePartnerNotes } from '../../data/hooks';
import { groupPartnerNotes } from '../../rules/partner';
import { dayAndMonth } from '../useDay';
import { DateRow, headline, type useUsActions } from '../us/UsParts';
import type { Us, UsRow } from '../us/useUs';
import type { World } from '../useWorld';
import { WorldScene } from '../WorldScene';
import css from './wideUs.module.css';

const SOON = 5;
const PAST = 4;
const pictureOf = (r: UsRow) => (r.day?.kind === 'movie_night' ? (r.day.apart ? 'movie_apart' : 'movie') : r.day?.kind === 'date_day' ? 'date' : 'visit') as 'movie' | 'movie_apart' | 'date' | 'visit';

/** The two of you on the laptop: one big scene, then what is coming, ideas and what has been. */
export function WideUs({ us, act, world }: { us: Us; act: ReturnType<typeof useUsActions>; world: World }) {
  const navigate = useNavigate();
  const ideas = groupPartnerNotes(usePartnerNotes()).ideas;
  const [lucky, setLucky] = useState<string | null>(null);
  const [allPast, setAllPast] = useState(false);
  const h = headline(us);
  const today = us.card.kind === 'next' && us.card.inDays === 0;
  const roll = () => {
    const rest = ideas.filter((i) => i.id !== lucky);
    setLucky((rest[Math.floor(Math.random() * rest.length)] ?? ideas[0])?.id ?? null);
  };
  const openIdea = () => (us.next ? navigate(`/us/days/${us.next.id}/plan`) : act.planIt());
  return (
    <div className={css.page}>
      <header className={css.hero}>
        <WorldScene world={world} activity="date" at={0.66} h={227} viewH={440} top={-20} />
        <div className={css.fade} />
        <Heading as="h1" className={cx(css.title, ui.shade)}>
          Us
        </Heading>
        <div className={css.main}>
          <Heading className={cx(css.headline, ui.shade)}>{h.title}</Heading>
          <p>{h.sub}</p>
          <div className={css.buttons}>
            {today ? (
              <>
                <Btn size="lg" icon="us" onClick={act.startDay}>
                  {us.live?.kind === 'date_day' ? 'Open the day' : 'Start the day'}
                </Btn>
                <Btn size="lg" ghost onClick={act.planIt}>
                  The plan
                </Btn>
              </>
            ) : (
              <Btn size="lg" onClick={act.planIt}>
                Plan it
              </Btn>
            )}
            <Btn size="lg" ghost icon="film" onClick={act.movieNight}>
              Start a movie night
            </Btn>
          </div>
        </div>
        {us.together !== null && (
          <p className={css.together}>
            <Heading as="span">{us.together.toLocaleString('en-IN')}</Heading>
            days together{us.since ? `, since ${us.since}` : ''}
          </p>
        )}
      </header>
      <div className={css.cols}>
        <section>
          <SectionHead title="Coming up" action={<TextLink onClick={act.add}>Add</TextLink>} />
          {us.coming.length ? (
            <ul className={css.rows}>
              {us.coming.slice(0, SOON).map((r) => (
                <DateRow key={r.id} r={r} onOpen={() => act.openRow(r)} />
              ))}
            </ul>
          ) : (
            <p className={ui.muted}>Nothing booked. Something small counts too.</p>
          )}
          <p className={css.links}>
            <TextLink to="/us/days">All special days</TextLink>
            <TextLink to="/us/plans">Trips and plans</TextLink>
          </p>
        </section>
        <section>
          <div className={css.ideasHead}>
            <Heading>Ideas for a day</Heading>
            {ideas.length > 1 && <IconBtn icon="dice" label="Pick an idea" size={24} onClick={roll} />}
          </div>
          <div className={css.ideas}>
            {ideas.map((i) => (
              <button key={i.id} type="button" className={cx(css.idea, i.id === lucky && css.lucky)} onClick={openIdea} aria-label={`${i.text}. Plan it`}>
                {i.text}
              </button>
            ))}
            {ideas.length === 0 && <p className={ui.muted}>Jot down small ones as they come.</p>}
          </div>
          <p className={css.links}>
            <TextLink to="/us/notes?group=ideas">Add an idea</TextLink>
            <TextLink to="/us/notes">Notes about {us.partner}</TextLink>
          </p>
        </section>
        <section>
          <SectionHead title="Been and done" action={us.been.length > PAST ? <TextLink onClick={() => setAllPast(!allPast)}>{allPast ? 'Fewer' : `All ${us.been.length}`}</TextLink> : undefined} />
          {us.been.length === 0 && <p className={ui.muted}>Your days will collect here.</p>}
          <ul className={css.been}>
            {us.been.slice(0, allPast ? undefined : PAST).map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => act.openRow(r)} aria-label={`${r.title}, ${dayAndMonth(r.date).join(' ')}`}>
                  <span className={css.pic}>
                    <WorldScene world={world} activity={pictureOf(r)} at={0.45} h={200} quiet />
                  </span>
                  <span className={css.beenName}>{r.title}</span>
                  <span className={ui.faint}>{dayAndMonth(r.date).join(' ')}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {act.sheets}
    </div>
  );
}
