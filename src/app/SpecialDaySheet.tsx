import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Segmented } from '../components/Segmented';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import type { SpecialDay } from '../data/db';
import { useSettings, useTodayKey } from '../data/hooks';
import { addSpecialDay, deleteSpecialDay, restoreSpecialDay, updateSpecialDay } from '../data/specialDaysRepo';
import { NOTHING } from '../data/outcome';
import { DEFAULT_REMINDERS, type ReminderSpec, type SpecialKind } from '../rules/notify';
import { partnerName } from '../rules/partner';
import { DEFAULT_TITLE, GROUP_LABEL, KIND_LABEL, SPECIAL_KINDS, fillPartner, type SpecialGroup } from '../rules/specialDays';
import { useFeedback } from './feedback';
import s from './special.module.css';

const WHEN_OPTIONS = [
  { value: 0, label: 'On the day' },
  { value: 1, label: 'Day before' },
  { value: 3, label: '3 days before' },
  { value: 7, label: 'A week before' },
];

const pad = (n: number) => String(n).padStart(2, '0');

/** The date field's value for a day: its one-off date, or this year's month/day for yearly days. */
function dateValue(d: SpecialDay | undefined, today: string): string {
  if (!d) return today;
  if (d.date) return d.date;
  return `${today.slice(0, 4)}-${pad(d.month ?? 1)}-${pad(d.day ?? 1)}`;
}

const same = (a: readonly ReminderSpec[], b: readonly ReminderSpec[]) => JSON.stringify(a) === JSON.stringify(b);

/** Add a special day, or edit one (docs/FEATURE-SPECIAL-DAYS.md, DateAddV mockup). */
export function SpecialDaySheet({
  open,
  day,
  onClose,
  initialKind = 'date_day',
  initialDate,
}: {
  open: boolean;
  day?: SpecialDay;
  onClose: () => void;
  initialKind?: SpecialKind;
  /** A suggested date for a new day (Today's "Add next date day" suggests next Sunday). */
  initialDate?: string;
}) {
  if (!open) return null;
  return <SheetBody key={day?.id ?? 'new'} day={day} onClose={onClose} initialKind={initialKind} initialDate={initialDate} />;
}

function SheetBody({ day, onClose, initialKind, initialDate }: { day?: SpecialDay; onClose: () => void; initialKind: SpecialKind; initialDate?: string }) {
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const today = useTodayKey();
  const report = useFeedback((st) => st.report);
  const [kind, setKind] = useState<SpecialKind>(day?.kind ?? initialKind);
  const [title, setTitle] = useState(day ? day.title : DEFAULT_TITLE[initialKind]);
  const [date, setDate] = useState(day ? dateValue(day, today) : (initialDate ?? dateValue(day, today)));
  const [yearly, setYearly] = useState(day?.repeat_yearly ?? (initialKind === 'birthday' || initialKind === 'anniversary'));
  const [group, setGroup] = useState<SpecialGroup>(day?.group ?? 'friend');
  const [since, setSince] = useState(day?.since_year ? String(day.since_year) : '');
  const [time, setTime] = useState(day?.time ?? (initialKind === 'date_day' ? '' : '21:00'));
  const [apart, setApart] = useState(day?.apart ?? false);
  const [film, setFilm] = useState(day?.film ?? '');
  const [reminders, setReminders] = useState<ReminderSpec[]>(day?.reminders ?? DEFAULT_REMINDERS[day?.kind ?? initialKind]);
  const [touchedReminders, setTouchedReminders] = useState(false);

  const changeKind = (k: SpecialKind) => {
    // Keep a typed title; swap a default one for the new kind's default.
    if (!title.trim() || title === DEFAULT_TITLE[kind]) setTitle(DEFAULT_TITLE[k]);
    if (!touchedReminders) setReminders(DEFAULT_REMINDERS[k]);
    setYearly(k === 'birthday' || k === 'anniversary');
    if (k === 'movie_night' && !time) setTime('21:00');
    if (k === 'anniversary') setGroup('anniversary');
    else if (group === 'anniversary') setGroup('friend');
    setKind(k);
  };
  const editReminder = (i: number, patch: Partial<ReminderSpec>) => {
    setTouchedReminders(true);
    setReminders(reminders.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  };

  const shownTitle = fillPartner(title, partner).trim();
  const canSave = shownTitle.length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(date);

  const save = async () => {
    if (!canSave) return;
    const fields = {
      kind,
      title: title.trim(),
      date,
      repeat_yearly: yearly,
      group: kind === 'birthday' ? group : kind === 'anniversary' ? ('anniversary' as const) : null,
      since_year: kind === 'anniversary' && /^\d{4}$/.test(since) ? Number(since) : null,
      time: kind === 'movie_night' || kind === 'date_day' ? time || null : null,
      apart: kind === 'movie_night' && apart,
      film: kind === 'movie_night' ? film : null,
      // The kind's defaults stay null, so later changes to the defaults reach this day too.
      reminders: same(reminders, DEFAULT_REMINDERS[kind]) ? null : reminders,
    };
    if (day) await updateSpecialDay(day.id, fields);
    else await addSpecialDay(fields);
    onClose();
  };

  return (
    <Sheet open title={day ? 'Edit special day' : 'Add a special day'} onClose={onClose} variant="tall" closeLabel="Cancel">
      <form
        className={ui.stack}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <span className={ui.label}>What is it?</span>
        <Segmented<SpecialKind> label="What is it?" small fill={false} value={kind} onChange={changeKind} options={SPECIAL_KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} />

        <label className={s.field}>
          <span className={ui.label}>Name</span>
          <input
            className={ui.input}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={kind === 'birthday' ? 'Asha’s birthday' : kind === 'anniversary' ? 'Anniversary: made it official' : 'Name of the day'}
            aria-describedby="sd-title-hint"
            maxLength={80}
          />
          <span id="sd-title-hint" className={s.note}>
            {title.includes('{partner}') ? `Shows as “${shownTitle}”. {partner} is ${partner}’s name from Settings.` : 'Type {partner} for your partner’s name.'}
          </span>
        </label>

        <div className={s.pair}>
          <label className={s.field}>
            <span className={ui.label}>Day</span>
            <input className={ui.input} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          {(kind === 'movie_night' || kind === 'date_day') && (
            <label className={s.field}>
              <span className={ui.label}>Time</span>
              <input className={ui.input} type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
          )}
          {kind === 'anniversary' && (
            <label className={s.field}>
              <span className={ui.label}>Since (year)</span>
              <input className={ui.input} inputMode="numeric" maxLength={4} value={since} onChange={(e) => setSince(e.target.value.replace(/\D/g, ''))} placeholder="2026" />
            </label>
          )}
        </div>

        {kind === 'movie_night' && (
          <Segmented label="Where you watch" value={apart ? 'apart' : 'together'} onChange={(x) => setApart(x === 'apart')} options={[{ value: 'together', label: 'Together' }, { value: 'apart', label: 'Apart' }]} />
        )}
        {kind === 'movie_night' && (
          <label className={s.field}>
            <span className={ui.label}>Film (optional)</span>
            <input className={ui.input} value={film} onChange={(e) => setFilm(e.target.value)} placeholder="Pick it together the day before" maxLength={80} />
          </label>
        )}

        {kind === 'birthday' && (
          <>
            <span className={ui.label}>Whose</span>
            <Segmented<SpecialGroup>
              label="Whose birthday"
              small
              value={group}
              onChange={setGroup}
              options={(['partner', 'family', 'friend'] as const).map((g) => ({ value: g, label: g === 'partner' ? partner : g === 'family' ? `${partner}’s family` : GROUP_LABEL[g] }))}
            />
          </>
        )}

        {(kind === 'date_day' || kind === 'movie_night') && <p className={s.note}>With {partner}. Ro and Ar show up on the day.</p>}

        <label className={s.tick}>
          <input type="checkbox" checked={yearly} onChange={(e) => setYearly(e.target.checked)} />
          Every year <span className={s.note}>for birthdays and anniversaries</span>
        </label>

        <span className={ui.label}>Reminders</span>
        {reminders.map((r, i) => (
          <div key={i} className={s.remRow}>
            <select
              className={ui.input}
              aria-label={`Reminder ${i + 1}: when`}
              value={r.daysBefore}
              onChange={(e) => editReminder(i, { daysBefore: Number(e.target.value) })}
            >
              {[...WHEN_OPTIONS, ...(WHEN_OPTIONS.some((o) => o.value === r.daysBefore) ? [] : [{ value: r.daysBefore, label: `${r.daysBefore} days before` }])].map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <input className={ui.input} type="time" aria-label={`Reminder ${i + 1}: time`} value={r.time} onChange={(e) => editReminder(i, { time: e.target.value })} />
            <button
              type="button"
              className={s.iconBtn}
              aria-label={`Remove reminder ${i + 1}`}
              onClick={() => {
                setTouchedReminders(true);
                setReminders(reminders.filter((_, j) => j !== i));
              }}
            >
              <Icon name="bin" size={18} />
            </button>
          </div>
        ))}
        {reminders.some((r) => r.onlyIfPlanNotFinal) && <p className={s.note}>The day-before 9 pm one only rings if the plan isn’t final yet.</p>}
        {reminders.some((r) => r.time >= '22:30' || r.time < '07:30') && (
          <p className={s.note}>Quiet hours keep reminders silent, except a birthday’s 11:30 pm one the evening before, so you can wish at midnight.</p>
        )}
        <button
          type="button"
          className={`${ui.btn} ${ui.ghost}`}
          onClick={() => {
            setTouchedReminders(true);
            setReminders([...reminders, { daysBefore: 0, time: '09:00' }]);
          }}
        >
          <Icon name="plus" size={16} /> Add a reminder
        </button>

        <button type="submit" className={`${ui.btn} ${ui.primary} ${ui.lg}`} disabled={!canSave}>
          Save special day
        </button>
        {day && (
          <button
            type="button"
            className={`${ui.btn} ${ui.ghost}`}
            onClick={async () => {
              await deleteSpecialDay(day.id);
              report(NOTHING, { undo: () => restoreSpecialDay(day.id) });
              onClose();
            }}
          >
            Delete this day
          </button>
        )}
      </form>
    </Sheet>
  );
}
