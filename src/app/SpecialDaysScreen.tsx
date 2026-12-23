import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { ScreenHeader } from '../components/ScreenHeader';
import ui from '../components/ui.module.css';
import { updateSettings } from '../data/base';
import type { SpecialDay } from '../data/db';
import { useSettings, useSpecialDaysLoading, useTodayKey } from '../data/hooks';
import { DEFAULT_REMINDERS } from '../rules/notify';
import { partnerName } from '../rules/partner';
import { KIND_LABEL, GROUP_LABEL, reminderSummary, upcoming } from '../rules/specialDays';
import { nextSunday } from '../rules/plans';
import { SpecialDaySheet } from './SpecialDaySheet';
import s from './special.module.css';

const at = (date: string) => new Date(`${date}T00:00:00Z`);
const MONTH = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const MONTH_ONLY = new Intl.DateTimeFormat('en-IN', { month: 'long', timeZone: 'UTC' });
const WEEKDAY = new Intl.DateTimeFormat('en-IN', { weekday: 'short', timeZone: 'UTC' });
const WEEKDAY_LONG = new Intl.DateTimeFormat('en-IN', { weekday: 'long', timeZone: 'UTC' });

/** "today", "tomorrow", "on Sunday", "in 12 days". */
export function whenWords(inDays: number, date: string): string {
  if (inDays === 0) return 'today';
  if (inDays === 1) return 'tomorrow';
  if (inDays < 7) return `on ${WEEKDAY_LONG.format(at(date))}`;
  return `in ${inDays} days`;
}

/** Settings → Special days: the list by month from today, the partner's name, Add a day. */
export function SpecialDaysScreen() {
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const today = useTodayKey();
  const loaded = useSpecialDaysLoading();
  const list = useMemo(() => upcoming(loaded ?? [], today, partner), [loaded, today, partner]);
  const [editing, setEditing] = useState<SpecialDay | 'new' | null>(null);
  // A link to one day opens it.
  const [params, setParams] = useSearchParams();
  const linked = loaded?.find((d) => d.id === params.get('open'));
  // "Free on Sunday?" on the widget opens a new date day.
  const adding = params.get('add') === 'date';
  const [nameEdit, setNameEdit] = useState(false);

  const next = list[0];
  const months: { key: string; label: string; items: typeof list }[] = [];
  for (const u of list) {
    const key = u.date.slice(0, 7);
    let m = months.at(-1);
    if (!m || m.key !== key) {
      // The year shows on the first month and whenever it changes.
      const showYear = !months.length || months.at(-1)!.key.slice(0, 4) !== key.slice(0, 4);
      m = { key, label: (showYear ? MONTH : MONTH_ONLY).format(at(u.date)), items: [] };
      months.push(m);
    }
    m.items.push(u);
  }

  return (
    <>
      <ScreenHeader title="Special days" backTo="/us" />
      <div className={s.page}>
        {next && (
          <p className={s.next}>
            Next: {next.title} {whenWords(next.inDays, next.date)}
          </p>
        )}
        <button type="button" className={`${ui.btn} ${ui.primary} ${s.addBtn}`} onClick={() => setEditing('new')}>
          <Icon name="plus" size={18} /> Add a day
        </button>

        <div className={s.nameRow}>
          <div>
            <div>Partner’s name</div>
            {!nameEdit && <div className={ui.faint}>{partner}</div>}
          </div>
          {nameEdit ? (
            <form
              className={s.pair}
              onSubmit={(e) => {
                e.preventDefault();
                const v = new FormData(e.currentTarget).get('name');
                void updateSettings({ partnerName: partnerName(String(v ?? '')) });
                setNameEdit(false);
              }}
            >
              <input name="name" className={ui.input} defaultValue={partner} aria-label="Partner’s name" maxLength={40} autoFocus />
              <button type="submit" className={ui.btn}>
                Save
              </button>
            </form>
          ) : (
            <button type="button" className={ui.btn} onClick={() => setNameEdit(true)}>
              Edit
            </button>
          )}
        </div>

        {loaded && list.length === 0 && <p className={s.empty}>No special days yet. Add birthdays, anniversaries, date days and movie nights, and the reminders follow.</p>}

        {months.map((m) => (
          <section key={m.key} aria-label={m.label}>
            <h2 className={s.month}>{m.label}</h2>
            <ul className={s.list}>
              {m.items.map((u) => (
                <li key={u.day.id}>
                  <button type="button" className={s.row} onClick={() => setEditing(u.day)} aria-label={`${u.title}, ${WEEKDAY_LONG.format(at(u.date))} ${Number(u.date.slice(8))}. Edit`}>
                    <span className={s.when} aria-hidden>
                      <small>{WEEKDAY.format(at(u.date))}</small>
                      <b>{Number(u.date.slice(8))}</b>
                    </span>
                    <span className={s.body}>
                      <div>{u.title}</div>
                      <div>
                        {u.day.kind === 'movie_night' && u.day.time ? `${u.day.apart ? 'Apart, ' : ''}${u.day.film ? `${u.day.film}, ` : ''}${u.day.time}, ` : ''}
                        {reminderSummary(u.day.reminders ?? DEFAULT_REMINDERS[u.day.kind])}
                      </div>
                    </span>
                    <span className={`${s.tag} ${u.day.kind === 'date_day' ? s.tagDate : u.day.kind === 'movie_night' ? s.tagMovie : ''}`}>
                      {u.day.kind === 'birthday' && u.day.group ? GROUP_LABEL[u.day.group] : KIND_LABEL[u.day.kind]}
                    </span>
                  </button>
                  {u.day.kind === 'date_day' && (
                    <Link className={`${ui.btn} ${ui.mid} ${s.under}`} to={`/us/days/${u.day.id}/plan`}>
                      {u.day.plan_final ? 'Plan’s final' : 'Plan the day'}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <SpecialDaySheet
        open={editing !== null || !!linked || adding}
        day={editing && editing !== 'new' ? editing : editing ? undefined : linked}
        initialDate={adding ? nextSunday(today) : undefined}
        onClose={() => {
          setEditing(null);
          if (linked || adding) setParams({}, { replace: true });
        }}
      />
    </>
  );
}
