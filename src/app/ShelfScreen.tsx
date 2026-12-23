import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Bar, Btn, cx, Heading, SectionHead, TextLink } from '../components/kit';
import { Segmented } from '../components/Segmented';
import ui from '../components/ui.module.css';
import { useVocab } from '../theme/themeStore';
import { useWide } from '../theme/useWide';
import { fill } from '../theme/vocabulary';
import { Cover } from './shelf/Cover';
import { ShelfSheets, type ShelfSheet } from './shelf/ShelfSheets';
import { itemLine, itemProgress, nextLine, useShelf, type Item, type Shelf } from './shelf/useShelf';
import { useWorld } from './useWorld';
import { WideShelf } from './wide/WideShelf';
import { WorldScene } from './WorldScene';
import css from './shelf/shelf.module.css';

export type Tab = 'now' | 'books' | 'games';
export const TABS: { value: Tab; label: string }[] = [
  { value: 'now', label: 'Now' },
  { value: 'books', label: 'Books' },
  { value: 'games', label: 'Games' },
];

/** Books and games on one shelf. */
export function ShelfScreen() {
  const wide = useWide();
  const s = useShelf();
  const world = useWorld();
  const [params, setParams] = useSearchParams();
  const [sheet, setSheet] = useState<ShelfSheet>(null);
  const asked = params.get('tab');
  const tab: Tab = asked === 'books' || asked === 'games' ? asked : 'now';
  // A link to one book or game opens it.
  const linked = params.get('open');
  const kind = linked ? [...s.onTheGo, ...s.next, ...s.booksDone.map((it) => ({ kind: 'book' as const, it })), ...s.gamesDone.map((it) => ({ kind: 'game' as const, it }))].find((x) => x.it.id === linked)?.kind : undefined;
  useEffect(() => {
    if (!linked || !kind) return;
    setSheet({ is: kind, id: linked });
    setParams({}, { replace: true });
  }, [linked, kind, setParams]);
  const setTab = (t: Tab) => setParams(t === 'now' ? {} : { tab: t }, { replace: true });
  const sheets = <ShelfSheets s={s} open={sheet} set={setSheet} />;
  // Reading, unless he is on a game right now.
  const doing = world.activity === 'game' ? 'game' : 'read';
  if (wide)
    return (
      <>
        <WideShelf s={s} world={world} doing={doing} open={setSheet} tab={tab} setTab={setTab} />
        {sheets}
      </>
    );
  return (
    <>
      <header className={css.scene}>
        <WorldScene world={world} activity={doing} left={0} viewH={339} top={61} noWindow />
        <div className={css.fade} />
        <div className={ui.scrim} />
        <Heading as="h1" size="screen" className={cx(css.title, ui.shade)}>
          Shelf
        </Heading>
      </header>
      <div className={css.page}>
        <div className={css.seg}>
          <Segmented<Tab> label="Show" value={tab} onChange={setTab} options={TABS} />
        </div>
        {tab === 'now' ? <NowTab s={s} open={setSheet} all={() => setTab(s.bookQueue.length >= s.gameQueue.length ? 'books' : 'games')} /> : <ListTab key={tab} kind={tab === 'books' ? 'book' : 'game'} s={s} open={setSheet} />}
      </div>
      {sheets}
    </>
  );
}

type Open = (o: ShelfSheet) => void;
export const openItem = (x: Item, open: Open) => open({ is: x.kind, id: x.it.id });

/** One thing on the go: cover, progress, and its quick button. */
export function GoingRow({ x, s, open }: { x: Item; s: Shelf; open: Open }) {
  const f = itemProgress(x);
  const timer = s.running?.game_id === x.it.id;
  return (
    <li className={css.item}>
      <button type="button" className={css.itemMain} onClick={() => openItem(x, open)} aria-label={`Open ${x.it.title}`}>
        <Cover item={x.it} w={62} />
        <span className={ui.grow}>
          <span className={css.name}>{x.it.title}</span>
          <span className={css.sub}>{timer ? 'Playing now' : itemLine(x)}</span>
          {f !== undefined && (
            <span className={css.bar}>
              <Bar value={f} />
            </span>
          )}
        </span>
      </button>
      <QuickBtn x={x} s={s} open={open} />
    </li>
  );
}
export function QuickBtn({ x, s, open }: { x: Item; s: Shelf; open: Open }) {
  if (x.kind === 'book' && x.it.pages_total && x.it.current_page >= x.it.pages_total)
    return (
      <button type="button" className={cx(ui.small, css.quickBtn)} onClick={() => void s.finish(x)}>
        Finish
      </button>
    );
  return (
    <button type="button" className={cx(ui.small, css.quickBtn)} aria-label={x.kind === 'book' ? `Add pages to ${x.it.title}` : `Add 1 hour to ${x.it.title}`} onClick={() => (x.kind === 'book' ? open({ is: 'pages', id: x.it.id }) : void s.addTime(x.it, 60))}>
      {x.kind === 'book' ? `+${s.target} p` : '+1 hr'}
    </button>
  );
}

function NowTab({ s, open, all }: { s: Shelf; open: Open; all: () => void }) {
  const v = useVocab();
  return (
    <>
      {s.onTheGo.length > 0 ? (
        <ul className={css.going}>
          {s.onTheGo.map((x) => (
            <GoingRow key={x.it.id} x={x} s={s} open={open} />
          ))}
        </ul>
      ) : (
        <section className={cx(ui.card, ui.main, css.empty)}>
          <Heading size="title">Nothing on the go</Heading>
          <p className={ui.muted}>{s.next.length ? 'Pick one from Up next, or add something new.' : 'Add the book you are reading or the game you are playing.'}</p>
          <div className={css.two}>
            <Btn ghost onClick={() => open({ is: 'addBook' })}>
              {v.books.addBook}
            </Btn>
            <Btn ghost onClick={() => open({ is: 'addGame' })}>
              {v.games.addGame}
            </Btn>
          </div>
        </section>
      )}
      {s.next.length > 0 && (
        <section className={css.next}>
          <SectionHead title="Up next" action={<TextLink onClick={all}>See all {s.next.length}</TextLink>} />
          <div className={css.covers}>
            {s.next.slice(0, 3).map((x) => (
              <button key={x.it.id} type="button" className={css.coverBtn} onClick={() => openItem(x, open)} aria-label={`${x.it.title}. ${nextLine(x)}`}>
                <Cover item={x.it} w={78} />
              </button>
            ))}
            <button type="button" className={cx(ui.small, css.pick)} onClick={() => open({ is: 'pick' })}>
              <Icon name="dice" size={26} />
              Pick one
            </button>
          </div>
        </section>
      )}
    </>
  );
}

/** The Books or the Games tab: on the go, up next, finished, add. */
export function ListTab({ kind, s, open }: { kind: 'book' | 'game'; s: Shelf; open: Open }) {
  const v = useVocab();
  const [q, setQ] = useState('');
  const [showDone, setShowDone] = useState(false);
  const book = kind === 'book';
  const w = book ? v.books : v.games;
  const hit = (x: Item) => !q.trim() || `${x.it.title} ${x.kind === 'book' ? (x.it.author ?? '') : ''}`.toLowerCase().includes(q.trim().toLowerCase());
  const going = s.onTheGo.filter((x) => x.kind === kind && hit(x));
  const next = s.next.filter((x) => x.kind === kind && hit(x));
  const done = (book ? s.booksDone.map((it): Item => ({ kind: 'book', it })) : s.gamesDone.map((it): Item => ({ kind: 'game', it }))).filter(hit);
  const many = (book ? s.bookQueue.length + s.booksDone.length : s.gameQueue.length + s.gamesDone.length) > 8;
  const year = book ? fill(v.books.year, { n: s.booksThisYear.length, goal: s.settings.yearBookGoal }) : fill(v.games.year, { n: s.gamesThisYear.length });
  return (
    <>
      <div className={css.listTop}>
        <span className={ui.muted}>{year}</span>
        <Btn size="mid" icon="plus" onClick={() => open({ is: book ? 'addBook' : 'addGame' })}>
          {book ? v.books.addBook : v.games.addGame}
        </Btn>
      </div>
      {many && <input className={ui.input} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={book ? 'Find a book' : 'Find a game'} aria-label={book ? 'Find a book' : 'Find a game'} />}
      {going.length > 0 && (
        <ul className={css.going}>
          {going.map((x) => (
            <GoingRow key={x.it.id} x={x} s={s} open={open} />
          ))}
        </ul>
      )}
      {!going.length && !next.length && !done.length && <p className={css.none}>{q ? 'Nothing found with that name.' : w.empty}</p>}
      {next.length > 0 && (
        <section className={css.next}>
          <SectionHead title="Up next" note={next.length} />
          <ItemList items={next} open={open} />
        </section>
      )}
      {done.length > 0 && (
        <section className={css.next}>
          <button type="button" className={css.fold} aria-expanded={showDone || !!q} onClick={() => setShowDone(!showDone)}>
            <Heading>{w.finished}</Heading>
            <span className={ui.faint}>{done.length}</span>
            <span className={showDone ? css.up : undefined}>
              <Icon name="down" size={18} />
            </span>
          </button>
          {(showDone || q) && <ItemList items={done} open={open} />}
        </section>
      )}
    </>
  );
}

function ItemList({ items, open }: { items: Item[]; open: Open }) {
  return (
    <ul className={css.list}>
      {items.map((x) => (
        <li key={x.it.id}>
          <button type="button" className={css.listItem} onClick={() => openItem(x, open)}>
            <Cover item={x.it} w={40} />
            <span className={ui.grow}>
              <span className={css.name}>{x.it.title}</span>
              <span className={css.sub}>{x.kind === 'book' ? [x.it.author, x.it.pages_total ? `${x.it.pages_total.toLocaleString('en-IN')} pages` : ''].filter(Boolean).join(', ') || 'Book' : nextLine(x)}</span>
            </span>
            <Icon name="chev" size={18} />
          </button>
        </li>
      ))}
    </ul>
  );
}
