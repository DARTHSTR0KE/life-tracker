import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { ScreenHeader } from '../components/ScreenHeader';
import { Segmented } from '../components/Segmented';
import ui from '../components/ui.module.css';
import type { Plan } from '../data/db';
import { usePlans, useSettings, useSpecialDays, useTodayKey } from '../data/hooks';
import { daysBetween } from '../rules/day';
import { partnerName } from '../rules/partner';
import { monthGrid, planWhen, plansOn, upcomingPlans } from '../rules/plans';
import { onDate, titleOn } from '../rules/specialDays';
import { PlanSheet } from './PlanSheet';
import s from './special.module.css';

const at = (date: string) => new Date(`${date}T00:00:00Z`);
const DAY = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const MONTH = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const shiftMonth = (m: string, n: number) => {
  const d = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};

/** Plans: trips and events, as a day list or a month. Plans change no points. */
export function PlansScreen() {
  const today = useTodayKey();
  const plans = usePlans();
  const special = useSpecialDays();
  const partner = partnerName(useSettings().partnerName);
  const [view, setView] = useState<'list' | 'month'>('list');
  const [month, setMonth] = useState(today.slice(0, 7));
  const [picked, setPicked] = useState(today);
  // A link to one plan opens it.
  const [params, setParams] = useSearchParams();
  const linked = plans.find((p) => p.id === params.get('open'));
  const [editing, setEditing] = useState<Plan | 'new' | null>(null);

  // Day list: each plan under the day it starts (or today, for one already running).
  const days = useMemo(() => {
    const out: { day: string; items: Plan[] }[] = [];
    for (const p of upcomingPlans(plans, today)) {
      const day = p.start_date < today ? today : p.start_date;
      let g = out.find((x) => x.day === day);
      if (!g) out.push((g = { day, items: [] }));
      g.items.push(p);
    }
    return out.sort((a, b) => a.day.localeCompare(b.day));
  }, [plans, today]);

  const pickedPlans = plansOn(plans, picked);
  const pickedSpecial = onDate(special, picked);

  const row = (p: Plan) => (
    <li key={p.id}>
      <button type="button" className={s.row} onClick={() => setEditing(p)} aria-label={`${p.title}, ${planWhen(p)}. Edit`}>
        <span className={s.body}>
          <div>{p.title}</div>
          <div>{planWhen(p)}</div>
        </span>
      </button>
    </li>
  );

  return (
    <>
      <ScreenHeader title="Plans" backTo="/us" />
      <div className={s.page}>
        <button type="button" className={`${ui.btn} ${ui.primary} ${s.addBtn}`} onClick={() => setEditing('new')}>
          <Icon name="plus" size={18} /> Add a plan
        </button>
        <Segmented label="View" value={view} onChange={setView} options={[{ value: 'list', label: 'Day list' }, { value: 'month', label: 'Month' }]} />

        {view === 'list' &&
          (days.length === 0 ? (
            <p className={s.empty}>No plans yet. Add trips, weddings, concerts: anything on a day.</p>
          ) : (
            days.map((g) => {
              const n = daysBetween(today, g.day);
              const when = n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;
              return (
                <section key={g.day} aria-label={DAY.format(at(g.day))}>
                  <h2 className={s.month}>
                    {DAY.format(at(g.day))}, {when}
                  </h2>
                  <ul className={s.list}>{g.items.map(row)}</ul>
                </section>
              );
            })
          ))}

        {view === 'month' && (
          <>
            <div className={s.monthNav}>
              <button type="button" className={s.iconBtn} aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>
                <Icon name="back" size={22} />
              </button>
              <h2 className={s.month}>{MONTH.format(at(`${month}-01`))}</h2>
              <button type="button" className={s.iconBtn} aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}>
                <Icon name="chev" size={22} />
              </button>
            </div>
            <div className={s.grid} role="grid" aria-label={MONTH.format(at(`${month}-01`))}>
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                <span key={i} className={s.dow} aria-hidden>
                  {d}
                </span>
              ))}
              {monthGrid(month)
                .flat()
                .map((d, i) => {
                  if (!d) return <span key={`x${i}`} />;
                  const np = plansOn(plans, d).length;
                  const ns = onDate(special, d).length;
                  return (
                    <button
                      key={d}
                      type="button"
                      className={`${s.cell} ${d === today ? s.cellToday : ''} ${d === picked ? s.cellPicked : ''}`}
                      aria-pressed={d === picked}
                      aria-label={`${DAY.format(at(d))}${np ? `, ${np} plan${np > 1 ? 's' : ''}` : ''}${ns ? `, ${ns} special day${ns > 1 ? 's' : ''}` : ''}`}
                      onClick={() => setPicked(d)}
                    >
                      <span>{Number(d.slice(8))}</span>
                      <span className={s.dots} aria-hidden>
                        {np > 0 && <span className={s.dot} />}
                        {ns > 0 && <span className={s.dotSpecial} />}
                      </span>
                    </button>
                  );
                })}
            </div>
            <h2 className={s.month}>{DAY.format(at(picked))}</h2>
            {pickedPlans.length === 0 && pickedSpecial.length === 0 && <p className={s.empty}>Nothing on this day.</p>}
            <ul className={s.list}>
              {pickedSpecial.map((d) => (
                <li key={d.id}>
                  <div className={s.row}>
                    <span className={s.body}>
                      <div>{titleOn(d, picked, partner)}</div>
                      <div>Special day</div>
                    </span>
                  </div>
                </li>
              ))}
              {pickedPlans.map(row)}
            </ul>
            <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => setEditing('new')}>
              Add a plan on this day
            </button>
          </>
        )}
      </div>
      <PlanSheet
        open={editing !== null || !!linked}
        plan={editing && editing !== 'new' ? editing : editing ? undefined : linked}
        initialDate={view === 'month' ? picked : undefined}
        onClose={() => {
          setEditing(null);
          if (linked) setParams({}, { replace: true });
        }}
      />
    </>
  );
}
