// Manga, manhwa and comics on the Shelf: what is new first, "+1" with its cheer and Undo, and the end.
import type { Series } from '../../data/db';
import { useSeries, useTodayKey } from '../../data/hooks';
import { finishSeries, readChapter } from '../../data/seriesRepo';
import { getOrCreateDay } from '../../data/habitsRepo';
import { chapterPages, hasNew, inShelfOrder, nextChapter } from '../../rules/comics';
import type { Pickable } from '../../rules/tonight';
import { useFeedback } from '../feedback';
import { useForYesterday } from '../ForYesterday';
import { celebratePages } from '../moments';

const last = (a: Series, b: Series) => (b.finished_at ?? '').localeCompare(a.finished_at ?? '');

export function useComics() {
  const all = useSeries();
  const day = useTodayKey();
  const yesterday = useForYesterday();
  const report = useFeedback((s) => s.report);
  const by = (status: Series['status']) => all.filter((s) => s.status === status);
  const following = inShelfOrder(by('following'), day);
  return {
    day,
    all,
    following,
    aside: inShelfOrder(by('aside'), day),
    finished: by('finished').sort(last),
    /** How many have something new. */
    fresh: following.filter(hasNew).length,
    find: (id: string) => all.find((s) => s.id === id),
    read: async (s: Series) => {
      const on = yesterday.on ? yesterday.night! : day;
      yesterday.used();
      const row = await getOrCreateDay(on);
      const r = await readChapter(s.id, on);
      if (!r) return;
      report(r.out, { undo: r.undo });
      const was = row.pages_read;
      const before = { steps: row.steps, pushups_done: !!row.pushups_done, plank_done: !!row.plank_done, pages_read: was };
      await celebratePages(r.pages, before, { ...before, pages_read: was + r.pages }, r.out, r.undo);
    },
    finish: async (s: Series) => report(await finishSeries(s.id)),
  };
}
export type Comics = ReturnType<typeof useComics>;

/** For "Find me one": one with something new is a short one, about as long as a few pages. */
export const comicPick = (s: Series): Pickable => ({ id: s.id, kind: 'series', begun: s.chapter > 0, hoursLeft: chapterPages(s.kind) / 60 });
export const comicPath = (s: { id: string }): string => `/shelf/comic/${s.id}`;
export const readLabel = (s: Series): string => `Read ${nextChapter(s)}`;
