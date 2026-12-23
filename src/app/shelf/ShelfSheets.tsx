import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { List, ListRow } from '../../components/ListRow';
import { Bar, Btn, Heading, IconBtn, SectionHead, TextLink } from '../../components/kit';
import { NumberSheet } from '../../components/NumberSheet';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import { removeBook, setBookPages, startReading } from '../../data/booksRepo';
import { db, type Book, type Game, type GameSession } from '../../data/db';
import { gameHours, moveToUpNext, removeGame, setGameHours, startPlaying, startSession, stopSession } from '../../data/gamesRepo';
import { useNow, useSettings } from '../../data/hooks';
import { RULES } from '../../rules/config';
import { bookFinishDay, gameFinishPoints, playProgress } from '../../rules/media';
import { useVocab } from '../../theme/themeStore';
import { fill } from '../../theme/vocabulary';
import { AddBookSheet } from '../AddBookSheet';
import { AddGameSheet } from '../AddGameSheet';
import { AddTimeSheet, sessionDay } from '../AddTimeSheet';
import { ForYesterday } from '../ForYesterday';
import { Cover } from './Cover';
import { hrs, itemLine, itemProgress, nextLine, type Item, type Shelf } from './useShelf';
import css from './shelf.module.css';
import { bedtimeAt } from '../../data/settings';
import { plainTime } from '../../rules/myDay';

const dayFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' });

export type ShelfSheet = { is: 'book' | 'game' | 'pages'; id: string } | { is: 'pick' | 'addBook' | 'addGame' } | null;

/** Everything that opens over the shelf. */
export function ShelfSheets({ s, open, set }: { s: Shelf; open: ShelfSheet; set: (o: ShelfSheet) => void }) {
  const close = () => set(null);
  const all = [...s.onTheGo, ...s.next, ...s.booksDone.map((it): Item => ({ kind: 'book', it })), ...s.gamesDone.map((it): Item => ({ kind: 'game', it }))];
  const item = open && 'id' in open ? all.find((x) => x.it.id === open.id) : undefined;
  return (
    <>
      <AddBookSheet open={open?.is === 'addBook'} onClose={close} />
      <AddGameSheet open={open?.is === 'addGame'} onClose={close} />
      {open?.is === 'pages' && item?.kind === 'book' && <PagesSheet key={item.it.id} s={s} book={item.it} onClose={close} />}
      {open?.is === 'book' && item?.kind === 'book' && <BookSheet s={s} book={item.it} onClose={close} onPages={() => set({ is: 'pages', id: item.it.id })} />}
      {open?.is === 'game' && item?.kind === 'game' && <GameSheet s={s} game={item.it} onClose={close} />}
      {open?.is === 'pick' && <PickSheet s={s} onClose={close} />}
    </>
  );
}

/** How many pages, with a stepper; or the page you are on. */
function PagesSheet({ s, book, onClose }: { s: Shelf; book: Book; onClose: () => void }) {
  const left = book.pages_total ? Math.max(0, book.pages_total - book.current_page) : Infinity;
  const cap = (x: number) => Math.max(1, Math.min(left, x));
  const [n, setN] = useState(() => cap(s.target));
  const [typing, setTyping] = useState(false);
  if (typing) return <NumberSheet open title="Which page are you on?" initial={book.current_page} onClose={onClose} onSave={(p) => void s.toPage(book, p)} />;
  return (
    <Sheet open title={book.title} onClose={onClose}>
      <div className={css.stepper}>
        <IconBtn icon="minus" label="One page less" onClick={() => setN(cap(n - 1))} className={css.step} />
        <span className={css.stepNow} aria-live="polite">
          <Heading as="span" size="hero">
            {n}
          </Heading>
          <span className={ui.faint}>{n === 1 ? 'page' : 'pages'}</span>
        </span>
        <IconBtn icon="plus" label="One page more" onClick={() => setN(cap(n + 1))} className={css.step} />
      </div>
      <div className={css.quick}>
        {[1, 5, 10, 20, 50].map((x) => (
          <button key={x} type="button" className={n === x ? `${ui.chip} ${ui.chipOn}` : ui.chip} onClick={() => setN(cap(x))}>
            {x}
          </button>
        ))}
      </div>
      <p className={`${ui.faint} ${css.center}`}>
        Page {book.current_page} to {book.current_page + n}
        {book.pages_total ? ` of ${book.pages_total.toLocaleString('en-IN')}` : ''}
      </p>
      <div className={css.center}>
        <ForYesterday />
      </div>
      <Btn
        block
        size="lg"
        onClick={() => {
          onClose();
          void s.addPages(book, n);
        }}
      >
        Add {n} {n === 1 ? 'page' : 'pages'}
      </Btn>
      <div className={css.center}>
        <TextLink onClick={() => setTyping(true)}>Type the page I am on</TextLink>
      </div>
    </Sheet>
  );
}

const Top = ({ x, children }: { x: Item; children: React.ReactNode }) => (
  <div className={css.sheetTop}>
    <Cover item={x.it} w={88} />
    <div className={ui.grow}>{children}</div>
  </div>
);

function BookSheet({ s, book, onClose, onPages }: { s: Shelf; book: Book; onClose: () => void; onPages: () => void }) {
  const v = useVocab();
  const [setting, setSetting] = useState(false);
  const x: Item = { kind: 'book', it: book };
  const f = itemProgress(x);
  const by = book.status === 'reading' ? bookFinishDay(book.current_page, book.pages_total, s.day) : null;
  const more = s.target - s.todayPages;
  if (setting) return <NumberSheet open title="How many pages in the book?" initial={book.pages_total ?? 0} onClose={() => setSetting(false)} onSave={(n) => void setBookPages(book.id, n || null)} />;
  return (
    <Sheet open title={book.title} onClose={onClose}>
      <Top x={x}>
        {book.author && <p className={ui.muted}>{book.author}</p>}
        <p>{book.status === 'finished' ? `Finished ${book.finished_at ? dayFmt.format(new Date(book.finished_at)) : ''}` : book.status === 'want' ? nextLine(x) : itemLine(x)}</p>
        {book.status !== 'finished' && f !== undefined && f > 0 && (
          <div className={css.sheetBar}>
            <Bar value={f} label="Pages read" />
          </div>
        )}
        {by && f !== 1 && <p className={ui.faint}>{fill(v.books.doneBy, { date: dayFmt.format(new Date(`${by}T12:00:00+05:30`)) }).replace(/^d/, 'D')}</p>}
        {book.status === 'reading' && <p className={ui.faint}>{more > 0 ? `Today: ${s.todayPages} of ${s.target} pages` : `Today: ${s.todayPages} pages. ${v.books.habitDone}`}</p>}
      </Top>
      <div className={ui.stack}>
        {book.status === 'reading' && (
          <>
            <Btn block icon="plus" onClick={onPages}>
              Add pages
            </Btn>
            <Btn ghost block icon="tick" onClick={() => (onClose(), void s.finish(x))}>
              {v.books.finishBook}, +{RULES.book.pts}
            </Btn>
          </>
        )}
        {book.status === 'want' && (
          <Btn block icon="shelf" onClick={() => void startReading(book.id).then(onClose)}>
            Start this
          </Btn>
        )}
        {book.status === 'want' && s.reading.length > 0 && <p className={ui.faint}>{s.reading[0].title} goes back to Up next and keeps its page.</p>}
        {book.status !== 'finished' && (
          <Btn ghost block onClick={() => setSetting(true)}>
            {book.pages_total ? 'Change the number of pages' : 'Set the number of pages'}
          </Btn>
        )}
        <Btn ghost block onClick={() => void removeBook(book.id).then(onClose)}>
          Remove
        </Btn>
      </div>
    </Sheet>
  );
}

const played = (m: number | null) => ((m ?? 0) >= 60 ? `${Math.floor(m! / 60)} hr${m! % 60 ? ` ${m! % 60} min` : ''}` : `${m ?? 0} min`);

function GameSheet({ s, game, onClose }: { s: Shelf; game: Game; onClose: () => void }) {
  const settings = useSettings();
  const v = useVocab();
  const now = useNow(15_000);
  const [hours, setHours] = useState(false);
  const [time, setTime] = useState<{ editing: GameSession | null } | null>(null);
  const x: Item = { kind: 'game', it: game };
  const toBeat = gameHours(game);
  const p = playProgress(game.hours_logged, toBeat);
  const full = s.playing.length >= RULES.game.maxPlaying;
  const timer = s.running?.game_id === game.id ? s.running : null;
  const log = useLiveQuery(
    async () => (await db.game_sessions.where('game_id').equals(game.id).filter((g) => !g.deleted_at && !!g.ended_at).toArray()).sort((a, b) => b.started_at.localeCompare(a.started_at)).slice(0, 10),
    [game.id],
    [] as GameSession[],
  );
  if (hours) return <NumberSheet open title="Hours to beat (main story)" initial={Math.round(toBeat)} onClose={() => setHours(false)} onSave={(n) => void setGameHours(game.id, n || null)} />;
  if (time) return <AddTimeSheet open gameId={game.id} title={game.title} editing={time.editing} onClose={() => setTime(null)} />;
  const going = game.status === 'playing';
  return (
    <Sheet open title={game.title} onClose={onClose}>
      <Top x={x}>
        <p className={ui.muted}>{[game.platform, game.status === 'finished' && game.finished_at ? `finished ${dayFmt.format(new Date(game.finished_at))}` : ''].filter(Boolean).join(', ')}</p>
        <p>{going || game.hours_logged ? itemLine(x).replace('Game, ', '') : toBeat ? `About ${hrs(toBeat)} hrs to beat` : v.games.noHours}</p>
        {game.status !== 'finished' && p.pct > 0 && (
          <div className={css.sheetBar}>
            <Bar value={p.pct} label="Hours played" />
          </div>
        )}
        {p.over && going && <p className={ui.faint}>Past the usual {hrs(toBeat)} hrs. Take your time.</p>}
        {game.status !== 'finished' && <p className={ui.faint}>Finishing it gives +{gameFinishPoints(toBeat).toLocaleString('en-IN')}</p>}
      </Top>
      <div className={ui.stack}>
        {going && (
          <>
            <Btn block icon={timer ? 'pause' : 'play'} onClick={() => void (timer ? stopSession() : startSession(game.id))}>
              {timer ? `Stop, ${played(Math.max(0, Math.floor((now.getTime() - Date.parse(timer.started_at)) / 60_000)))} so far` : 'Start playing'}
            </Btn>
            <div className={css.two}>
              <Btn ghost onClick={() => void s.addTime(game, 30)}>
                +30 min
              </Btn>
              <Btn ghost onClick={() => void s.addTime(game, 60)}>
                +1 hr
              </Btn>
            </div>
          </>
        )}
        {game.status === 'backlog' && (
          <>
            <Btn block icon="pad" disabled={full} onClick={() => void startPlaying(game.id).then(onClose)}>
              Start this
            </Btn>
            {full && <p className={ui.faint}>{RULES.game.maxPlaying} games are on the go. Move one back to Up next first.</p>}
          </>
        )}
        {game.status !== 'finished' && (
          <Btn ghost block icon="clock" onClick={() => setTime({ editing: null })}>
            Add time on a day
          </Btn>
        )}
        {going && (
          <>
            <Btn ghost block icon="tick" onClick={() => (onClose(), void s.finish(x))}>
              {v.games.finishGame}, +{gameFinishPoints(toBeat).toLocaleString('en-IN')}
            </Btn>
            <Btn ghost block onClick={() => void moveToUpNext(game.id).then(onClose)}>
              Back to Up next
            </Btn>
          </>
        )}
        <Btn ghost block onClick={() => setHours(true)}>
          Set hours to beat
        </Btn>
        <Btn ghost block onClick={() => void removeGame(game.id).then(onClose)}>
          Remove
        </Btn>
        {log.length > 0 && (
          <>
            <SectionHead title="Play log" note="Tap one to change it" />
            <List>
              {log.map((g) => (
                <ListRow key={g.id} title={dayFmt.format(new Date(`${sessionDay(g)}T12:00:00+05:30`))} value={played(g.minutes)} onClick={() => setTime({ editing: g })} />
              ))}
            </List>
          </>
        )}
        {going && <p className={ui.faint}>{fill(v.games.bedtime, { t: plainTime(bedtimeAt(settings)) })}</p>}
      </div>
    </Sheet>
  );
}

/** One from the list, picked for you. */
function PickSheet({ s, onClose }: { s: Shelf; onClose: () => void }) {
  const [at, setAt] = useState(() => Math.floor(Math.random() * Math.max(1, s.next.length)));
  const x = s.next[at % Math.max(1, s.next.length)];
  if (!x) return null;
  const full = x.kind === 'game' && s.playing.length >= RULES.game.maxPlaying;
  const another = () => setAt((at + 1 + Math.floor(Math.random() * Math.max(1, s.next.length - 1))) % s.next.length);
  return (
    <Sheet open title="How about this one?" onClose={onClose}>
      <div className={css.picked} key={x.it.id}>
        <Cover item={x.it} w={132} />
        <Heading size="title">{x.it.title}</Heading>
        <p className={ui.muted}>{nextLine(x)}</p>
      </div>
      <div className={css.two}>
        <Btn ghost icon="dice" size="lg" disabled={s.next.length < 2} onClick={another}>
          Another
        </Btn>
        <Btn size="lg" disabled={full} onClick={() => void (x.kind === 'book' ? startReading(x.it.id) : startPlaying(x.it.id)).then(onClose)}>
          Start this
        </Btn>
      </div>
      {full && <p className={ui.faint}>{RULES.game.maxPlaying} games are on the go. Move one back first.</p>}
    </Sheet>
  );
}
