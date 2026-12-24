import { useEffect } from 'react';
import { create } from 'zustand';
import { cx } from '../components/kit';
import ui from '../components/ui.module.css';
import type { Slip } from '../data/db';
import { answerSlip, slipSince } from '../data/slipsRepo';
import { asksEasier, SLIP_EASIER, SLIP_REASONS } from '../rules/slips';
import css from './whySlipped.module.css';

/** The one slip he is asked about, on the screens that ask. Nothing waits for an answer. */
export const useSlipAsk = create<{ on: boolean; slip: Slip | null; easier: boolean; skipped: ReadonlySet<string> }>()(() => ({ on: false, slip: null, easier: false, skipped: new Set() }));

/** On a screen that asks (Goodnight, "Still open today"): the slip to ask about, or null. */
export function useAsksWhy(): Slip | null {
  useEffect(() => {
    useSlipAsk.setState({ on: true, slip: null, easier: false });
    return () => useSlipAsk.setState({ on: false, slip: null, easier: false });
  }, []);
  return useSlipAsk((s) => s.slip);
}

/** Right after a move of his: is there something to ask? `since`: the moment before the move. */
export async function askWhy(taskId: string, since: string): Promise<void> {
  if (!useSlipAsk.getState().on) return;
  const slip = await slipSince(taskId, since);
  const { on, skipped } = useSlipAsk.getState();
  if (on && slip && !skipped.has(slip.id)) useSlipAsk.setState({ slip, easier: false });
}
const done = () => useSlipAsk.setState({ slip: null, easier: false });
/** The move was undone: the question goes with it. */
export const forgetWhy = (taskId: string) => useSlipAsk.getState().slip?.task_id === taskId && done();

/** "What got in the way?" and, when it slips again, "What would have made it easier?" */
export function WhySlipped({ slip, className }: { slip: Slip; className?: string }) {
  const easier = useSlipAsk((s) => s.easier);
  const skip = () => {
    useSlipAsk.setState((s) => ({ skipped: new Set([...s.skipped, slip.id]) }));
    done();
  };
  const question = easier ? 'What would have made it easier?' : 'What got in the way?';
  return (
    <div className={cx(css.why, className)} role="group" aria-label={`${slip.title}: ${question}`}>
      <p className={ui.muted}>{question}</p>
      <div className={ui.chips}>
        {easier
          ? SLIP_EASIER.map((e) => (
              <button key={e.code} type="button" className={ui.chip} onClick={() => void answerSlip(slip.id, { easier: e.code }).then(done)}>
                {e.words}
              </button>
            ))
          : SLIP_REASONS.map((r) => (
              <button key={r.code} type="button" className={ui.chip} onClick={() => void answerSlip(slip.id, { reason: r.code }).then(asksEasier(slip) ? () => useSlipAsk.setState({ easier: true }) : done)}>
                {r.words}
              </button>
            ))}
        <button type="button" className={css.skip} onClick={skip}>
          Skip
        </button>
      </div>
    </div>
  );
}
