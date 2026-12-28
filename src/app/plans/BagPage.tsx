import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Btn, IconBtn, Tick } from '../../components/kit';
import { CardPage } from '../../components/Page';
import ui from '../../components/ui.module.css';
import { usePlans } from '../../data/hooks';
import { kindOf } from '../../rules/planKinds';
import { lastBagOf, sameBag } from '../../rules/bag';
import { addToBag, dropFromBag, fillBag, tickBag } from '../../data/plansRepo';
import { useBack } from './PlanPage';
import { useOuting } from './useOuting';
import css from './plan.module.css';

/** What to take, with him and his suitcase. Ticks sync and earn nothing. */
export function BagPage() {
  const { id } = useParams();
  const o = useOuting(id);
  const back = useBack(`/us/plan/${id}`);
  const [text, setText] = useState('');
  const plans = usePlans();
  if (o === undefined) return null;
  if (!o?.plan) return <Navigate to="/us/plans" replace />;
  const bag = o.bag ?? [];
  const last = lastBagOf(plans, kindOf(o.plan), o.id);
  const left = bag.filter((b) => !b.done).length;
  const add = () => {
    const t = text.trim();
    setText('');
    if (t) void addToBag(o.id, t);
  };
  return (
    <CardPage picture="pack" back={back} say="What to pack" sub={!bag.length ? `For ${o.title}. Start with what you’d miss most.` : left ? `${bag.length - left} of ${bag.length} in the bag` : 'All packed'}>
      {bag.length > 0 && (
        <ul className={css.rows} aria-label="Bag list">
          {bag.map((b) => (
            <li key={b.id} className={css.stop}>
              <Tick done={b.done} label={b.title} onChange={() => void tickBag(o.id, b.id)} />
              <span className={b.done ? `${css.words} ${css.did}` : css.words}>{b.title}</span>
              <IconBtn icon="close" size={18} label={`Take ${b.title} off the list`} onClick={() => void dropFromBag(o.id, b.id)} />
            </li>
          ))}
        </ul>
      )}
      {!bag.length && last && (
        <Btn block onClick={() => void fillBag(o.id, sameBag(last))}>
          Same bag as last time
        </Btn>
      )}
      <form
        className={css.write}
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input className={ui.input} value={text} onChange={(e) => setText(e.target.value)} onBlur={add} placeholder="Something to pack" aria-label="Add to the bag list" enterKeyHint="done" maxLength={80} autoComplete="off" />
        <button type="submit" className={css.round} aria-label="Add it">
          <Icon name="plus" size={22} />
        </button>
      </form>
    </CardPage>
  );
}
