// The one clock that runs: a task, a game, a book, a film or a walk, on whichever device it began.
import { useMemo } from 'react';
import { useActiveFocus, useBooks, useGames, useRunningSession, useSettings, useTasks } from '../data/hooks';
import { outingOf } from '../data/settings';
import { runningClock, type RemoteClock } from '../rules/remote';

export function useClock(now: Date): RemoteClock | null {
  const settings = useSettings();
  const [focus, game] = [useActiveFocus() ?? null, useRunningSession() ?? null];
  const [tasks, games, books] = [useTasks(), useGames(), useBooks()];
  const { reading, playLimit } = settings;
  const outing = outingOf(settings, now.getTime()) ? settings.outing : null;
  return useMemo(
    () => runningClock({ focus, game, playLimit, reading, outing, title: (of, id) => ({ task: tasks, game: games, book: books })[of].find((x) => x.id === id)?.title ?? null }),
    [focus, game, playLimit, reading, outing, tasks, games, books],
  );
}
