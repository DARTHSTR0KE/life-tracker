// "How was it?" after the last page or the end of a game: two taps, both can be skipped
// (docs/FEATURE-ROUND-4.md § 17). "Find me one" goes by it.
import { create } from 'zustand';
import { TextLink } from '../../components/kit';
import { Ask, Chips } from '../../components/rows';
import { Sheet } from '../../components/Sheet';
import { setFelt } from '../../data/likedRepo';
import { MOOD_WORDS, MOODS, PACE_WORDS, PACES } from '../../rules/liked';
import tasks from '../tasks/tasks.module.css';
import { useShelf, type Item } from './useShelf';
import css from './shelf.module.css';

/** The one just finished. */
export const useJustFinished = create<{ id: string | null; ask: (id: string | null) => void }>()((set) => ({ id: null, ask: (id) => set({ id }) }));

/** Mood and pace; a second tap takes one away again. */
export function Felt({ x, onBoth }: { x: Item; onBoth?: () => void }) {
  const { mood, pace } = x.it;
  const put = (patch: Parameters<typeof setFelt>[2]) => void setFelt(x.kind, x.it.id, patch).then((both) => both && onBoth?.());
  return (
    <div className={css.felt}>
      <Ask>Mood</Ask>
      <Chips label="Mood" value={mood ?? undefined} options={MOODS.map((value) => ({ value, label: MOOD_WORDS[value] }))} onChange={(m) => put({ mood: m === mood ? null : m })} />
      <Ask>Pace</Ask>
      <Chips label="Pace" value={pace ?? undefined} options={PACES.map((value) => ({ value, label: PACE_WORDS[value] }))} onChange={(p) => put({ pace: p === pace ? null : p })} />
    </div>
  );
}

export function HowItWas() {
  const { id, ask } = useJustFinished();
  const x = useShelf().find(id ?? '');
  if (!x || x.it.status !== 'finished') return null;
  const close = () => ask(null);
  return (
    <Sheet open title={`How was ${x.it.title}?`} onClose={close}>
      <Felt x={x} onBoth={close} />
      <div className={tasks.links}>
        <TextLink quiet onClick={close}>
          {x.it.mood || x.it.pace ? 'That’s all' : 'Skip'}
        </TextLink>
      </div>
    </Sheet>
  );
}
