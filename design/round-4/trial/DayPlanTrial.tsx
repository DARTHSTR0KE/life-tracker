// Trial for docs/FEATURE-DAY-PLAN.md: the page with made-up tasks. No data behind it yet.
import { useRef, useState } from 'react';
import { PageHead, WideHead } from '../../components/PageHead';
import css from './dayPlan.module.css';
import { usePicture } from '../../scenes/backdrop';
import { Btn, TextLink } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { drop, firstFree } from '../../rules/dayPlan';
import { parseQuickAdd } from '../../rules/quickAdd';
import { HabitRow } from '../Habits';
import { DayPlan, type PlanFixed, type PlanTask } from './DayPlan';

const H = 60;
export const NOW = 11 * H + 20;
const PHONE = innerWidth <= 700;
export const FIXED: PlanFixed[] = [
  { id: 'f0', title: 'Morning walk', from: 9 * H, len: 30, look: 'done' },
  { id: 'f1', title: 'Website copy', from: 10 * H, len: 60, look: 'done' },
  { id: 'f2', title: 'Edit the event reel', from: 11 * H, len: 60, look: 'now' },
  { id: 'f3', title: 'Edit review call', from: PHONE ? 12 * H + 15 : 16 * H, len: PHONE ? 30 : 60, look: 'event' },
  { id: 'f4', title: 'Client check-in', from: 18 * H, len: 30, look: 'event' },
];
export const TASKS: PlanTask[] = [
  { id: 'lunch', title: 'Lunch', len: 45, group: 'today', at: PHONE ? 13 * H + 45 : 14 * H, lunch: true },
  { id: 't0', title: 'Answer the emails', len: 20, group: 'today', at: null, was: 10 * H + 30 },
  { id: 't1', title: 'Reply to the printer', len: 30, group: 'today', at: 13 * H },
  { id: 't2', title: 'Call the bank', len: 15, group: 'today', at: 15 * H },
  { id: 't3', title: 'Reply to Meher', len: 10, group: 'today', at: null },
  { id: 't4', title: 'Send the invoice', len: 30, group: 'today', at: null, keep: true },
  { id: 't5', title: 'Write the proposal for the ferry film', len: 120, group: 'today', at: null },
  { id: 't6', title: 'Water the plants', len: 5, group: 'today', at: 12 * H + 5 },
  { id: 't6b', title: 'Book the studio', len: 5, group: 'today', at: 12 * H },
  { id: 't6c', title: 'Cut the teaser', len: 150, group: 'today', at: null },
  { id: 't7', title: 'Order the present', len: 20, group: 'week', at: null },
  { id: 't8', title: 'Pack for Alibaug', len: 120, group: 'week', at: null },
  { id: 't9', title: 'Fix the desk lamp', len: 30, group: 'someday', at: null },
  { id: 't10', title: 'Learn three songs on the uke', len: 45, group: 'someday', at: null },
];

export function DayPlanTrial() {
  usePicture('work', { aside: true });
  const n = useRef(0);
  const [now, setNow] = useState<PlanTask[]>(TASKS);
  const [was, setWas] = useState<{ tasks: PlanTask[]; say: string } | null>(null);
  const change = (next: PlanTask[], say: string) => { if (say) setWas({ tasks: now, say }); setNow(next); };
  const blocks = [...FIXED.filter((f) => f.look !== 'done').map((f) => ({ ...f, fixed: true })), ...now.filter((t) => t.at !== null).map((t) => ({ id: t.id, from: t.at!, len: t.len, fixed: !!t.lunch }))];
  const put = (list: PlanTask[], t: PlanTask, at: number, say: string) => {
    const p = drop(blocks, t, at, NOW, 26 * H);
    const where = new Map(p?.blocks.map((b) => [b.id, b.from]));
    change(list.map((x) => ({ ...x, at: where.get(x.id) ?? null, was: where.has(x.id) ? undefined : x.was })), say);
  };
  const add = (text: string) => {
    const q = parseQuickAdd(text, new Date('2026-12-28T11:20:00+05:30'));
    const t: PlanTask = { id: `n${++n.current}`, title: q.title || text, len: q.minutes ?? 30, group: 'today', at: null };
    const list = [t, ...now];
    if (q.time) put(list, t, Number(q.time.slice(0, 2)) * 60 + Number(q.time.slice(3)), `Added: ${t.title}`);
    else change(list, `Added: ${t.title}`);
  };
  const begin = (id: string) => {
    const t = now.find((x) => x.id === id)!;
    put(now, t, firstFree([], t.len, NOW, 26 * H) ?? NOW, `${t.title} is on now, ${t.len} min on the clock`);
  };
  return (
    <div className={css.whole}>
      {innerWidth > 700 ? <WideHead title="Monday 28" sub="11 to do, 2 meetings" /> : <PageHead title="Your day" sub="11 to do, 2 meetings" back="/" />}
      <div style={{ height: innerWidth > 700 ? 22 : 10, flex: 'none' }} />
      <DayPlan tasks={now} fixed={FIXED} now={NOW} to={26 * H} onChange={change} onAdd={add} onStart={begin} stop={20 * H} onWait={(ids) => change(now.filter((t) => !ids.includes(t.id)), `${ids.length} moved to tomorrow`)}>
        <section className={`${ui.glass} ${ui.solid}`} aria-label="Now" style={{ padding: '18px 22px 20px' }}>
          <p style={{ margin: 0, color: 'var(--soft)', fontWeight: 600, fontSize: 16 }}>Now, 40 min left</p>
          <p style={{ margin: '2px 0 14px', fontWeight: 700, fontSize: 25, lineHeight: 1.15 }}>Edit the event reel</p>
          <div style={{ display: 'flex', gap: 10 }}><Btn>Done</Btn><Btn line>15 min more</Btn></div>
          <button type="button" className={css.back}><span>Back to “Annual report”<small>You were at: the numbers on page 3</small></span><span>Go on</span></button>
        </section>
        <section className={`${ui.glass} ${ui.solid}`} aria-label="Every day" style={{ padding: '14px 20px 16px' }}><HabitRow size={46} quiet /></section>
      </DayPlan>
      {was && (
        <div className={`${ui.glass} ${ui.solid}`} role="status" style={{ position: 'fixed', left: '50%', bottom: 28, transform: 'translateX(-50%)', padding: '10px 14px 10px 24px', width: 'max-content', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 16.5, maxWidth: 460 }}>
          <span>{was.say}</span>
          <TextLink onClick={() => { setNow(was.tasks); setWas(null); }}>Undo</TextLink>
        </div>
      )}
    </div>
  );
}
