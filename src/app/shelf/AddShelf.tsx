// [44] One line for a book, a game or a comic: all are looked up, and typing it in always works.
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Btn, cx, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { Ask, Chips } from '../../components/rows';
import ui from '../../components/ui.module.css';
import { addBook } from '../../data/booksRepo';
import { addGame, setHltbHours } from '../../data/gamesRepo';
import { canScan, scanIsbn } from '../../platform/barcode';
import { lookupIsbn, searchBooks, type BookHit } from '../../platform/bookSearch';
import { lookupHours, searchGames, type GameHit, type SearchProblem } from '../../platform/gameSearch';
import { useSeries } from '../../data/hooks';
import { addSeries } from '../../data/seriesRepo';
import { aboutComic, comicNumbers, searchComics, type ComicHit } from '../../platform/comicSearch';
import { kindName, parseChapter, SERIES_KINDS, type SeriesKind } from '../../rules/comics';
import { useFeedback } from '../feedback';
import tasks from '../tasks/tasks.module.css';
import { useSearch } from '../useSearch';
import { chapterText, WEEKDAYS } from './ComicPage';
import { Cover } from './Cover';
import { Looking } from './Looking';
import css from './shelf.module.css';

const PROBLEM: Record<SearchProblem, string> = {
  offline: 'No connection, so I can’t look it up. Type it in, that works too.',
  signed_out: 'To look up games you have to be signed in: Settings, This device.',
  not_set_up: 'Looking up games isn’t set up yet.',
  failed: 'The list of games didn’t answer.',
};
type Kind = 'book' | 'game' | 'comic';
type Hit = { kind: 'book'; it: BookHit } | { kind: 'game'; it: GameHit } | { kind: 'comic'; it: ComicHit };
export const hitTitle = (h: Hit) => h.it.title;
/** "Manhwa, chapter 214", "Manga, ended, 48 chapters". */
const comicSub = (c: ComicHit) => {
  const [one, more] = c.kind === 'comic' ? ['issue', 'issues'] : ['chapter', 'chapters'];
  return [kindName(c.kind), c.ended && 'ended', c.out ? (c.ended ? `${c.out} ${more}` : `${one} ${c.out}`) : !c.ended && c.year].filter(Boolean).join(', ');
};
const hitId = (h: Hit) => (h.kind === 'book' ? h.it.olKey : h.kind === 'game' ? h.it.igdbId : `${h.it.source}${h.it.sourceId}`);
const hitSub = (h: Hit) =>
  h.kind === 'comic' ? comicSub(h.it) : h.kind === 'book' ? ['Book', h.it.author, h.it.year].filter(Boolean).join(', ') : ['Game', h.it.year, h.it.platforms.slice(0, 2).join(', ')].filter(Boolean).join(', ');

/** "Last ferry" finds "The Last Ferryman" too. */
const bare = (t: string) => t.trim().toLowerCase().replace(/^(the|an?) (?=\S)/, '');
/** What starts like the typed words comes first; books, games and comics take turns. */
export function mixHits(q: string, books: BookHit[], games: GameHit[], n = 6, comics: ComicHit[] = []): Hit[] {
  const typed = bare(q);
  const starts = (h: Hit) => (bare(hitTitle(h)).startsWith(typed) ? 0 : 1);
  const mixed: Hit[] = [];
  for (let i = 0; i < Math.max(books.length, games.length, comics.length); i++) {
    if (games[i]) mixed.push({ kind: 'game', it: games[i] });
    if (books[i]) mixed.push({ kind: 'book', it: books[i] });
    if (comics[i]) mixed.push({ kind: 'comic', it: comics[i] });
  }
  return mixed.map((h, i) => ({ h, i })).sort((a, b) => starts(a.h) - starts(b.h) || a.i - b.i).slice(0, n).map((x) => x.h);
}
const num = (t: string) => Number(t) || null;

function useSlow(busy: boolean, after = 1500): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setSlow(true), after);
    return () => (clearTimeout(t), setSlow(false));
  }, [busy, after]);
  return slow;
}

export function AddShelf() {
  const navigate = useNavigate();
  const say = useFeedback((s) => s.say);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<Kind | undefined>();
  const [picked, setPicked] = useState<Hit | null>(null);
  const [isbn, setIsbn] = useState<string | null>(null);
  const [size, setSize] = useState('');
  const [author, setAuthor] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [any, setAny] = useState(false);
  const books = useSearch(picked || (kind && kind !== 'book') ? '' : q, useCallback((t: string, signal: AbortSignal) => searchBooks(t, signal), []));
  const games = useSearch(picked || (kind && kind !== 'game') ? '' : q, useCallback((t: string) => searchGames(t, any ? 'any' : 'ps5'), [any]));
  const comics = useSearch(picked || (kind && kind !== 'comic') ? '' : q, useCallback(async (t: string) => ({ hits: await searchComics(t) }), []));
  const numbers = useNumbers(comics.data?.hits ?? null);
  const found = mixHits(q, books.data ?? [], games.data?.ok ? games.data.results : [], 6, numbers);
  const looking = books.loading || games.loading || comics.loading;
  const c = useComicFields();
  const mine = useSeries();
  // Typing it in never waits long for the lists.
  const slow = useSlow(looking);
  const problem = games.data && !games.data.ok ? games.data.problem : null;
  const noComics = kind === 'comic' && comics.data?.hits === null;
  const typed = q.trim();
  const what: Kind | undefined = picked?.kind ?? kind;
  const back = () => (picked ? setPicked(null) : navigate(-1));

  const choose = (h: Hit) => {
    if (h.kind === 'comic') {
      const have = mine.find((s) => s.source === h.it.source && s.source_id === h.it.sourceId);
      if (have) return navigate(`/shelf/comic/${have.id}`, { replace: true });
      // Who made it, and its day: a moment later.
      void aboutComic(h.it).then((it) => {
        if (!it) return;
        setPicked((p) => (p?.kind === 'comic' && p.it.sourceId === it.sourceId ? { kind: 'comic', it } : p));
        c.suggest(it.weekday);
      });
      c.start();
    }
    setPicked(h);
    setNote(null);
    setSize(h.kind === 'book' && h.it.pages ? String(h.it.pages) : '');
  };
  const scan = async () => {
    setNote(null);
    const r = await scanIsbn();
    if ('isbn' in r) {
      setIsbn(r.isbn);
      setKind('book');
      setNote('Looking up the barcode…');
      try {
        const hit = await lookupIsbn(r.isbn);
        if (hit) choose({ kind: 'book', it: hit });
        else setNote('Nobody knows this barcode. Type the title in, the number is kept with it.');
      } catch {
        setNote('No connection right now. Type the title in, the number is kept with it.');
      }
    } else if (r.problem === 'not_isbn') setNote('That one isn’t from a book. Try the one on the back cover.');
    else if (r.problem === 'unavailable') setNote('The scanner isn’t ready yet. Type the title in for now.');
  };
  const put = async () => {
    const title = picked ? hitTitle(picked) : typed;
    if (!title || !what) return;
    if (what === 'comic') {
      const h = picked?.kind === 'comic' ? picked.it : null;
      await addSeries({ title, kind: h?.kind ?? c.kind, author: h?.author, source: h?.source, source_id: h?.sourceId, cover_url: h?.coverUrl, out: h?.out, ended: h?.ended, chapter: parseChapter(c.at) ?? 0, weekday: h?.ended ? null : c.day || null });
      say(`${title} is on the shelf`);
    } else if (what === 'book') {
      const h = picked?.kind === 'book' ? picked.it : null;
      const b = await addBook(h ? { title, author: h.author, isbn: h.isbn, ol_key: h.olKey, cover_url: h.coverUrl, pages_total: num(size) } : { title, author, isbn, pages_total: num(size) });
      say(b.status === 'reading' ? `${title} is on the go` : `${title} is up next`);
    } else {
      const h = picked?.kind === 'game' ? picked.it : null;
      const g = await addGame({ title, igdb_id: h?.igdbId, cover_url: h?.coverUrl, est_hours: num(size), platform: h && any && !h.platforms.includes('PS5') ? h.platforms[0] : 'PS5' });
      if (!num(size)) void lookupHours(title).then((hours) => (hours ? setHltbHours(g.id, hours) : undefined));
      say(g.status === 'playing' ? `${title} is on the go` : `${title} is up next`);
    }
    navigate('/shelf', { replace: true });
  };

  return (
    <CardPage picture="game" back={back} say={picked ? hitTitle(picked) : 'What’s it called?'}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void put();
        }}
      >
        {picked ? (
          <div className={css.about}>
            <Cover item={{ title: hitTitle(picked), cover_url: picked.it.coverUrl }} w={96} />
            <div className={css.aboutText}>
              <p className={css.where}>{hitSub(picked)}{picked.kind === 'comic' && picked.it.out && !picked.it.ended ? ' is out' : ''}</p>
              {picked.kind === 'comic' ? <PlaceField value={c.at} set={c.setAt} /> : <SizeField kind={picked.kind} value={size} set={setSize} />}
            </div>
            {picked.kind === 'comic' && !picked.it.ended && <DayField value={c.day} set={c.setDay} />}
          </div>
        ) : (
          <>
            <input className={cx(ui.input, css.what)} value={q} autoFocus onChange={(e) => setQ(e.target.value)} placeholder="A game, a book or a comic" aria-label="A game, a book or a comic" autoComplete="off" enterKeyHint="search" />
            <Looking on={looking} />
            {note && <p className={css.quiet}>{note}</p>}
            {found.length > 0 && (
              <ul className={css.hits}>
                {found.map((h) => (
                  <li key={h.kind + hitId(h)}>
                    <button type="button" className={css.hit} onClick={() => choose(h)}>
                      <Cover item={{ title: hitTitle(h), cover_url: h.it.coverUrl }} w={38} />
                      <span className={ui.grow}>
                        <span className={css.hitName}>{hitTitle(h)}</span>
                        <span className={css.sub}>{hitSub(h)}</span>
                      </span>
                      <Icon name="plus" size={20} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {typed.length > 1 && (!looking || slow) && (
              <>
                <Ask>{found.length ? 'Not there? Put it on as it is' : 'What is it?'}</Ask>
                <Chips<Kind | 'none'>
                  label="What is it?"
                  value={kind ?? 'none'}
                  options={[
                    { value: 'game', label: 'A game' },
                    { value: 'book', label: 'A book' },
                    { value: 'comic', label: 'Manga or comic' },
                  ]}
                  onChange={(k) => setKind(k as Kind)}
                />
                {(problem || books.failed || noComics) && <p className={css.quiet}>{problem ? PROBLEM[problem] : books.failed ? 'The list of books didn’t answer.' : 'I can’t look comics up right now. Type it in, that works too.'}</p>}
                {kind && kind !== 'comic' && <SizeField kind={kind} value={size} set={setSize} />}
                {kind === 'comic' && (
                  <>
                    <Ask>Which kind?</Ask>
                    <Chips label="Which kind?" value={c.kind} options={SERIES_KINDS} onChange={c.setKind} />
                    <PlaceField value={c.at} set={c.setAt} />
                    <DayField value={c.day} set={c.setDay} />
                  </>
                )}
                {kind === 'book' && (
                  <>
                    <Ask htmlFor="shelf-author">Who wrote it?</Ask>
                    <input id="shelf-author" className={cx(ui.input, css.what)} value={author} onChange={(e) => setAuthor(e.target.value)} autoComplete="off" />
                  </>
                )}
              </>
            )}
          </>
        )}
        <Btn type="submit" block size="lg" className={tasks.save} disabled={!what || (!picked && !typed)}>
          Put it on the shelf
        </Btn>
      </form>
      {!picked && (canScan() || (typed.length > 1 && games.data?.ok)) && (
        <div className={tasks.links}>
          {canScan() && (
            <TextLink icon="scan" onClick={() => void scan()}>
              Scan a book
            </TextLink>
          )}
          {typed.length > 1 && games.data?.ok && (
            <TextLink quiet onClick={() => setAny(!any)}>
              {any ? 'PS5 games only' : 'Games for everything, not only PS5'}
            </TextLink>
          )}
        </div>
      )}
    </CardPage>
  );
}

/** What a series needs: which kind, where he is in it, and its day. */
function useComicFields() {
  const [kind, setKind] = useState<SeriesKind>('manga');
  const [at, setAt] = useState('');
  const [day, setDay] = useState<number | undefined>();
  return {
    kind, setKind, at, setAt, day, setDay,
    start: () => (setAt(''), setDay(undefined)),
    /** The look-up's day, unless he picked one. */
    suggest: (w: number | null) => setDay((d) => d ?? w ?? undefined),
  };
}
/** The hits, and a moment later the newest chapter of the first ones. */
const NUMBERS = 4;
function useNumbers(hits: ComicHit[] | null): ComicHit[] {
  const [got, setGot] = useState<Awaited<ReturnType<typeof comicNumbers>>>(new Map());
  useEffect(() => {
    let on = true;
    const ask = (hits ?? []).slice(0, NUMBERS).filter((h) => h.out === null);
    if (ask.length) void comicNumbers(ask).then((n) => on && setGot(n));
    return () => void (on = false);
  }, [hits]);
  return (hits ?? []).map((h) => {
    const n = got.get(h.source + h.sourceId);
    return n ? { ...h, out: n.out ?? h.out, ended: n.ended ?? h.ended } : h;
  });
}

function PlaceField({ value, set }: { value: string; set: (t: string) => void }) {
  return (
    <div className={css.size}>
      <Ask htmlFor="shelf-place">Where are you in it?</Ask>
      <input id="shelf-place" className={ui.input} inputMode="decimal" value={value} onChange={(e) => set(chapterText(e.target.value))} placeholder="Empty: from the start" autoComplete="off" />
    </div>
  );
}
function DayField({ value, set }: { value: number | undefined; set: (d: number) => void }) {
  return (
    <div className={css.days}>
      <Ask>New ones come on</Ask>
      <Chips label="New ones come on" value={value} options={WEEKDAYS} onChange={set} />
    </div>
  );
}

function SizeField({ kind, value, set }: { kind: Kind; value: string; set: (t: string) => void }) {
  return (
    <div className={css.size}>
      <Ask htmlFor="shelf-size">{kind === 'book' ? 'Pages' : 'Hours it takes'}</Ask>
      <input id="shelf-size" className={ui.input} inputMode="numeric" value={value} onChange={(e) => set(e.target.value.replace(/\D/g, '').slice(0, 5))} placeholder={kind === 'book' ? 'If you know' : 'Empty: I look it up'} />
    </div>
  );
}
