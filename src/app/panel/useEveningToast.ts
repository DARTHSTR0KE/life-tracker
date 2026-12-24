// "Still open today", once in the evening, as a note of Windows (rules/evening.ts). It is no question of
// the mentor and doesn't count as one.
import { useEffect } from 'react';
import { useHabitDay, useTargets } from '../../data/hooks';
import { isDesktop, notify } from '../../platform/desktop';
import { eveningSaid, recordEvening } from '../../platform/nudgeLog';
import { eveningText } from '../../rules/evening';
import { habitCompletion, HABITS } from '../../rules/habits';
import { useVocab } from '../../theme/themeStore';
import { useEvening } from '../useEvening';

export function useEveningToast(now: Date, day: string): void {
  const v = useVocab();
  const evening = useEvening()[0];
  const row = useHabitDay(evening?.day ?? day);
  const targets = useTargets(evening?.day ?? day);
  const minute = Math.floor(now.getTime() / 60_000);
  useEffect(() => {
    if (!isDesktop() || !evening || now.getTime() < evening.at || eveningSaid(evening.day)) return;
    const done = habitCompletion(row ?? { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 }, targets);
    const words = eveningText(evening, HABITS.filter((h) => !done[h]).map((h) => v.habitShort[h]));
    recordEvening(evening.day);
    if (words) void notify(words.title, words.body);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minute]);
}
