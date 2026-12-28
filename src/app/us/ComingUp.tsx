// [46] Coming up: the month and what is planned, with the calendar's events between them. And what was.
import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Btn, TextLink } from '../../components/kit';
import { Card, ListPage } from '../../components/Page';
import { Resting } from '../../components/Resting';
import { useEventPlans, useNow, usePlans, useSettings, useSpecialDays } from '../../data/hooks';
import { useHidden } from '../../data/onlyMine';
import { ruleOf } from '../../data/settings';
import { nextOfEach, type EventPlan } from '../../rules/calendar';
import { daysBetween } from '../../rules/day';
import { comingPlans, plansOfDay, planSpan } from '../../rules/planTime';
import { onDate, titleOn } from '../../rules/specialDays';
import { count } from '../../rules/words';
import { useBack } from '../plans/PlanPage';
import { EventSheet } from '../plans/EventSheet';
import { isOn, isOuting, nights, startOf, type Outing } from '../plans/outings';
import { useWide } from '../../theme/useWide';
import { briefDay, fullDay } from '../useDay';
import { Month, type Dot } from './Month';
import { useUs } from './useUs';
import css from '../plans/plan.module.css';
import { time12 } from '../../rules/clock12';

interface Line {
  id: string;
  day: string;
  time: string | null;
  title: string;
  both?: boolean;
  /** From the phone's calendar. */
  cal?: boolean;
  open: () => void;
}
const FIRST = 4;
/** Events of the calendar are listed this many days ahead; the month shows the rest. */
const EVENTS_AHEAD = 31;
const short = (day: string, today: string) => briefDay(day).replace(daysBetween(today, day) < 45 && day >= today ? / \w+$/ : /^\w+ /, '');

/** The dot of a day in the month. */
export function useDots(): (day: string) => Dot {
  const { coming, been } = useUs();
  const settings = useSettings();
  const plans = usePlans();
  const events = useEventPlans();
  const special = useSpecialDays();
  const rule = ruleOf(settings);
  return useMemo(() => {
    const all = [...coming, ...been];
    return (day) => {
      const on = all.filter((o) => isOn(o, day));
      if (on.some((o) => o.who === 'both')) return 'both';
      return on.length || plansOfDay(plans, day, rule).length || plansOfDay(events, day, rule).length || onDate(special, day).length ? 'plan' : null;
    };
  }, [coming, been, plans, events, special, rule]);
}

export function ComingUp() {
  const us = useUs();
  const { today, coming, partner } = us;
  const wide = useWide();
  const navigate = useNavigate();
  const now = useNow(60_000);
  const settings = useSettings();
  const rule = ruleOf(settings);
  const events = useEventPlans();
  const special = useSpecialDays();
  const dot = useDots();
  const [params, setParams] = useSearchParams();
  const linked = params.get('open');
  const picked = params.get('day');
  const [month, setMonth] = useState((picked ?? today).slice(0, 7));
  const [all, setAll] = useState(false);
  const [eventId, setEventId] = useState<string | null>(null);
  if (linked) return <Navigate to={`/us/plan/${linked}`} replace />;
  if (params.has('add')) return <Navigate to="/us/plans/new" replace />;

  const ofOuting = (o: Outing): Line => ({ id: o.id, day: o.date, time: startOf(o), title: o.title, both: o.who === 'both', open: () => navigate(`/us/plan/${o.id}`) });
  const ofEvent = (p: EventPlan): Line => ({ id: p.id, day: p.start_date, time: p.time, title: p.title, cal: true, open: () => setEventId(p.id) });
  const byTime = (a: Line, b: Line) => a.day.localeCompare(b.day) || (a.time ?? '').localeCompare(b.time ?? '');
  const lines: Line[] = picked
    ? [
        ...onDate(special, picked)
          .filter((d) => !isOuting(d))
          .map((d): Line => ({ id: d.id, day: picked, time: null, title: titleOn(d, picked, partner), both: d.group === 'partner' || d.kind === 'anniversary', open: () => navigate(`/us/days/${d.id}`) })),
        ...[...coming, ...us.been].filter((o) => isOn(o, picked)).map((o) => ({ ...ofOuting(o), day: picked })),
        ...plansOfDay(events, picked, rule).map((e) => ({ ...ofEvent(e as EventPlan), day: picked })),
      ].sort(byTime)
    : [...coming.map(ofOuting), ...nextOfEach(comingPlans(events, now, rule)).filter((e) => daysBetween(today, planSpan(e, rule).first) <= EVENTS_AHEAD).map(ofEvent)].sort(byTime);
  const most = wide || all || picked || lines.length <= FIRST + 1 ? lines.length : FIRST;
  const pick = (day: string) => setParams(day === picked ? {} : { day }, { replace: true });

  return (
    <ListPage title="Everything ahead" sub={coming.length ? count(coming.length, 'plan') : 'Nothing planned yet'} back={wide ? '/us' : undefined} points picture="date" blur cols="1fr 1fr">
      <Card label="The month">
        <Month month={month} onMonth={setMonth} today={today} picked={picked} onPick={pick} dot={dot} />
      </Card>
      <Card label={picked ? fullDay(picked) : 'What’s next'} title={picked ? fullDay(picked) : undefined}>
        {lines.length > 0 ? (
          <Lines lines={lines.slice(0, most)} today={today} noDay={!!picked} />
        ) : (
          picked ? <p className={css.none}>Nothing on this day.</p> : <Resting>A trip, a film, a dinner: anything to look forward to.</Resting>
        )}
        <Btn block icon="plus" className={css.add} to={`/us/plans/new${picked && picked >= today ? `?day=${picked}` : ''}`}>
          Add a plan
        </Btn>
        <div className={css.after}>
          {most < lines.length && <TextLink onClick={() => setAll(true)}>{lines.length - most} more</TextLink>}
          {us.been.length > 0 && (
            <TextLink quiet to="/us/been">
              Been and done
            </TextLink>
          )}
        </div>
      </Card>
      {eventId && <EventSheet id={eventId} onClose={() => setEventId(null)} />}
    </ListPage>
  );
}

function Lines({ lines, today, noDay }: { lines: Line[]; today: string; noDay?: boolean }) {
  return (
    <ul className={css.list}>
      {lines.map((l) => (
        <li key={`${l.id}:${l.day}`}>
          <button type="button" className={css.come} onClick={l.open} aria-label={`${l.title}, ${fullDay(l.day)}${l.time ? `, ${time12(l.time)}` : ''}${l.both ? ', both of you' : ''}${l.cal ? ', from your calendar' : ''}`}>
            {!noDay && <span className={css.date}>{short(l.day, today)}</span>}
            <span className={css.words}>{l.title}</span>
            <span className={css.at}>{l.time ? time12(l.time) : 'all day'}</span>
            {l.both && (
              <span className={css.heart}>
                <Icon name="us" size={18} filled />
              </span>
            )}
            {l.cal && (
              <span className={css.cal}>
                <Icon name="cal" size={18} />
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** What has been, newest first. */
export function BeenAndDone() {
  const { been, today } = useUs();
  const hidden = useHidden();
  const navigate = useNavigate();
  const back = useBack('/us/plans');
  const [most, setMost] = useState(20);
  return (
    <ListPage title="Been and done" sub={been.length ? count(been.length, 'day', 'days') : 'Nothing yet'} back={back} picture="date" blur>
      <Card label="Been and done">
        {been.length ? (
          <Lines
            today={today}
            lines={been.slice(0, most).map((o) => ({ id: o.id, day: o.date, time: nights(o) ? count(nights(o) + 1, 'day') : startOf(o), title: [o.title, o.film].filter(Boolean).join(', '), both: o.who === 'both', open: () => navigate(`/us/plan/${o.id}`) }))}
          />
        ) : (
          <p className={css.none}>{hidden ? 'What you did ends up here.' : 'What you two and your friends did ends up here.'}</p>
        )}
        {been.length > most && (
          <TextLink className={css.quiet} onClick={() => setMost(most + 40)}>
            Older ones
          </TextLink>
        )}
      </Card>
    </ListPage>
  );
}
