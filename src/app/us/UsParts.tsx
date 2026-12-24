import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Btn, cx, Heading } from '../../components/kit';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import type { Plan, SpecialDay } from '../../data/db';
import type { SpecialKind } from '../../rules/notify';
import { MovieSheet } from '../MovieSheet';
import { PlanSheet } from '../plans/PlanSheet';
import { SpecialDaySheet } from '../SpecialDaySheet';
import { fullDay } from '../useDay';
import type { Us, UsRow } from './useUs';
import css from './us.module.css';

const MONTH = new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'UTC' });

/** The headline of Us: the next date day, or a kind nudge. */
export function headline(us: Us): { title: string; sub: string } {
  if (us.card.kind === 'suggest') return { title: 'No date day yet', sub: us.card.inDays === 0 ? 'Free today?' : `Free on ${fullDay(us.card.date)}?` };
  const { inDays, date, title } = us.card;
  const time = us.next ? (us.next.time ?? us.next.plan.find((p) => p.time)?.time) : null;
  return { title: `${title} ${inDays === 0 ? 'today' : inDays === 1 ? 'tomorrow' : `in ${inDays} days`}`, sub: [fullDay(date), time].filter(Boolean).join(', ') };
}

/** Adding and editing from Us, and the two main buttons. */
export function useUsActions(us: Us) {
  const navigate = useNavigate();
  const [day, setDay] = useState<{ day?: SpecialDay; kind?: SpecialKind; date?: string } | null>(null);
  const [plan, setPlan] = useState<Plan | 'new' | null>(null);
  const [movie, setMovie] = useState<SpecialDay | null>(null);
  const [asking, setAsking] = useState(false);
  const addDateDay = () => setDay({ kind: 'date_day', date: us.card.kind === 'suggest' ? us.card.date : undefined });
  return {
    planIt: () => (us.next ? navigate(`/us/days/${us.next.id}/plan`) : addDateDay()),
    startDay: () => us.next && navigate(`/live/${us.next.id}?start=1`),
    movieNight: () => (us.live?.kind === 'movie_night' ? navigate(`/live/${us.live.id}`) : us.movie ? setMovie(us.movie) : setDay({ kind: 'movie_night', date: us.today })),
    add: () => setAsking(true),
    openRow: (r: UsRow) => {
      if (r.plan) setPlan(r.plan);
      else if (r.day?.kind === 'date_day' && r.date >= us.today) navigate(`/us/days/${r.id}/plan`);
      else if (r.day?.kind === 'movie_night' && r.date === us.today) setMovie(r.day);
      else setDay({ day: r.day });
    },
    sheets: (
      <>
        {day && <SpecialDaySheet open day={day.day} initialKind={day.kind} initialDate={day.date} onClose={() => setDay(null)} />}
        {plan && <PlanSheet open plan={plan === 'new' ? undefined : plan} onClose={() => setPlan(null)} />}
        {movie && <MovieSheet day={movie} onClose={() => setMovie(null)} />}
        <Sheet open={asking} title="Add something" onClose={() => setAsking(false)}>
          <div className={ui.stack}>
            {(
              [
                ['us', 'A date day', addDateDay],
                ['film', 'A movie night', () => setDay({ kind: 'movie_night' })],
                ['pin', 'A trip or a plan', () => setPlan('new')],
                ['cake', 'A birthday or another day', () => setDay({ kind: 'birthday' })],
              ] as const
            ).map(([icon, label, run]) => (
              <Btn
                key={label}
                ghost
                block
                icon={icon}
                onClick={() => {
                  setAsking(false);
                  run();
                }}
              >
                {label}
              </Btn>
            ))}
          </div>
        </Sheet>
      </>
    ),
  };
}

/** One line with its date in front. */
export function DateRow({ r, onOpen }: { r: UsRow; onOpen: () => void }) {
  return (
    <li>
      <button type="button" className={css.row} onClick={onOpen} aria-label={`${r.title}, ${fullDay(r.date)}`}>
        <span className={css.date} aria-hidden>
          <Heading as="span" className={css.dayNo}>
            {Number(r.date.slice(8))}
          </Heading>
          <span>{MONTH.format(new Date(`${r.date}T00:00:00Z`))}</span>
        </span>
        <span className={ui.grow}>
          <span className={cx(css.rowTitle)}>{r.title}</span>
          <span className={css.rowNote}>{r.note}</span>
        </span>
        <Icon name={r.icon} size={20} />
      </button>
    </li>
  );
}
