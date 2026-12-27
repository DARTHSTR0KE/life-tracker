// "A treat after it" (rules/tries.ts): when a big thing is done, or one that had moved, the treat he picked
// is offered at its normal price. It never takes it by itself.
import { create } from 'zustand';
import { Btn, TextLink } from '../components/kit';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { pointsBalance } from '../data/base';
import { db, type Reward } from '../data/db';
import { claimReward, NotEnoughPointsError } from '../data/shopRepo';
import { earnsTreat, helpsOf } from '../rules/tries';
import { useFeedback } from './feedback';
import css from './mentor/mentor.module.css';

export const useTreat = create<{ treat: Reward | null }>()(() => ({ treat: null }));

/** Right after Done. Quiet when it is out of reach: nothing is said about points he hasn't got. */
export async function offerTreat(taskId: string): Promise<void> {
  const helps = helpsOf(await db.tries.toArray());
  if (!helps.treat) return;
  const task = await db.tasks.get(taskId);
  const moved = await db.slips.where('task_id').equals(taskId).filter((s) => !s.deleted_at).count();
  if (!task || !earnsTreat(helps, { estimate_min: task.estimate_min, moved })) return;
  const treat = await db.rewards.get(helps.treat);
  if (treat && !treat.deleted_at && (await pointsBalance()) >= treat.cost) useTreat.setState({ treat });
}

export function TreatAsk() {
  const treat = useTreat((s) => s.treat);
  const say = useFeedback((s) => s.say);
  const close = () => useTreat.setState({ treat: null });
  if (!treat) return null;
  return (
    <Sheet open title={`And now: ${treat.name}`} onClose={close}>
      <p className={ui.muted}>You said it comes with something like this. It spends {treat.cost.toLocaleString('en-IN')} points.</p>
      <Btn
        block
        size="lg"
        className={css.button}
        onClick={async () => {
          close();
          try {
            await claimReward(treat.id);
            say(`${treat.name} is yours. Enjoy it.`);
          } catch (e) {
            if (!(e instanceof NotEnoughPointsError)) throw e;
          }
        }}
      >
        Get it
      </Btn>
      <TextLink className={css.link} onClick={close}>Not now</TextLink>
    </Sheet>
  );
}
