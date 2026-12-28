import { expect, it } from 'vitest';
import type { BookHit } from '../../platform/bookSearch';
import type { GameHit } from '../../platform/gameSearch';
import type { ComicHit } from '../../platform/comicSearch';
import { hitTitle, mixHits } from './AddShelf';

const all = <T,>(...titles: string[]) => titles.map((title) => ({ title, name: title }) as T);
const titles = (q: string, b: string[], g: string[], c: string[], n?: number) => mixHits(q, all<BookHit>(...b), all<GameHit>(...g), n, all<ComicHit>(...c)).map(hitTitle);

it('books, games and comics take turns, and what starts like the typed words comes first', () => {
  expect(titles('tide', ['The Long Tide', 'Tide Pools'], ['Low Tide'], ['Tide School'])).toEqual(['Tide School', 'Tide Pools', 'Low Tide', 'The Long Tide']);
});
it('“The” in front doesn’t push one out of the list', () => {
  const books = ['Last Ferry Home', 'Last Ferry Out', 'Last Ferry to Skye', 'Last Ferry 4', 'Last Ferry 5', 'Last Ferry 6', 'Last Ferry 7'];
  expect(titles('last ferry', books, [], ['The Last Ferryman'])).toContain('The Last Ferryman');
  expect(titles('the last ferry', books, [], ['The Last Ferryman'])).toContain('The Last Ferryman');
});
