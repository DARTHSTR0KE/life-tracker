// One plan: [51] a day with its stops, [54] a trip, and the plain rest.
import { useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Btn, TextLink, Tick } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { End, GoRow, Row, Stepper, Switch } from '../../components/rows';
import { Sheet } from '../../components/Sheet';
import { useNow, useSettings, useTasks, useTodayKey } from '../../data/hooks';
import { NOTHING } from '../../data/outcome';
import { saveStops, saveTravel, setTickets, tickStop } from '../../data/outingRepo';
import { onMyWay } from '../../data/plansRepo';
import { ruleOf } from '../../data/settings';
import { clearTheDay, setPlanFinal } from '../../data/specialDaysRepo';
import { daysBetween, istClock } from '../../rules/day';
import { shift } from '../../rules/myDay';
import { TRAVEL_STEP } from '../../rules/outing';
import { WAY_NAME } from '../../rules/planKinds';
import { NOTES } from '../../rules/notes';
import { planSpan, shortName } from '../../rules/planTime';
import { hmToMin, minToHm } from '../../rules/route';
import { clearedTo, jobsDueOn } from '../../rules/specialDays';
import { inWords } from '../../rules/words';
import type { Who } from '../../rules/who';
import { useFeedback } from '../feedback';
import { shortDay } from '../useDay';
import { nights, startOf, type Outing } from './outings';
import { weekday } from './planText';
import { Stops, stopNote } from './Stops';
import { useOuting } from './useOuting';
import css from './plan.module.css';
import { span12, time12 } from '../../rules/clock12';

/** He is asked this long before he has to leave. */
const ASK_BEFORE = NOTES.leave;
export const WHO_WORDS: Record<Who, string> = { me: 'just you', both: 'both of you', friends: 'with friends' };
/** Back to where he came from; opened from outside: to Coming up. */
export function useBack(to: string): () => void {
  const navigate = useNavigate();
  const first = useLocation().key === 'default';
  return () => (first ? navigate(to, { replace: true }) : navigate(-1));
}

export function PlanPage() {
  const o = useOuting(useParams().id);
  if (o === undefined) return null;
  if (!o) return <Navigate to="/us/plans" replace />;
  if (o.started && o.table === 'day') return <Navigate to={`/us/live/${o.id}`} replace />;
  return o.what === 'trip' ? <Trip o={o} /> : <Day o={o} />;
}

const whoText = (o: Outing) => (o.quiet ? '' : o.name && o.who === 'friends' ? `with ${o.name}` : WHO_WORDS[o.who]);
const inWordsAhead = (n: number, day: string) => (n < 0 ? '' : n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 7 ? `on ${weekday(day)}` : `in ${n} days`);

function Day({ o }: { o: Outing }) {
  const navigate = useNavigate();
  const back = useBack('/us/plans');
  const today = useTodayKey();
  const tasks = useTasks();
  const settings = useSettings();
  const report = useFeedback((s) => s.report);
  const [adding, setAdding] = useState(false);
  const [way, setWay] = useState(false);
  const now = useNow(60_000);
  const past = !!o.plan ? planSpan(o.plan, ruleOf(settings)).to <= now.getTime() : o.date < today;
  const isToday = o.date === today;
  const begins = startOf(o);
  const dayOut = o.what === 'day_out';
  const jobs = o.table === 'day' && !past ? jobsDueOn(tasks, o.date) : [];
  const ticking = isToday && o.stops.length > 0;
  const c = istClock(now);
  const clock = minToHm(c.hour * 60 + c.minute);
  // The day's own button: settle it, start it, or be off.
  const main = past
    ? null
    : o.table === 'day' && isToday
      ? { label: o.what === 'movie_night' ? (o.apart ? 'Press play together' : 'Start the film') : 'Start the day', run: () => navigate(`/us/live/${o.id}?start=1`) }
      : o.table === 'day' && dayOut
        ? o.settled
          ? { label: 'It’s settled', done: true, run: () => void setPlanFinal(o.id, false) }
          : { label: 'That’s the day', run: () => void setPlanFinal(o.id, true).then(back) }
        : isToday && o.leave && !o.left && begins && clock < begins
          ? { label: 'On my way', run: () => void onMyWay(o.id).then(back) }
          : null;
  const rows = [
    !dayOut || !o.stops.length ? begins && { k: 'When', v: o.endTime ? span12(hmToMin(begins), hmToMin(o.endTime)) : time12(begins) } : null,
    o.film && { k: 'Film', v: o.film },
    o.what === 'movie_night' && o.who === 'both' && { k: 'Where', v: o.apart ? 'Each at home' : 'Same sofa' },
    o.place && { k: 'Where', v: o.place },
    o.weekly && { k: 'Again', v: `Every ${weekday(o.date)}` },
  ].filter((r): r is { k: string; v: string } => !!r);

  return (
    <CardPage picture={o.picture} back={back} say={o.title} sub={[shortDay(o.date), nights(o) ? `${inWords(nights(o) + 1).toLowerCase()} days` : '', whoText(o)].filter(Boolean).join(', ')}>
      {ticking ? (
        <ul className={css.liveTicks} aria-label="Stops">
          {o.stops.map((s) => (
            <li key={s.id}>
              <Tick done={!!s.done} label={s.title} onChange={() => void tickStop(o, s.id)} />
              <span className={css.words}>
                <span className={s.done ? css.did : undefined}>{s.title}</span>
                <small>{[s.time && time12(s.time), stopNote(s, o.date)].filter(Boolean).join(', ')}</small>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        (o.stops.length > 0 || dayOut || adding) && <Stops stops={o.stops} day={o.date} change={(stops) => void saveStops(o, stops)} adding={adding} onAdded={() => setAdding(false)} />
      )}
      {ticking && adding && <Stops stops={[]} day={o.date} change={(s) => void saveStops(o, [...o.stops, ...s])} adding onAdded={() => setAdding(false)} />}
      {rows.length > 0 && (
        <div className={css.facts}>
          {rows.map((r) => (
            <Row key={r.k} title={r.k}>
              <End strong>{r.v}</End>
            </Row>
          ))}
          {o.tickets !== null && (
            <Row title="Tickets booked">
              <Switch on={o.tickets} label="Tickets booked" onChange={(on) => void setTickets(o.id, on)} />
            </Row>
          )}
          {o.bag && <PackRow o={o} />}
        </div>
      )}
      {!past && begins && (o.leave || dayOut) && (
        <button type="button" className={css.leave} onClick={() => setWay(true)}>
          {o.leave && <span className={css.leaveAt}>{time12(o.leave)}</span>}
          <span>
            {o.leave ? 'Leave the house' : 'How long to get there?'}
            <small>{o.leave ? `${o.travel ? `${o.travel} minutes to get there. ` : ''}I’ll ask at ${time12(shift(o.leave, -ASK_BEFORE))}.` : 'Then I say when to leave the house.'}</small>
          </span>
        </button>
      )}
      {main && (
        <Btn block size="lg" className={css.save} ghost={'done' in main} icon={'done' in main ? 'tick' : undefined} onClick={main.run}>
          {main.label}
        </Btn>
      )}
      <div className={css.links}>
        {(dayOut || o.stops.length > 0) && !past && <TextLink onClick={() => setAdding(true)}>Add a stop</TextLink>}
        <TextLink to={`/us/plan/${o.id}/edit`}>Change{dayOut || o.stops.length ? '' : ' the plan'}</TextLink>
        {jobs.length > 0 && (
          <TextLink
            quiet
            onClick={async () => {
              const undo = await clearTheDay(o.date);
              report(NOTHING, { undo });
            }}
          >
            Move {jobs.length === 1 ? 'one task' : `${jobs.length} tasks`} to {weekday(clearedTo(o.date))}
          </TextLink>
        )}
      </div>
      {way && (
        <Sheet open title="How long to get there?" onClose={() => setWay(false)}>
          <Row title="On the way" small={o.leave ? `Leave the house at ${time12(o.leave)}` : 'From your door to the first stop'}>
            <Stepper label="Minutes to get there" value={o.travel ? `${o.travel} min` : 'Not set'} less={o.travel ? () => void saveTravel(o, o.travel! - TRAVEL_STEP || null) : null} more={() => void saveTravel(o, Math.min(300, (o.travel ?? 10) + TRAVEL_STEP))} />
          </Row>
          <Btn block size="lg" className={css.save} onClick={() => setWay(false)}>
            Done
          </Btn>
        </Sheet>
      )}
    </CardPage>
  );
}

const packed = (o: Outing) => (o.bag ?? []).filter((b) => b.done).length;
const packLine = (o: Outing) => {
  const bag = o.bag ?? [];
  return (bag.some((b) => !b.done) ? bag.filter((b) => !b.done) : bag).slice(0, 3).map((b, i) => (i ? b.title.toLowerCase() : b.title)).join(', ');
};
const PackRow = ({ o }: { o: Outing }) => <GoRow line title="Pack" small={packLine(o) || undefined} note={o.bag?.length ? `${packed(o)} of ${o.bag.length}` : 'Start a list'} to={`/us/plan/${o.id}/bag`} />;

/** [54] "Goa, tomorrow": when to leave, tickets, what to pack. */
function Trip({ o }: { o: Outing }) {
  const back = useBack('/us/plans');
  const navigate = useNavigate();
  const today = useTodayKey();
  const place = shortName(o.plan!);
  const n = daysBetween(today, o.date);
  const last = o.endDate ?? o.date;
  const over = last < today;
  const say = over ? place : n < 0 ? `In ${place}` : n <= 1 ? `${place}, ${inWordsAhead(n, o.date)}` : place;
  const long = nights(o);
  const left = (o.bag ?? []).length - packed(o);
  const canGo = !over && n === 0 && !!o.time && !o.left;
  return (
    <CardPage picture={n > 0 && n <= 1 ? 'pack' : o.picture} back={back} say={say} sub={[n > 1 || over ? `${shortDay(o.date)}${long ? ` to ${shortDay(last)}` : ''}` : long ? `${inWords(long + 1)} days` : 'There and back', whoText(o)].filter(Boolean).join(', ')}>
      <div className={css.facts}>
        {(o.leave || o.time) && <Row title={o.leave ? `Leave by ${time12(o.leave)}` : `Sets off at ${time12(o.time!)}`} small={[o.leave && o.time && `${WAY_NAME[o.goingBy ?? 'flight']} at ${time12(o.time)}`, o.place !== place && o.place].filter(Boolean).join(', ') || undefined} />}
        {(o.endTime || o.endDate) && (
          <Row title="Back">
            <End strong>{[o.endDate && weekday(o.endDate), o.endTime && time12(o.endTime)].filter(Boolean).join(', ')}</End>
          </Row>
        )}
        {!over && (
          <Row title="Tickets booked">
            <Switch on={!!o.tickets} label="Tickets booked" onChange={(on) => void setTickets(o.id, on)} />
          </Row>
        )}
        <PackRow o={o} />
      </div>
      {o.stops.length > 0 && <Stops stops={o.stops} day={o.date} change={(stops) => void saveStops(o, stops)} adding={false} onAdded={() => {}} />}
      {canGo ? (
        <Btn block size="lg" className={css.save} onClick={() => void onMyWay(o.id).then(back)}>
          On my way
        </Btn>
      ) : (
        !over && (
          <Btn block size="lg" className={css.save} onClick={() => navigate(`/us/plan/${o.id}/bag`)}>
            {!o.bag?.length ? 'Start packing' : left ? 'Finish packing' : 'All packed'}
          </Btn>
        )
      )}
      <div className={css.links}>
        <TextLink to={`/us/plan/${o.id}/edit`}>Change the plan</TextLink>
      </div>
    </CardPage>
  );
}
