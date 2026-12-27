// [45] and, on the laptop, [81]: the next thing for both, and the way to everything about the two of them.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Btn, cx, Heading, TextLink } from '../../components/kit';
import { Card, ListPage } from '../../components/Page';
import { GoRow } from '../../components/rows';
import ui from '../../components/ui.module.css';
import { usePartnerNotes } from '../../data/hooks';
import { nextRoundDay } from '../../rules/outing';
import { daysBetween } from '../../rules/day';
import { count } from '../../rules/words';
import { useWide } from '../../theme/useWide';
import { startOf } from '../plans/outings';
import { weekday } from '../plans/planText';
import { fullDay, shortDay } from '../useDay';
import { useDots } from './ComingUp';
import { dayRows } from './DaysPage';
import { Month } from './Month';
import { ideasFrom } from './NotesPage';
import { useUs, type Us } from './useUs';
import css from '../plans/plan.module.css';

export function UsScreen() {
  const us = useUs();
  const wide = useWide();
  const notes = usePartnerNotes();
  const { forDays, about } = ideasFrom(notes);
  const sub = us.together !== null ? `Day ${us.together.toLocaleString('en-IN')} together` : 'The two of you';
  if (wide) return <WideUs us={us} sub={sub} about={about} />;
  const round = us.since ? nextRoundDay(us.since, us.today) : null;
  return (
    <ListPage title="Us" sub={sub} points picture="date">
      <Card label="What’s next" className={css.next}>
        <Next us={us} />
      </Card>
      <Card label="The two of you">
        <GoRow icon="cal" title="Coming up" note={us.coming.length ? count(us.coming.length, 'plan') : undefined} to="/us/plans" />
        <GoRow icon="us" title="Special days" note={round ? `Day ${round.n.toLocaleString('en-IN')} is ${round.inDays ? 'next' : 'today'}` : undefined} to="/us/days" />
        <GoRow icon="note" title="Things about Ar" note={about.length || undefined} to="/us/notes" />
        <GoRow icon="idea" title="Ideas for a day out" note={forDays.length || undefined} to="/us/ideas" />
      </Card>
    </ListPage>
  );
}

const small = (s: string) => s[0].toLowerCase() + s.slice(1);

/** The next thing for both, or a kind nudge. */
function Next({ us, wide }: { us: Us; wide?: boolean }) {
  const navigate = useNavigate();
  const o = us.next;
  if (!o) {
    const free = us.free;
    return (
      <div className={wide ? css.wideNext : undefined}>
        <p className={css.nextWhen}>Nothing for the two of you yet</p>
        <Heading as="h2" className={cx(css.nextTitle, wide && css.wideTitle)}>
          {free === us.today ? 'Free today?' : free ? `Free on ${weekday(free)}?` : 'A day for you two?'}
        </Heading>
        <p className={css.nextStops}>Something small counts too</p>
        <div className={css.buttons}>
          <Btn size="mid" to={`/us/plans/new?what=day_out${free ? `&day=${free}` : ''}`}>
            Plan a day
          </Btn>
          <Btn size="mid" line to="/us/plans/new?what=movie_night">
            Movie night
          </Btn>
        </div>
      </div>
    );
  }
  const live = us.live?.id === o.id;
  const time = startOf(o);
  const n = daysBetween(us.today, o.date);
  const when = live ? 'On right now' : n <= 0 ? `Today${time ? ` at ${time}` : ''}` : `Next, ${n === 1 ? 'tomorrow' : shortDay(o.date)}${time ? ` at ${time}` : ''}`;
  const about = [o.film, o.place, o.what === 'movie_night' && o.apart && 'Each at home'].filter(Boolean).join(', ');
  const stops = o.stops.map((s, i) => (i ? small(s.title) : s.title));
  const day = o.what === 'day_out' || o.what === 'trip';
  const today = n <= 0 && o.table === 'day';
  return (
    <div className={wide ? css.wideNext : undefined}>
      <p className={css.nextWhen}>{when}</p>
      <Heading as="h2" className={cx(css.nextTitle, wide && css.wideTitle)}>
        {o.title}
      </Heading>
      {wide && o.stops.length > 0 ? (
        <ul className={css.wideStops}>
          {o.stops.slice(0, 3).map((s) => (
            <li key={s.id}>
              <span>{s.time}</span>
              <span className={ui.cut}>{s.title}</span>
            </li>
          ))}
        </ul>
      ) : (
        (stops.length > 0 || about) && <p className={cx(css.nextStops, ui.cut)}>{stops.length ? stops.slice(0, 3).join(', ') : about}</p>
      )}
      <div className={css.buttons}>
        {live || today ? (
          <Btn size="mid" onClick={() => navigate(live ? `/us/live/${o.id}` : `/us/live/${o.id}?start=1`)}>
            {live ? 'Open it' : o.what === 'movie_night' ? 'Start the film' : 'Start the day'}
          </Btn>
        ) : (
          <Btn size="mid" to={`/us/plan/${o.id}`}>
            {day ? 'See the day' : 'See the plan'}
          </Btn>
        )}
        <Btn size="mid" line to={today && !live ? `/us/plan/${o.id}` : `/us/plan/${o.id}/edit`}>
          {today && !live ? 'The plan' : 'Change'}
        </Btn>
      </div>
    </div>
  );
}

function WideUs({ us, sub, about }: { us: Us; sub: string; about: { id: string; text: string }[] }) {
  const navigate = useNavigate();
  const [month, setMonth] = useState(us.today.slice(0, 7));
  const dot = useDots();
  const rows = dayRows(us).filter((r) => r.inDays >= 0).slice(0, 2);
  return (
    <ListPage title="Us" sub={sub} picture="date">
      <Card label="What’s next">
        <Next us={us} wide />
      </Card>
      <Card label="Coming up">
        <Month compact month={month} onMonth={setMonth} today={us.today} picked={null} onPick={(d) => navigate(`/us/plans?day=${d}`)} dot={dot} head={<TextLink to="/us/plans/new">Add a plan</TextLink>} />
        <TextLink quiet className={css.quiet} to="/us/plans">
          {us.coming.length ? `All ${count(us.coming.length, 'plan')}` : 'Coming up'}
        </TextLink>
      </Card>
      <Card label="The two of you">
        <div className={css.wideHead}>
          <Link to="/us/days">
            <Heading>Special days</Heading>
          </Link>
        </div>
        {rows.map((r) => (
          <Link key={r.key} to={r.to ?? '/us/days'} className={css.wideRow}>
            <span className={ui.cut}>{r.title}</span>
            <span>{r.inDays <= 60 ? r.end : fullDay(r.date).replace(/^\w+ /, '')}</span>
          </Link>
        ))}
        <div className={css.wideHead}>
          <Link to="/us/notes">
            <Heading>Things about Ar</Heading>
          </Link>
          <span className={css.wideCount}>{about.length || ''}</span>
        </div>
        {about.slice(0, 2).map((n) => (
          <Link key={n.id} to="/us/notes" className={css.wideRow}>
            <span className={ui.cut}>{n.text}</span>
          </Link>
        ))}
        <TextLink to="/us/ideas">Ideas for a day out</TextLink>
      </Card>
    </ListPage>
  );
}
