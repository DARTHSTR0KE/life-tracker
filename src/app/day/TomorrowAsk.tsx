// "Move 2 to tomorrow" (docs/FEATURE-ROUND-4.md § 2): which ones, and when he would be done then.
import { useState } from 'react';
import { Btn, cx, Heading } from '../../components/kit';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import { doneAround, endsOf, type DayPlanned } from '../../rules/planner';
import { spell } from '../../rules/deck';
import css from './tomorrowAsk.module.css';

export function TomorrowAsk({ plan, onMove, onClose }: { plan: DayPlanned; onMove: (ids: readonly string[]) => void; onClose: () => void }) {
  // What it was when he opened it: nothing changes under his finger.
  const [some] = useState(() => endsOf(plan).wait);
  const [stay, setStay] = useState<readonly string[]>([]);
  const go = some.filter((id) => !stay.includes(id));
  const at = endsOf(plan, { without: go }).at;
  return (
    <Sheet open title={some.length === 1 ? 'This can wait for tomorrow' : 'These can wait for tomorrow'} onClose={onClose}>
      <ul className={css.list}>
        {plan.tasks.filter((t) => some.includes(t.id)).map((t) => {
          const on = !stay.includes(t.id);
          return (
            <li key={t.id}>
              <button type="button" role="checkbox" aria-checked={on} onClick={() => setStay(on ? [...stay, t.id] : stay.filter((x) => x !== t.id))}>
                <span className={cx(ui.box, on && ui.boxOn)} />
                <b>{t.title}</b>
                <span>{on ? spell(t.count ?? t.len) : 'stays'}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <Heading as="p" size="title" className={css.then}>{go.length ? `Then you are ${doneAround(at).replace('Done', 'done').replace('Nothing left today', 'done')}` : doneAround(at)}</Heading>
      <p className={ui.faint}>Tap one to keep it. What you starred stays.</p>
      <div className={css.btns}>
        <Btn disabled={!go.length} onClick={() => (onMove(go), onClose())}>
          Move {go.length || ''}
        </Btn>
        <Btn line onClick={onClose}>
          Leave it
        </Btn>
      </div>
    </Sheet>
  );
}
