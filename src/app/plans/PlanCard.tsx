import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { Btn, cx, Heading, TextLink } from '../../components/kit';
import ui from '../../components/ui.module.css';
import type { Plan } from '../../data/db';
import { useSettings } from '../../data/hooks';
import { onMyWay, startBag } from '../../data/plansRepo';
import { ruleOf } from '../../data/settings';
import { partnerName } from '../../rules/partner';
import { kindOf, withText } from '../../rules/planKinds';
import type { PlanMoment } from '../../rules/planTime';
import { BagList, BagSheet } from './BagList';
import { backText, cardWhen, planIcon } from './planText';
import css from './plans.module.css';

/** The plan that has the day: packing the day before, or where, when and who with on the day itself. */
export function PlanCard({ m, now, onEdit }: { m: PlanMoment<Plan>; now: Date; onEdit: (p: Plan) => void }) {
  const settings = useSettings();
  const [bag, setBag] = useState(false);
  const rule = ruleOf(settings);
  const { plan: p, phase } = m;
  const trip = kindOf(p) === 'trip';
  const top = (
    <button type="button" className={css.cardTop} onClick={() => onEdit(p)} aria-label={`Open ${p.title}`}>
      <span className={ui.grow}>
        <span className={css.cardWhen}>{cardWhen(m, now.getTime(), rule)}</span>
        <Heading as="span" size="title" className={css.cardTitle}>
          {p.title}
        </Heading>
      </span>
      {phase !== 'eve' && <Icon name={planIcon(p)} size={26} />}
    </button>
  );
  if (phase === 'eve')
    return (
      <section className={cx(ui.card, ui.main, css.card, css.packing)} aria-label="Packing">
        {top}
        {p.bag ? <BagList plan={p} /> : <TextLink onClick={() => void startBag(p.id)}>Start a bag list</TextLink>}
      </section>
    );
  const back = backText(p);
  const facts = [
    ['Leave home', p.leave_at],
    ['With', withText(p, partnerName(settings.partnerName))],
    [trip ? 'Back' : 'Until', back],
    ['Place', p.place?.trim() || null],
  ].filter((f): f is [string, string] => !!f[1]).slice(0, 3);
  // Once he has left there is nothing to tap. Without a time there is nothing to be early for.
  const canLeave = phase === 'today' && !p.left_at && !!p.time && (trip || !!p.leave_at);
  return (
    <section className={cx(ui.card, ui.main, css.card)} aria-label="Today’s plan">
      {top}
      {facts.length > 0 && (
        <dl className={css.facts}>
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {(canLeave || p.bag || trip) && (
        <div className={css.cardBtns}>
          {canLeave && (
            <Btn size="mid" onClick={() => void onMyWay(p.id)}>
              On my way
            </Btn>
          )}
          {(p.bag || trip) && (
            <Btn size="mid" ghost icon="bag" onClick={() => setBag(true)}>
              Bag list
            </Btn>
          )}
        </div>
      )}
      {bag && <BagSheet planId={p.id} onClose={() => setBag(false)} />}
    </section>
  );
}
