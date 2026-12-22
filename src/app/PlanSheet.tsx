import { useEffect, useState } from 'react';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import type { Plan } from '../data/db';
import { useTodayKey } from '../data/hooks';
import { NOTHING } from '../data/outcome';
import { addPlan, deletePlan, restorePlan, updatePlan } from '../data/plansRepo';
import { addToCalendar } from '../platform/calendar';
import { isAndroid } from '../platform/native';
import { useFeedback } from './feedback';
import s from './special.module.css';

/** Add or edit a plan: title, start, optional end, optional time and place. No points. */
export function PlanSheet({ open, plan, initialDate, onClose }: { open: boolean; plan?: Plan; initialDate?: string; onClose: () => void }) {
  const today = useTodayKey();
  const report = useFeedback((st) => st.report);
  const [title, setTitle] = useState('');
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState('');
  const [time, setTime] = useState('');
  const [place, setPlace] = useState('');
  const [toCalendar, setToCalendar] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(plan?.title ?? '');
    setStart(plan?.start_date ?? initialDate ?? today);
    setEnd(plan?.end_date ?? '');
    setTime(plan?.time ?? '');
    setPlace(plan?.place ?? '');
    setToCalendar(false);
    setNote(null);
  }, [open, plan, initialDate, today]);

  const fields = { title, start_date: start, end_date: end || null, time: time || null, place: place || null };
  const valid = title.trim().length > 0 && !!start && (!end || end >= start);

  const save = async () => {
    if (!valid) return;
    const saved = plan ? (await updatePlan(plan.id, fields), { ...plan, ...fields }) : await addPlan(fields);
    if (toCalendar) {
      const r = await addToCalendar(saved);
      if (r === 'no-app') {
        setNote('No calendar app answered. The plan is saved here.');
        return;
      }
    }
    onClose();
  };

  const remove = async () => {
    if (!plan) return;
    await deletePlan(plan.id);
    report(NOTHING, { undo: () => restorePlan(plan.id) });
    onClose();
  };

  return (
    <Sheet open={open} title={plan ? 'Edit plan' : 'Add a plan'} onClose={onClose}>
      <div className={ui.stack}>
        <label className={s.field}>
          <span className={ui.label}>What</span>
          <input className={ui.input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Goa trip, concert, wedding…" maxLength={80} />
        </label>
        <div className={s.pair}>
          <label className={s.field}>
            <span className={ui.label}>Starts</span>
            <input className={ui.input} type="date" value={start} onChange={(e) => setStart(e.target.value)} required />
          </label>
          <label className={s.field}>
            <span className={ui.label}>Ends (optional)</span>
            <input className={ui.input} type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>
        <div className={s.pair}>
          <label className={s.field}>
            <span className={ui.label}>Time (optional)</span>
            <input className={ui.input} type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
          <label className={s.field}>
            <span className={ui.label}>Place (optional)</span>
            <input className={ui.input} value={place} onChange={(e) => setPlace(e.target.value)} maxLength={80} />
          </label>
        </div>
        <label className={s.check}>
          <input type="checkbox" checked={toCalendar} onChange={(e) => setToCalendar(e.target.checked)} />
          <span>{isAndroid() ? 'Also add to my phone’s calendar' : 'Also add to my calendar (.ics file)'}</span>
        </label>
        {note && <p className={ui.faint}>{note}</p>}
        <button type="button" className={`${ui.btn} ${ui.primary}`} disabled={!valid} onClick={() => void save()}>
          {plan ? 'Save' : 'Add plan'}
        </button>
        {plan && (
          <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => void remove()}>
            Delete this plan
          </button>
        )}
      </div>
    </Sheet>
  );
}
