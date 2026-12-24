// [44] One line for a book or a game: both are looked up, and typing it in always works.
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
import { useFeedback } from '../feedback';
import tasks from '../tasks/tasks.module.css';
import { useSearch } from '../useSearch';
import { Cover } from './Cover';
import { Looking } from './Looking';
import css from './shelf.module.css';

const PROBLEM: Record<SearchProblem, string> = {
  offline: 'No connection, so I can’t look it up. Type it in, that works too.',
  signed_out: 'To look up games you have to be signed in: Settings, This device.',
  not_set_up: 'Looking up games isn’t set up yet.',
  failed: 'The list of games didn’t answer.',
};
type Kind = 'book' | 'game';
type Hit = { kind: 'book'; it: BookHit } | { kind: 'game'; it: GameHit };
const hitTitle = (h: Hit) => h.it.title;
const hitSub = (h: Hit) =>
  h.kind === 'book' ? ['Book', h.it.author, h.it.year].filter(Boolean).join(', ') : ['Game', h.it.year, h.it.platforms.slice(0, 2).join(', ')].filter(Boolean).join(', ');

/** What starts like the typed words comes first; books and games take turns. */
export function mixHits(q: string, books: BookHit[], games: GameHit[], n = 6): Hit[] {
  const starts = (h: Hit) => (hitTitle(h).toLowerCase().startsWith(q.trim().toLowerCase()) ? 0 : 1);
  const mixed: Hit[] = [];
  for (let i = 0; i < Math.max(books.length, games.length); i++) {
    if (games[i]) mixed.push({ kind: 'game', it: games[i] });
    if (books[i]) mixed.push({ kind: 'book', it: books[i] });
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
  const books = useSearch(picked || kind === 'game' ? '' : q, useCallback((t: string, signal: AbortSignal) => searchBooks(t, signal), []));
  const games = useSearch(picked || kind === 'book' ? '' : q, useCallback((t: string) => searchGames(t, any ? 'any' : 'ps5'), [any]));
  const found = mixHits(q, books.data ?? [], games.data?.ok ? games.data.results : []);
  const looking = books.loading || games.loading;
  // Typing it in never waits long for the lists.
  const slow = useSlow(looking);
  const problem = games.data && !games.data.ok ? games.data.problem : null;
  const typed = q.trim();
  const what: Kind | undefined = picked?.kind ?? kind;
  const back = () => (picked ? setPicked(null) : navigate(-1));

  const choose = (h: Hit) => {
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
    if (what === 'book') {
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
              <p className={css.where}>{hitSub(picked)}</p>
              <SizeField kind={picked.kind} value={size} set={setSize} />
            </div>
          </div>
        ) : (
          <>
            <input className={cx(ui.input, css.what)} value={q} autoFocus onChange={(e) => setQ(e.target.value)} placeholder="A game or a book" aria-label="A game or a book" autoComplete="off" enterKeyHint="search" />
            <Looking on={looking} />
            {note && <p className={css.quiet}>{note}</p>}
            {found.length > 0 && (
              <ul className={css.hits}>
                {found.map((h) => (
                  <li key={h.kind + (h.kind === 'book' ? h.it.olKey : h.it.igdbId)}>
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
                  ]}
                  onChange={(k) => setKind(k as Kind)}
                />
                {(problem || books.failed) && <p className={css.quiet}>{problem ? PROBLEM[problem] : 'The list of books didn’t answer.'}</p>}
                {kind && <SizeField kind={kind} value={size} set={setSize} />}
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

function SizeField({ kind, value, set }: { kind: Kind; value: string; set: (t: string) => void }) {
  return (
    <div className={css.size}>
      <Ask htmlFor="shelf-size">{kind === 'book' ? 'Pages' : 'Hours it takes'}</Ask>
      <input id="shelf-size" className={ui.input} inputMode="numeric" value={value} onChange={(e) => set(e.target.value.replace(/\D/g, '').slice(0, 5))} placeholder={kind === 'book' ? 'If you know' : 'Empty: I look it up'} />
    </div>
  );
}
