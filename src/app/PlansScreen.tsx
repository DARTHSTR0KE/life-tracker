import { useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Icon, type IconName } from '../components/Icon';
import { cx, Heading, IconBtn, TextLink } from '../components/kit';
import { ScenePic } from '../components/ScenePic';
import { ScreenHeader } from '../components/ScreenHeader';
import ui from '../components/ui.module.css';
import type { Plan } from '../data/db';
import { useEventPlans, useNow, usePlans, useSettings, useSpecialDays, useTodayKey } from '../data/hooks';
import { ruleOf } from '../data/settings';
import { nextOfEach, type EventPlan } from '../rules/calendar';
import { daysBetween } from '../rules/day';
import { partnerName } from '../rules/partner';
import { kindOf, sceneOf, withPartner } from '../rules/planKinds';
import { comingPlans, plansOfDay, planSpan } from '../rules/planTime';
import { monthGrid } from '../rules/plans';
import { onDate, titleOn } from '../rules/specialDays';
import type { PlanScene } from '../scenes/plans';
import { inDays, planIcon, planNote } from './plans/planText';
import { eventIcon, EventSheet } from './plans/EventSheet';
import { PlanSheet } from './plans/PlanSheet';
import css from './plans/plans.module.css';
import s from './special.module.css';

const at = (date: string) => new Date(`${date}T00:00:00Z`);
const DAY = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const longDay = (day: string) => DAY.format(at(day)).replace(',', '');
const MONTH = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const shiftMonth = (m: string, n: number) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1)).toISOString().slice(0, 7);
/** This many days count as "This week". */
const WEEK = 7;

interface Item {
  id: string;
  /** App day it starts (or today, when it already has). */
  day: string;
  title: string;
  note: string;
  scene: PlanScene | null;
  pair: boolean;
  icon: IconName;
  /** From the phone's calendar. */
  cal?: boolean;
  open: () => void;
}

/** Coming up: his plans by date, with the next one as a scene. Or a month. Plans change no points. */
export function PlansScreen() {
  const today = useTodayKey();
  const now = useNow(60_000);
  const plans = usePlans();
  const special = useSpecialDays();
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const rule = ruleOf(settings);
  const [month, setMonth] = useState<string | null>(null);
  const [picked, setPicked] = useState(today);
  // A link to one plan opens it; "?add=1" opens an empty one.
  const [params, setParams] = useSearchParams();
  const said = useLocation().state as { title?: string } | null;
  const linked = plans.find((p) => p.id === params.get('open'));
  const [editing, setEditing] = useState<Plan | 'new' | null>(params.get('add') ? 'new' : null);

  const toItem = (p: Plan): Item => {
    const first = planSpan(p, rule).first;
    return { id: p.id, day: first < today ? today : first, title: p.title, note: planNote(p, today, rule), scene: sceneOf(p), pair: withPartner(p), icon: planIcon(p), open: () => setEditing(plans.find((x) => x.id === p.id) ?? p) };
  };
  const events = useEventPlans();
  const [eventId, setEventId] = useState<string | null>(null);
  const eventItem = (p: EventPlan): Item => {
    const first = planSpan(p, rule).first;
    return { id: p.id, day: first < today ? today : first, title: p.title, note: planNote(p, today, rule), scene: sceneOf(p), pair: false, icon: eventIcon(p), cal: true, open: () => setEventId(p.id) };
  };
  const coming = comingPlans(plans, now, rule);
  // The big picture is the next trip, or the next thing that has one.
  const star = coming.find((p) => kindOf(p) === 'trip' && sceneOf(p) && planSpan(p, rule).first >= today) ?? coming.find((p) => sceneOf(p) && !p.repeat_weekly);
  const hero = star && toItem(star);
  // His plans and his calendar together, by date; something that comes every day is there once.
  const from = new Map(plans.map((p) => [p.id, p]));
  const rest = comingPlans<Plan | EventPlan>([...coming, ...nextOfEach(comingPlans(events, now, rule))], now, rule)
    .filter((p) => p.id !== star?.id)
    .map((p) => ('cal' in p ? eventItem(p) : toItem(coming.find((c) => c.id === p.id) ?? from.get(p.id)!)));
  const [week, later] = [rest.filter((i) => daysBetween(today, i.day) < WEEK), rest.filter((i) => daysBetween(today, i.day) >= WEEK)];

  return (
    <>
      <ScreenHeader
        title="Coming up"
        backTo="/us"
        aside={
          <div className={css.asideBtns}>
            <IconBtn icon={month ? 'tasks' : 'cal'} label={month ? 'Show the list' : 'Show the month'} onClick={() => setMonth(month ? null : today.slice(0, 7))} />
            <button type="button" className={css.plus} aria-label="Add a plan" onClick={() => setEditing('new')}>
              <Icon name="plus" size={24} weight={2.6} />
            </button>
          </div>
        }
      />
      <div className={css.page}>
        {!month && hero && star && (
          <button type="button" className={cx(ui.big, css.hero)} onClick={hero.open}>
            <ScenePic scene={hero.scene!} pair={hero.pair} w={350} h={196} big />
            <span className={css.heroFade} />
            <span className={css.heroWords}>
              <Heading as="span" size="title">
                {star.title}, {inDays(daysBetween(today, hero.day))}
              </Heading>
              <span>{[longDay(planSpan(star, rule).first), star.time].filter(Boolean).join(', ')}</span>
            </span>
          </button>
        )}
        {!month && coming.length + rest.length === 0 && (
          <p className={s.empty}>
            Nothing planned yet. A trip, a film, a dinner: anything to look forward to. <TextLink onClick={() => setEditing('new')}>Add a plan</TextLink>
          </p>
        )}
        {!month && week.length > 0 && <Group title="This week" items={week} />}
        {!month && later.length > 0 && <Group title="Later" items={later} />}
        {month && <Month month={month} onMonth={setMonth} today={today} picked={picked} onPick={setPicked} dots={(d) => ({ plans: plansOfDay(plans, d, rule).length + plansOfDay(events, d, rule).length, special: onDate(special, d).length })} />}
        {month && (
          <>
            <h2 className={s.month}>{longDay(picked)}</h2>
            <ul className={css.rows}>
              {onDate(special, picked).map((d) => (
                <li key={d.id} className={css.row}>
                  <span className={css.pic} data-plain>
                    <Icon name={d.kind === 'birthday' ? 'cake' : d.kind === 'movie_night' ? 'film' : d.kind === 'other' ? 'star' : 'us'} />
                  </span>
                  <span className={ui.grow}>
                    <span className={css.rowTitle}>{titleOn(d, picked, partner)}</span>
                    <span className={css.rowNote}>Special day</span>
                  </span>
                </li>
              ))}
              {plansOfDay(plans, picked, rule).map((p) => (
                <Row key={p.id} i={toItem(p)} />
              ))}
              {plansOfDay(events, picked, rule).map((p) => (
                <Row key={p.id} i={eventItem(p)} />
              ))}
            </ul>
            {plansOfDay(plans, picked, rule).length + plansOfDay(events, picked, rule).length + onDate(special, picked).length === 0 && <p className={s.empty}>Nothing on this day.</p>}
            <TextLink onClick={() => setEditing('new')}>Add a plan on this day</TextLink>
          </>
        )}
      </div>
      {eventId && <EventSheet id={eventId} onClose={() => setEventId(null)} />}
      <PlanSheet
        open={editing !== null || !!linked}
        plan={editing && editing !== 'new' ? editing : editing ? undefined : linked}
        initialDate={month ? picked : undefined}
        title={said?.title}
        onClose={() => {
          setEditing(null);
          if (params.size) setParams({}, { replace: true });
        }}
      />
    </>
  );
}

const Group = ({ title, items }: { title: string; items: Item[] }) => (
  <section className={css.group} aria-label={title}>
    <Heading>{title}</Heading>
    <ul className={css.rows}>
      {items.map((i) => (
        <Row key={i.id} i={i} />
      ))}
    </ul>
  </section>
);

function Row({ i }: { i: Item }) {
  return (
    <li>
      <button type="button" className={css.row} onClick={i.open} aria-label={`${i.title}, ${i.note}${i.cal ? ', from your calendar' : ''}`}>
        <span className={css.pic} data-plain={i.scene ? undefined : true}>
          {i.scene ? <ScenePic scene={i.scene} pair={i.pair} w={66} h={50} /> : <Icon name={i.icon} />}
        </span>
        <span className={ui.grow}>
          <span className={cx(css.rowTitle, ui.cut)}>{i.title}</span>
          <span className={cx(css.rowNote, ui.cut)}>{i.note}</span>
        </span>
        {i.cal && <Icon name="cal" size={18} />}
      </button>
    </li>
  );
}

function Month({ month, onMonth, today, picked, onPick, dots }: { month: string; onMonth: (m: string) => void; today: string; picked: string; onPick: (d: string) => void; dots: (day: string) => { plans: number; special: number } }) {
  const days = useMemo(() => monthGrid(month).flat(), [month]);
  return (
    <>
      <div className={s.monthNav}>
        <IconBtn icon="back" size={22} label="Previous month" onClick={() => onMonth(shiftMonth(month, -1))} />
        <h2 className={s.month}>{MONTH.format(at(`${month}-01`))}</h2>
        <IconBtn icon="chev" size={22} label="Next month" onClick={() => onMonth(shiftMonth(month, 1))} />
      </div>
      <div className={s.grid} role="grid" aria-label={MONTH.format(at(`${month}-01`))}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i} className={s.dow} aria-hidden>
            {d}
          </span>
        ))}
        {days.map((d, i) => {
          if (!d) return <span key={`x${i}`} />;
          const n = dots(d);
          return (
            <button
              key={d}
              type="button"
              className={cx(s.cell, d === today && s.cellToday, d === picked && s.cellPicked)}
              aria-pressed={d === picked}
              aria-label={`${longDay(d)}${n.plans ? `, ${n.plans} plan${n.plans > 1 ? 's' : ''}` : ''}${n.special ? `, ${n.special} special day${n.special > 1 ? 's' : ''}` : ''}`}
              onClick={() => onPick(d)}
            >
              <span>{Number(d.slice(8))}</span>
              <span className={s.dots} aria-hidden>
                {n.plans > 0 && <span className={s.dot} />}
                {n.special > 0 && <span className={s.dotSpecial} />}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
