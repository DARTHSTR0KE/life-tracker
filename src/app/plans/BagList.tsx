import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { cx, IconBtn } from '../../components/kit';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import type { Plan } from '../../data/db';
import { usePlans } from '../../data/hooks';
import { addToBag, dropFromBag, tickBag } from '../../data/plansRepo';
import css from './plans.module.css';

/** What to take. Ticks sync and earn nothing. */
export function BagList({ plan, edit }: { plan: Pick<Plan, 'id' | 'bag'>; edit?: boolean }) {
  const [text, setText] = useState('');
  const add = () => {
    const t = text.trim();
    setText('');
    if (t) void addToBag(plan.id, t);
  };
  return (
    <>
      <ul className={css.bag} aria-label="Bag list">
        {(plan.bag ?? []).map((b) => (
          <li key={b.id}>
            <button type="button" role="checkbox" aria-checked={b.done} className={cx(css.item, b.done && css.packed)} onClick={() => void tickBag(plan.id, b.id)}>
              <span className={css.round}>{b.done && <Icon name="tick" size={14} weight={3.6} />}</span>
              {b.title}
            </button>
            {edit && <IconBtn icon="close" size={18} label={`Take ${b.title} off the list`} onClick={() => void dropFromBag(plan.id, b.id)} />}
          </li>
        ))}
      </ul>
      <form
        className={css.addItem}
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <Icon name="plus" size={22} weight={2.6} />
        <input value={text} onChange={(e) => setText(e.target.value)} onBlur={add} placeholder="Add to the list" aria-label="Add to the bag list" enterKeyHint="done" maxLength={80} autoComplete="off" />
      </form>
    </>
  );
}

export function BagSheet({ planId, onClose }: { planId: string; onClose: () => void }) {
  const plan = usePlans().find((p) => p.id === planId);
  if (!plan) return null;
  const left = (plan.bag ?? []).filter((b) => !b.done).length;
  return (
    <Sheet open title="Bag list" onClose={onClose}>
      <p className={ui.muted}>
        {plan.title}
        {plan.bag?.length ? `, ${left ? `${left} to go` : 'all packed'}` : ''}
      </p>
      <BagList plan={plan} edit />
    </Sheet>
  );
}
