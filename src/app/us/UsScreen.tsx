// [45] and, on the laptop, [81]: the next thing for both, and the way to everything about the two of them.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Btn, cx, Heading, TextLink } from '../../components/kit';
import { Card, ListPage } from '../../components/Page';
import { GoRow } from '../../components/rows';
import ui from '../../components/ui.module.css';
import { usePartnerNotes } from '../../data/hooks';
import { daysBetween } from '../../rules/day';
import { count } from '../../rules/words';
import { useWide } from '../../theme/useWide';
import { startOf } from '../plans/outings';
import { weekday } from '../plans/planText';
import { fullDay, shortDay } from '../useDay';
import { useDots } from './ComingUp';
import { dayRows, type DayRow } from './DaysPage';
import { useHidden } from '../../data/onlyMine';
import { Month } from './Month';
import { ideasFrom } from './NotesPage';
import { useUs, type Us } from './useUs';
import css from '../plans/plan.module.css';
import { time12 } from '../../rules/clock12';

export function UsScreen() {
  const us = useUs();
  const wide = useWide();
  const notes = usePartnerNotes();
  const { forDays, about } = ideasFrom(notes);
  const hidden = useHidden();
  const sub = us.coming.length ? `${count(us.coming.length, 'plan')} ahead` : 'Nothing ahead yet';
  if (wide) return <WideUs us={us} sub={sub} about={about} hidden={hidden} />;
  const bday = dayRows(us, 'friends').find((r) => r.inDays >= 0);
  return (
    <ListPage title="Plans" sub={sub} points picture={hidden ? 'plan' : 'date'}>
      <Card label="What’s next" className={css.next}>
        <Next us={us} />
      </Card>
      <Card label="Plans">
        <GoRow icon="cal" title="Everything ahead" note={us.coming.length || undefined} to="/us/plans" />
        <GoRow icon="gift" title="Birthdays" note={bday ? `${bday.title.split(/['’]s /)[0]}, ${bday.inDays > 1 ? count(bday.inDays, 'day') : bday.end}` : undefined} to="/us/days" />
        {!hidden && <GoRow icon="idea" title="Ideas for a day out" note={forDays.length || undefined} to="/us/ideas" />}
        {!hidden && <GoRow icon="us" title="The two of you" note={us.together !== null ? `Day ${us.together.toLocaleString('en-IN')}` : undefined} to="/us/two" />}
      </Card>
    </ListPage>
  );
}

const small = (s: string) => s[0].toLowerCase() + s.slice(1);

/** The next thing for both, or a kind nudge. */
function Next({ us, wide }: { us: Us; wide?: boolean }) {
  const navigate = useNavigate();
  const hidden = useHidden();
  const o = us.next;
  if (!o) {
    const free = us.free;
    return (
      <div className={wide ? css.wideNext : undefined}>
        <p className={css.nextWhen}>Nothing planned yet</p>
        <Heading as="h2" className={cx(css.nextTitle, wide && css.wideTitle)}>
          {free === us.today ? 'Free today?' : free ? `Free on ${weekday(free)}?` : 'A day out?'}
        </Heading>
        <p className={css.nextStops}>Something small counts too</p>
        <div className={css.buttons}>
          <Btn size="mid" to={`/us/plans/new?what=day_out${free ? `&day=${free}` : ''}`}>
            Plan a day
          </Btn>
          <Btn size="mid" line to={`/us/plans/new?what=${hidden ? 'cinema' : 'movie_night'}`}>
            {hidden ? 'Cinema' : 'Movie night'}
          </Btn>
        </div>
      </div>
    );
  }
  const live = us.live?.id === o.id;
  const time = startOf(o);
  const n = daysBetween(us.today, o.date);
  const when = live ? 'On right now' : n <= 0 ? `Today${time ? ` at ${time12(time)}` : ''}` : `Next, ${n === 1 ? 'tomorrow' : shortDay(o.date)}${time ? ` at ${time12(time)}` : ''}`;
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
              <span>{s.time && time12(s.time)}</span>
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

function WideUs({ us, sub, about, hidden }: { us: Us; sub: string; about: { id: string; text: string }[]; hidden: boolean }) {
  const navigate = useNavigate();
  const [month, setMonth] = useState(us.today.slice(0, 7));
  const dot = useDots();
  const rows = dayRows(us, 'two').filter((r) => r.inDays >= 0).slice(0, 2);
  const friends = dayRows(us, 'friends').filter((r) => r.inDays >= 0).slice(0, hidden ? 4 : 2);
  return (
    <ListPage title="Plans" sub={sub} picture={hidden ? 'plan' : 'date'}>
      <Card label="What’s next">
        <Next us={us} wide />
      </Card>
      <Card label="Coming up">
        <Month compact month={month} onMonth={setMonth} today={us.today} picked={null} onPick={(d) => navigate(`/us/plans?day=${d}`)} dot={dot} head={<TextLink to="/us/plans/new">Add a plan</TextLink>} />
        <TextLink quiet className={css.quiet} to="/us/plans">
          {us.coming.length ? `All ${count(us.coming.length, 'plan')}` : 'Coming up'}
        </TextLink>
      </Card>
      <Card label={hidden ? 'Birthdays' : 'Birthdays and the two of you'}>
        <DayList title="Birthdays" to="/us/days" rows={friends} />
        {!hidden && (
          <>
            <DayList title={us.together !== null ? `The two of you, day ${us.together.toLocaleString('en-IN')}` : 'The two of you'} to="/us/two" rows={rows} />
            <Link to="/us/notes" className={css.wideRow}>
              <span className={ui.cut}>Things about Ar</span>
              <span>{about.length || ''}</span>
            </Link>
          </>
        )}
        {!hidden && <TextLink to="/us/ideas">Ideas for a day out</TextLink>}
      </Card>
    </ListPage>
  );
}

function DayList({ title, to, rows }: { title: string; to: string; rows: DayRow[] }) {
  return (
    <>
      <div className={css.wideHead}>
        <Link to={to}>
          <Heading>{title}</Heading>
        </Link>
      </div>
      {rows.map((r) => (
        <Link key={r.key} to={r.to ?? to} className={css.wideRow}>
          <span className={ui.cut}>{r.title}</span>
          <span>{r.inDays <= 60 ? r.end : fullDay(r.date).replace(/^\w+ /, '')}</span>
        </Link>
      ))}
    </>
  );
}
