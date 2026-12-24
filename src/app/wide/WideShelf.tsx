import { Btn, cx, Bar, Heading } from '../../components/kit';
import { Segmented } from '../../components/Segmented';
import ui from '../../components/ui.module.css';
import { useVocab } from '../../theme/themeStore';
import { Cover } from '../shelf/Cover';
import type { ShelfSheet } from '../shelf/ShelfSheets';
import { itemLine, itemProgress, nextLine, type Item, type Shelf } from '../shelf/useShelf';
import { ListTab, openItem, TABS, type Tab } from '../ShelfScreen';
import type { World } from '../useWorld';
import { WorldScene } from '../WorldScene';
import css from './wideShelf.module.css';

const n = (x: number, one: string) => `${x} ${x === 1 ? one : `${one}s`}`;

/** Ro reads at the end of the room; what is on the go is in front, the rest below. */
export function WideShelf({ s, world, doing, open, tab, setTab }: { s: Shelf; world: World; doing: 'read' | 'game'; open: (o: ShelfSheet) => void; tab: Tab; setTab: (t: Tab) => void }) {
  const v = useVocab();
  const done = [...s.booksThisYear.map((it): Item => ({ kind: 'book', it })), ...s.gamesThisYear.map((it): Item => ({ kind: 'game', it }))].sort((a, b) => (b.it.finished_at ?? '').localeCompare(a.it.finished_at ?? ''));
  return (
    <div className={css.page}>
      <div className={css.front}>
      <header className={css.hero}>
        <WorldScene world={world} activity={doing} right noWindow />
        <div className={css.fade} />
        <div className={css.top}>
          <Heading as="h1" className={css.title}>
            Shelf
          </Heading>
          <Segmented<Tab> label="Show" fill={false} value={tab} onChange={setTab} options={TABS} />
        </div>
      </header>
        {tab === 'now' &&
          (s.onTheGo.length ? (
            <ul className={css.going}>
              {s.onTheGo.slice(0, 3).map((x) => (
                <Big key={x.it.id} x={x} s={s} open={open} />
              ))}
            </ul>
          ) : (
            <div className={css.none}>
              <Heading size="title">Nothing on the go</Heading>
              <p className={ui.muted}>{s.next.length ? 'Pick one from Up next, or add something new.' : 'Add the book you are reading or the game you are playing.'}</p>
            </div>
          ))}
      </div>
      {tab === 'now' ? (
        <div className={css.body}>
          {s.onTheGo.length > 3 && (
            <ul className={css.more}>
              {s.onTheGo.slice(3).map((x) => (
                <Big key={x.it.id} x={x} s={s} open={open} />
              ))}
            </ul>
          )}
          <div className={css.head}>
            <Heading>Up next</Heading>
            <span className={css.btns}>
              <Btn ghost size="mid" icon="plus" onClick={() => open({ is: 'addBook' })}>
                {v.books.addBook}
              </Btn>
              <Btn ghost size="mid" icon="plus" onClick={() => open({ is: 'addGame' })}>
                {v.games.addGame}
              </Btn>
              {s.next.length > 0 && (
                <Btn size="mid" icon="dice" onClick={() => open({ is: 'pick' })}>
                  Pick one for me
                </Btn>
              )}
            </span>
          </div>
          {s.next.length ? (
            <ul className={css.covers}>
              {s.next.map((x) => (
                <li key={x.it.id}>
                  <button type="button" className={css.coverBtn} onClick={() => openItem(x, open)} aria-label={`${x.it.title}. ${nextLine(x)}`}>
                    <Cover item={x.it} w={142} />
                    <span>{nextLine(x)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={ui.muted}>Nothing waiting. Add one for later.</p>
          )}
          {done.length > 0 && (
            <section>
              <Heading className={css.doneHead}>Finished this year</Heading>
              <div className={css.done}>
                {done.slice(0, 28).map((x) => (
                  <button key={x.it.id} type="button" className={css.coverBtn} onClick={() => openItem(x, open)} aria-label={x.it.title}>
                    <Cover item={x.it} w={62} />
                  </button>
                ))}
                <p className={css.count}>
                  {[s.booksThisYear.length && n(s.booksThisYear.length, 'book'), s.gamesThisYear.length && n(s.gamesThisYear.length, 'game')].filter(Boolean).map((line) => (
                    <span key={line as string}>{line}</span>
                  ))}
                </p>
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className={cx(css.body, css.listBody)}>
          <ListTab key={tab} kind={tab === 'books' ? 'book' : 'game'} s={s} open={open} />
        </div>
      )}
    </div>
  );
}

function Big({ x, s, open }: { x: Item; s: Shelf; open: (o: ShelfSheet) => void }) {
  const f = itemProgress(x);
  const book = x.kind === 'book';
  const read = book && !!x.it.pages_total && x.it.current_page >= x.it.pages_total;
  return (
    <li className={css.big}>
      <button type="button" className={css.coverBtn} onClick={() => openItem(x, open)} aria-label={`Open ${x.it.title}`}>
        <Cover item={x.it} w={104} />
      </button>
      <div className={ui.grow}>
        <p className={css.name}>{x.it.title}</p>
        <p className={css.sub}>{s.running?.game_id === x.it.id ? 'Playing now' : itemLine(x).replace('Game, ', '')}</p>
        {f !== undefined && <Bar value={f} />}
        <Btn ghost size="mid" className={css.quick} onClick={() => (read ? void s.finish(x) : book ? open({ is: 'pages', id: x.it.id }) : void s.addTime(x.it, 60))}>
          {read ? 'Finish' : book ? `+${s.target} pages` : '+1 hour'}
        </Btn>
      </div>
    </li>
  );
}
