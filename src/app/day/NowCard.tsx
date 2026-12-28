// What is on, with its buttons, and the way back to the one he left (docs/FEATURE-ROUND-4.md § 1, § 5).
import { Deck } from '../../components/Deck';
import { Btn, cx, TextLink } from '../../components/kit';
import { extendFocus } from '../../data/tasksRepo';
import { youWereAt, type DeckCard } from '../../rules/deck';
import { isRunning, useDeckActions } from '../useDeck';
import { useClockLine } from '../mentor/useClockLine';
import { openTalk } from '../mentor/talk';
import type { useTodaySheets } from '../TodayScreen';
import type { Day } from '../useDay';
import { useTakeUp } from './usePlanner';
import css from './wayBack.module.css';

/** "Back to “Annual report”. You were at: the numbers on page 3", with Go on. Only while another one is on. */
export function WayBack({ d, className }: { d: Day; className?: string }) {
  const takeUp = useTakeUp(d);
  const w = d.waiting;
  if (!w || !d.focus || d.focus.task_id === w.taskId) return null;
  return (
    <button type="button" className={cx(css.back, className)} onClick={() => void takeUp(w.taskId)}>
      <span>
        <b>Back to “{w.task.title}”</b>
        <small>{youWereAt(w.line)}</small>
      </span>
      <span>Go on</span>
    </button>
  );
}

export function NowCard({ d, cards, sheets, wide }: { d: Day; cards: readonly DeckCard[]; sheets: ReturnType<typeof useTodaySheets>; wide?: boolean }) {
  const { run, open, pointsOf } = useDeckActions(d, sheets);
  const line = useClockLine(d);
  const some = d.tasks.some((t) => t.status === 'open');
  const more = (c: DeckCard) =>
    isRunning(d, c) ? (
      <>
        <Btn line onClick={() => void extendFocus(d.running!.id, 15)}>
          15 min more
        </Btn>
        <TextLink onClick={() => openTalk('call', 'main', { id: c.id })}>Help me</TextLink>
      </>
    ) : (c.act === 'start' || c.act === 'add' || c.act === 'ideas') && some ? (
      <Btn line to="/plan/one">
        Pick one for me
      </Btn>
    ) : null;
  return <Deck cards={cards} onAct={run} onOpen={open} pointsOf={pointsOf} more={wide ? more : undefined} says={(c) => (isRunning(d, c) ? line : null)} under={(c) => isRunning(d, c) && <WayBack d={d} />} />;
}
