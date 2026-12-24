import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { Plan } from '../../data/db';
import { useTodayKey } from '../../data/hooks';
import { ABOUT, whatOfPlan, WHATS, type What } from '../../rules/outing';
import { useFeedback } from '../feedback';
import { AddPlan } from './AddPlan';
import { weekday } from './planText';
import { useBack } from './PlanPage';
import { daysBetween } from '../../rules/day';
import { useOuting } from './useOuting';

/** /us/plans/new: a tile, words already typed (?text=), a day (?day=), or an event of the calendar (state). */
export function AddPlanScreen() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const back = useBack('/us');
  const today = useTodayKey();
  const say = useFeedback((s) => s.say);
  const from = (useLocation().state as { from?: Partial<Plan> } | null)?.from;
  const what = params.get('what') as What | null;
  return (
    <AddPlan
      start={{ what: what && WHATS.includes(what) ? what : null, text: params.get('text') ?? undefined, day: params.get('day'), from: from && { ...from, what: whatOfPlan({ title: from.title ?? '', kind: from.kind ?? null }) } }}
      back={back}
      onSaved={(s, o) => {
        // A day out and a trip have more to fill in; the rest is done.
        if (o.what === 'day_out' || o.what === 'trip') return navigate(`/us/plan/${s.id}`, { replace: true });
        const n = daysBetween(today, o.day);
        say(`${o.title || ABOUT[o.what].name}: ${n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 7 ? `on ${weekday(o.day)}` : `in ${n} days`}`);
        back();
      }}
    />
  );
}

/** /us/plan/:id/edit */
export function EditPlanScreen() {
  const { id } = useParams();
  const o = useOuting(id);
  const navigate = useNavigate();
  const back = useBack(`/us/plan/${id}`);
  if (o === undefined) return null;
  if (!o) return <Navigate to="/us/plans" replace />;
  return <AddPlan key={o.id} old={o} back={back} onSaved={(s) => (s.id === o.id ? back() : navigate(`/us/plan/${s.id}`, { replace: true }))} onDeleted={() => navigate('/us/plans', { replace: true })} />;
}
