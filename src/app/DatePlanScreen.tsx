import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { ScreenHeader } from '../components/ScreenHeader';
import ui from '../components/ui.module.css';
import { useNow, useSettings, useSpecialDay, useTasks, useTodayKey } from '../data/hooks';
import { NOTHING } from '../data/outcome';
import { addStop, clearTheDay, removeStop, setPlanFinal, unclearTheDay, updateStop } from '../data/specialDaysRepo';
import { istClock } from '../rules/day';
import { ruleOf } from '../data/settings';
import { eveningOf, lateUntil } from '../rules/myDay';
import { occurrences } from '../rules/notify';
import { partnerName } from '../rules/partner';
import { clearedTo, currentStop, fillPartner, jobsDueOn } from '../rules/specialDays';
import { useVocab } from '../theme/themeStore';
import { useFeedback } from './feedback';
import s from './special.module.css';

const at = (date: string) => new Date(`${date}T00:00:00Z`);
const WEEKDAY = new Intl.DateTimeFormat('en-IN', { weekday: 'long', timeZone: 'UTC' });
const SHORT = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

/** The date day's plan (DatePlanV mockup): timed stops, "Plan's final", and clearing the day. */
export function DatePlanScreen() {
  const { id } = useParams();
  const day = useSpecialDay(id);
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const today = useTodayKey();
  const tasks = useTasks();
  const v = useVocab();
  const report = useFeedback((st) => st.report);
  const now = useNow(60_000);
  const [title, setTitle] = useState('');

  if (day === undefined) return <ScreenHeader title="Plan" backTo="/us/days" />;
  if (!day) {
    return (
      <>
        <ScreenHeader title="Plan" backTo="/us/days" />
        <p className={`${s.page} ${s.empty}`}>This day was deleted.</p>
      </>
    );
  }
  const date = occurrences(day, today, `${Number(today.slice(0, 4)) + 1}-12-31`)[0] ?? day.date ?? today;
  const weekday = WEEKDAY.format(at(date));
  const nextDay = WEEKDAY.format(at(clearedTo(date)));
  const jobs = jobsDueOn(tasks, date);
  const c = istClock(now);
  const nowIdx = date === today || date === eveningOf(now, ruleOf(settings), settings.myDay) ? currentStop(day.plan, `${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')}`, lateUntil(settings.myDay)) : -1;

  return (
    <>
      <ScreenHeader title={`${weekday}’s plan`} backTo="/us/days" />
      <div className={s.page}>
        <p className={ui.faint}>
          {fillPartner(day.title, partner)}, {SHORT.format(at(date))}
        </p>
        <p className={day.plan_final ? `${s.status} ${s.final}` : s.status} aria-live="polite">
          {day.plan_final ? (
            <>
              <Icon name="tick" size={16} /> Plan’s final. No more reminders about it.
            </>
          ) : (
            'Not final yet. One more reminder comes at 9 pm the day before.'
          )}
        </p>

        <ul className={s.list} aria-label="Stops">
          {day.plan.map((stop, i) => (
            <li key={stop.id} className={i === nowIdx ? `${s.stop} ${s.stopNow}` : s.stop} aria-current={i === nowIdx ? 'step' : undefined}>
              <input
                className={ui.input}
                type="time"
                aria-label={`${stop.title}: time`}
                defaultValue={stop.time ?? ''}
                onBlur={(e) => e.target.value !== (stop.time ?? '') && void updateStop(day.id, stop.id, { time: e.target.value || null })}
              />
              <div className={s.stopFields}>
                <input
                  className={ui.input}
                  aria-label="Stop"
                  defaultValue={stop.title}
                  onBlur={(e) => e.target.value.trim() && e.target.value !== stop.title && void updateStop(day.id, stop.id, { title: e.target.value.trim() })}
                />
                <input
                  className={ui.input}
                  aria-label={`${stop.title}: where`}
                  placeholder={stop.tickets != null ? 'Film and cinema' : 'Place'}
                  defaultValue={stop.place}
                  onBlur={(e) => e.target.value !== stop.place && void updateStop(day.id, stop.id, { place: e.target.value })}
                />
                {stop.tickets != null && (
                  <label className={s.tick}>
                    <input type="checkbox" checked={stop.tickets} onChange={(e) => void updateStop(day.id, stop.id, { tickets: e.target.checked })} />
                    Tickets booked
                  </label>
                )}
              </div>
              <button type="button" className={s.iconBtn} aria-label={`Remove ${stop.title}`} onClick={() => void removeStop(day.id, stop.id)}>
                <Icon name="bin" size={18} />
              </button>
            </li>
          ))}
        </ul>
        {day.plan.length === 0 && <p className={s.empty}>No stops yet. Add brunch, a film, a walk or dinner.</p>}
        <form
          className={s.pair}
          onSubmit={async (e) => {
            e.preventDefault();
            if (!title.trim()) return;
            await addStop(day.id, { time: null, title: title.trim(), place: '', tickets: /movie|film|cinema/i.test(title) ? false : null });
            setTitle('');
          }}
        >
          <input className={ui.input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A new stop" aria-label="A new stop" />
          <button type="submit" className={ui.btn} disabled={!title.trim()}>
            <Icon name="plus" size={16} /> Add a stop
          </button>
        </form>

        <section className={s.section} aria-label={`Clear ${weekday}`}>
          <h2 className={s.month}>Clear {weekday}</h2>
          {jobs.length === 0 ? (
            <p className={ui.faint}>Nothing is due on {weekday}. The day is clear.</p>
          ) : (
            <>
              <p className={ui.faint}>
                {jobs.length} {jobs.length === 1 ? v.special.job : v.special.jobs} set for {weekday}
              </p>
              <ul className={s.jobs}>
                {jobs.map((t) => (
                  <li key={t.id}>{t.title}</li>
                ))}
              </ul>
              <button
                type="button"
                className={ui.btn}
                onClick={async () => {
                  const moved = await clearTheDay(date);
                  report(NOTHING, { undo: () => unclearTheDay(date, moved) });
                }}
              >
                Move all to {nextDay}
              </button>
            </>
          )}
        </section>

        <div className={s.section}>
          <button type="button" className={`${ui.btn} ${ui.primary} ${ui.lg} ${ui.block}`} aria-pressed={day.plan_final} onClick={() => void setPlanFinal(day.id, !day.plan_final)}>
            {day.plan_final ? 'Plan’s final ✓ (tap to reopen)' : 'Plan’s final'}
          </button>
        </div>
      </div>
    </>
  );
}
