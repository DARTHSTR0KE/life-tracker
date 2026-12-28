// Books and games together: what is on the go, what is next, and the quick buttons.
import { finishBook, readPages, restorePages, setPage } from '../../data/booksRepo';
import { deletePlayTime, finishGame, gameHours, logPlay } from '../../data/gamesRepo';
import type { Book, Game } from '../../data/db';
import { useBooks, useGames, useHabitDay, useRunningSession, useSettings, useTodayKey, useTargets } from '../../data/hooks';
import { NOTHING, type Outcome } from '../../data/outcome';
import type { Mood, Pace } from '../../rules/liked';
import { byAdded } from '../../rules/order';
import { PAGES_AN_HOUR, type Pickable } from '../../rules/tonight';
import { useFeedback } from '../feedback';
import { useForYesterday } from '../ForYesterday';
import { celebratePages } from '../moments';
import { useJustFinished } from './HowItWas';

export type Item = { kind: 'book'; it: Book } | { kind: 'game'; it: Game };
export const hrs = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const last = (a: { finished_at: string | null }, b: { finished_at: string | null }) => (b.finished_at ?? '').localeCompare(a.finished_at ?? '');

export function useShelf() {
  const books = useBooks();
  const games = useGames();
  const day = useTodayKey();
  const settings = useSettings();
  const habit = useHabitDay(day);
  const targets = useTargets(day);
  const running = useRunningSession();
  const report = useFeedback((s) => s.report);

  const reading = books.filter((b) => b.status === 'reading').sort(byAdded);
  const playing = games.filter((g) => g.status === 'playing').sort(byAdded);
  const bookQueue = books.filter((b) => b.status === 'want').sort(byAdded);
  const gameQueue = games.filter((g) => g.status === 'backlog').sort(byAdded);
  const booksDone = books.filter((b) => b.status === 'finished').sort(last);
  const gamesDone = games.filter((g) => g.status === 'finished').sort(last);
  const year = day.slice(0, 4);
  const thisYear = <T extends { finished_at: string | null }>(l: T[]) => l.filter((x) => (x.finished_at ?? '').startsWith(year));
  const todayPages = habit?.pages_read ?? 0;
  const yesterday = useForYesterday();
  const nightRow = useHabitDay(yesterday.night ?? '');

  /** Runs a page change, with its points, its cheer and Undo. */
  const pages = async (book: Book, run: (on: string) => Promise<Outcome>, added: number) => {
    const [on, row] = yesterday.on ? [yesterday.night!, nightRow] : [day, habit];
    yesterday.used();
    const was = row?.pages_read ?? 0;
    const undo = () => restorePages(book.id, book.current_page, was, on);
    const out = await run(on);
    report(out, { undo });
    if (added <= 0) return;
    const before = { steps: row?.steps ?? 0, pushups_done: !!row?.pushups_done, plank_done: !!row?.plank_done, pages_read: was };
    await celebratePages(added, before, { ...before, pages_read: was + added }, out, undo);
  };

  return {
    day,
    settings,
    running,
    todayPages,
    target: targets.pages,
    reading,
    playing,
    onTheGo: [...reading.map((it): Item => ({ kind: 'book', it })), ...playing.map((it): Item => ({ kind: 'game', it }))],
    next: [...bookQueue.map((it): Item => ({ kind: 'book', it })), ...gameQueue.map((it): Item => ({ kind: 'game', it }))].sort((a, b) => byAdded(a.it, b.it)),
    bookQueue,
    gameQueue,
    booksDone,
    gamesDone,
    booksThisYear: thisYear(booksDone),
    gamesThisYear: thisYear(gamesDone),
    addPages: (b: Book, n: number) => pages(b, (on) => readPages(b.id, n, on), b.pages_total ? Math.min(n, b.pages_total - b.current_page) : n),
    toPage: (b: Book, p: number) => pages(b, (on) => setPage(b.id, p, on), p - b.current_page),
    addTime: async (g: Game, minutes: number) => {
      const added = await logPlay(g.id, minutes);
      if (added) report(NOTHING, { undo: () => deletePlayTime(added.id) });
    },
    find: (id: string): Item | undefined => {
      const book = books.find((b) => b.id === id);
      const game = games.find((g) => g.id === id);
      return book ? { kind: 'book', it: book } : game ? { kind: 'game', it: game } : undefined;
    },
    finish: async (x: Item) => {
      report(await (x.kind === 'book' ? finishBook(x.it.id) : finishGame(x.it.id)));
      useJustFinished.getState().ask(x.it.id);
    },
    lastFelt: lastFelt(booksDone, gamesDone),
  };
}
export type Shelf = ReturnType<typeof useShelf>;

/** The last one he finished and said something about. */
function lastFelt(books: readonly Book[], games: readonly Game[]): { title: string; mood: Mood; pace: Pace | null } | null {
  const it = [...books, ...games].filter((x) => x.mood).sort(last)[0];
  return it ? { title: it.title, mood: it.mood!, pace: it.pace } : null;
}
/** What he said about it; a book nobody has said anything about is like the last one by the same writer. */
export function feltOf(x: Item, booksDone: readonly Book[]): { felt: Mood | null; pace: Pace | null } {
  const by = x.kind === 'book' && !x.it.mood && x.it.author ? booksDone.find((b) => b.mood && b.author === x.it.author) : undefined;
  const it = by ?? x.it;
  return { felt: it.mood, pace: it.pace };
}

export const itemProgress = (x: Item): number | undefined => {
  const [at, of] = x.kind === 'book' ? [x.it.current_page, x.it.pages_total ?? 0] : [x.it.hours_logged, gameHours(x.it)];
  return of > 0 ? Math.min(1, at / of) : undefined;
};
const num = (n: number) => n.toLocaleString('en-IN');
/** "Page 142 of 310", "12 of about 28 hours". */
export function itemLine(x: Item): string {
  if (x.kind === 'book') return x.it.pages_total ? `Page ${num(x.it.current_page)} of ${num(x.it.pages_total)}` : x.it.current_page ? `Page ${num(x.it.current_page)}` : 'Just started';
  const h = gameHours(x.it);
  return h ? `${hrs(x.it.hours_logged)} of about ${hrs(h)} hours` : x.it.hours_logged ? `${hrs(x.it.hours_logged)} ${x.it.hours_logged === 1 ? 'hour' : 'hours'} so far` : 'Just started';
}
/** "Book, 290 pages", "Game, about 12 hours". */
export function nextLine(x: Item): string {
  if (x.kind === 'book') return x.it.pages_total ? `Book, ${num(x.it.pages_total)} pages` : 'Book';
  const h = gameHours(x.it);
  return h ? `Game, about ${hrs(h)} hours` : 'Game';
}
export const itemPath = (x: Item): string => `/shelf/${x.kind}/${x.it.id}`;
/** Read to its last page. */
export const readOut = (x: Item): boolean => x.kind === 'book' && !!x.it.pages_total && x.it.current_page >= x.it.pages_total;

/** What [43] looks at. */
export function pickable(x: Item): Pickable {
  const h = x.kind === 'game' ? gameHours(x.it) : 0;
  return x.kind === 'book'
    ? { id: x.it.id, kind: 'book', begun: x.it.status === 'reading' && x.it.current_page > 0, hoursLeft: x.it.pages_total ? (x.it.pages_total - x.it.current_page) / PAGES_AN_HOUR : null }
    : { id: x.it.id, kind: 'game', begun: x.it.status === 'playing' && x.it.hours_logged > 0, hoursLeft: h ? Math.max(0, h - x.it.hours_logged) : null };
}
