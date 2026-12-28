// What the mentor says when a clock starts, for six seconds, where the task stands (Now card, strip).
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { fillLine, recallsOf } from '../../content/lines';
import { said } from '../../content/mentor';
import { useSlips } from '../../data/hooks';
import { factOf, setFact } from '../../data/factsRepo';
import { dur } from '../../rules/mentor';
import { recallOf } from '../../rules/recall';
import { useThemeStore } from '../../theme/themeStore';
import type { Day } from '../useDay';
import { weekday } from '../plans/planText';
import { sayLine } from './lines';

export const SAYS_MS = 6_000;
const SETTLE_MS = 250;
/** Left for this one: what waits was put away as this one began. */
const TOGETHER = 5_000;

/** The line of what happened last time, once a day; undefined: not known yet. `key`: what it is said about. */
export function useRecall(day: string, task: { id: string; title: string; steps: number } | null, key: string): string | null | undefined {
  const world = useThemeStore((s) => s.theme);
  const slips = useSlips();
  const used = useLiveQuery(async () => ({ v: await factOf(day, 'recall') }), [day]);
  const r = useMemo(() => (task ? recallOf(slips, task, day) : null), [slips, task?.id, task?.steps, day]);
  const may = !!r && !!used && (used.v === null || used.v === key);
  useEffect(() => void (may && used?.v === null && setFact(day, 'recall', key)), [may, used, day, key]);
  if (!used) return undefined;
  if (!may) return null;
  const all = recallsOf(world, r.why);
  return fillLine(all[Number(r.day.slice(-2)) % all.length], { task: said(task!.title), day: weekday(r.day) });
}

export function useClockLine(d: Day): string | null {
  const world = useThemeStore((s) => s.theme);
  const f = d.focus?.task_id ? d.focus : null;
  const from = f ? Date.parse(f.started_at) : 0;
  const [over, setOver] = useState('');
  const [ready, setReady] = useState('');
  const left = f ? from + SAYS_MS - Date.now() : 0;
  const fresh = !!f && over !== f.id && left > 0;
  useEffect(() => {
    if (!fresh || !f) return;
    // What waits, and what happened last time, is known a moment later: then it says the right thing at once.
    const ids = [setTimeout(() => setReady(f.id), SETTLE_MS), setTimeout(() => setOver(f.id), left)];
    return () => ids.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh, f?.id]);
  const task = fresh && ready === f.id ? d.tasks.find((t) => t.id === f.task_id) : undefined;
  const p = d.settings.focusPaused;
  const waits = !!p?.at && p.taskId !== f?.task_id && Math.abs(Date.parse(p.at) - from) < TOGETHER;
  const recall = useRecall(d.day, task && !waits ? { id: task.id, title: task.title, steps: d.steps.filter((s) => s.task_id === task.id).length } : null, f?.id ?? '');
  return useMemo(() => {
    if (!fresh || !f || !task || recall === undefined) return null;
    return waits ? sayLine(world, 'waits', f.id, { t: dur(p!.leftMin) }) : (recall ?? sayLine(world, 'start', f.id, { task: said(task.title), t: dur(f.planned_min) }));
  }, [fresh, f, task, waits, p?.leftMin, recall, world]);
}
