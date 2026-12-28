import { WideHead } from '../../components/PageHead';
import { cx } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { usePicture } from '../../scenes/backdrop';
import { NowCard } from '../day/NowCard';
import { Planner } from '../day/Planner';
import css from '../day/planner.module.css';
import { AskHere, CallRo, useAppQuestion } from '../mentor/AppAsk';
import { useMentor } from '../mentor/useMentor';
import { HabitRow } from '../Habits';
import { useUnderDate, type useTodaySheets } from '../TodayScreen';
import { shortDay, type Day } from '../useDay';
import { useDeck } from '../useDeck';
import { usePictureNow } from '../usePictureNow';
import { useSecretsOut } from '../useSecretsOut';

/** Today on the laptop is the planner: the list, he in his room with what is on under him, and the day. */
export function WideToday({ d, sheets }: { d: Day; sheets: ReturnType<typeof useTodaySheets> }) {
  const { cards } = useDeck(d);
  const m = useMentor();
  const q = useAppQuestion(m);
  usePicture(usePictureNow(d), { aside: true, secrets: useSecretsOut(d) });
  return (
    <div className={css.wide}>
      <WideHead title={shortDay(d.day)} sub={useUnderDate(d)} />
      <Planner d={d} sheets={sheets}>
        <CallRo m={m} className={css.ro} />
        {q ? <AskHere m={m} q={q} /> : <NowCard wide d={d} cards={cards} sheets={sheets} />}
        <section className={cx(ui.glass, ui.solid, css.habits)} aria-label="Every day">
          <HabitRow size={46} />
        </section>
      </Planner>
    </div>
  );
}
