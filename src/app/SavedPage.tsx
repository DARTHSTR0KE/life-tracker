// A reminder about the two of them, tapped while "Only my own things" is on: it said only "Something
// you saved is tomorrow". This one thing is shown when he asks for it; everything else stays hidden.
import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Btn } from '../components/kit';
import { CardPage } from '../components/Page';
import { Row } from '../components/rows';
import { db } from '../data/db';
import { useSettings, useTodayKey } from '../data/hooks';
import { useHidden } from '../data/onlyMine';
import { addDays, daysBetween } from '../rules/day';
import { occurrences } from '../rules/notify';
import { partnerName } from '../rules/partner';
import { titleOn } from '../rules/specialDays';
import { isOuting } from './plans/outings';
import { fullDay } from './useDay';
import css from './plans/plan.module.css';
import { time12 } from '../rules/clock12';

export function SavedPage() {
  const { id = '' } = useParams();
  const hidden = useHidden();
  const today = useTodayKey();
  const partner = partnerName(useSettings().partnerName);
  const navigate = useNavigate();
  const [shown, setShown] = useState(false);
  const d = useLiveQuery(async () => (await db.special_days.get(id)) ?? null, [id]);
  if (d === undefined) return null;
  if (!d || d.deleted_at) return <Navigate to="/" replace />;
  if (!hidden) return <Navigate to={isOuting(d) ? `/us/plan/${d.id}` : `/us/days/${d.id}`} replace />;
  const date = occurrences(d, today, addDays(today, 366))[0] ?? d.date ?? today;
  const n = daysBetween(today, date);
  const when = n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;
  const close = () => navigate('/', { replace: true });
  return (
    <CardPage picture="mentor" back={close} say={shown ? titleOn(d, date, partner) : `Something you saved is ${when}`} sub={shown ? undefined : 'You asked me to keep it to myself for now.'}>
      {shown && (
        <div className={css.facts}>
          <Row title={fullDay(date)} small={[d.time && time12(d.time), d.film].filter(Boolean).join(', ') || undefined} />
        </div>
      )}
      <Btn block size="lg" className={css.save} onClick={shown ? close : () => setShown(true)}>
        {shown ? 'Good' : 'Show it'}
      </Btn>
    </CardPage>
  );
}
