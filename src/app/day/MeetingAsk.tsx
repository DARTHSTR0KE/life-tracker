// The tick of a meeting: "I was there" or "Not for me" (docs/FEATURE-ROUND-4.md § 3).
import { useState } from 'react';
import { Btn } from '../../components/kit';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import { useEventFacts, useEventPlans } from '../../data/hooks';
import { meet, notForMe, unmeet } from '../../data/meetingsRepo';
import { NOTHING } from '../../data/outcome';
import type { EventPlan } from '../../rules/calendar';
import { repeats, wasThere } from '../../rules/meetings';
import { useFeedback } from '../feedback';
import { eventWhen } from '../plans/EventSheet';

/** The two answers, wherever a meeting is shown. */
export function MeetingAnswers({ p, onDone }: { p: EventPlan; onDone: () => void }) {
  const all = useEventPlans();
  const said = useEventFacts();
  const report = useFeedback((s) => s.report);
  const [not, setNot] = useState(false);
  const there = wasThere(p.cal, said);
  const again = repeats(p.cal, all.map((x) => x.cal));
  const gone = async (every: boolean) => {
    onDone();
    report(NOTHING, { undo: await notForMe(p.cal, every), text: every ? 'It is off your days now. Your calendar stays as it is' : 'Not on your day today' });
  };
  if (not)
    return (
      <div className={ui.stack}>
        <Btn block onClick={() => void gone(false)}>
          Only today
        </Btn>
        <Btn line block onClick={() => void gone(true)}>
          Every time
        </Btn>
        <p className={ui.faint}>Your calendar isn’t changed. You can bring it back in Settings, Calendars.</p>
      </div>
    );
  return (
    <div className={ui.stack}>
      <Btn
        block
        icon={there ? undefined : 'tick'}
        ghost={there}
        onClick={async () => {
          onDone();
          report(await (there ? unmeet(p.cal) : meet(p.cal)), { undo: () => (there ? meet(p.cal) : unmeet(p.cal)) });
        }}
      >
        {there ? 'I wasn’t there after all' : 'I was there'}
      </Btn>
      {!there && (
        <Btn line block onClick={() => (again ? setNot(true) : void gone(false))}>
          Not for me
        </Btn>
      )}
    </div>
  );
}

export function MeetingAsk({ id, onClose }: { id: string; onClose: () => void }) {
  const p = useEventPlans().find((e) => e.id === id);
  if (!p) return null;
  return (
    <Sheet open title={p.title} onClose={onClose}>
      <p className={ui.muted} style={{ margin: '0 0 16px' }}>{eventWhen(p)}</p>
      <MeetingAnswers p={p} onDone={onClose} />
    </Sheet>
  );
}
