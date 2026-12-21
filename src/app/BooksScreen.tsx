import { useState } from 'react';
import { BookOpen, Plus } from 'lucide-react';
import { ListRow, List } from '../components/ListRow';
import { SectionTitle } from '../components/ScreenHeader';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import type { Book } from '../data/db';
import { addBook, finishBook, readPages, removeBook, restorePages, setPage, startReading } from '../data/booksRepo';
import { useBooks, useHabitDay, useSettings, useTodayKey } from '../data/hooks';
import { RULES } from '../rules/config';
import { bookFinishDay } from '../rules/media';
import { useVocab, money, moneyShort } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useFeedback } from './feedback';
import { celebratePages } from './moments';
import { NumberSheet } from './TodayScreen';
import s from './books.module.css';

const dayFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const nf = (n: number) => n.toLocaleString('en-IN');

/** Library / Intel as a "now reading" player (Phone in hand). Books are typed in by hand until Phase 6. */
export function BooksScreen() {
  const v = useVocab();
  const books = useBooks();
  const day = useTodayKey();
  const settings = useSettings();
  const habit = useHabitDay(day);
  const report = useFeedback((st) => st.report);
  const [adding, setAdding] = useState(false);
  const [setting, setSetting] = useState(false);
  const [picked, setPicked] = useState<Book | null>(null);
  const [showFinished, setShowFinished] = useState(false);

  const current = books.find((b) => b.status === 'reading');
  const queue = books.filter((b) => b.status === 'want').sort((a, b) => a.created_at.localeCompare(b.created_at));
  const finished = books.filter((b) => b.status === 'finished').sort((a, b) => (b.finished_at ?? '').localeCompare(a.finished_at ?? ''));
  const year = day.slice(0, 4);
  const thisYear = finished.filter((b) => (b.finished_at ?? '').startsWith(year)).length;
  const todayPages = habit?.pages_read ?? 0;
  const target = settings.targets.pages;

  const withUndo = async (book: Book, run: () => Promise<Awaited<ReturnType<typeof readPages>>>, pagesAdded?: number) => {
    const prevPage = book.current_page;
    const prevToday = todayPages;
    const undo = () => restorePages(book.id, prevPage, prevToday);
    const out = await run();
    report(out, { undo });
    if (pagesAdded) {
      const before = { steps: habit?.steps ?? 0, pushups_done: !!habit?.pushups_done, plank_done: !!habit?.plank_done, pages_read: todayPages };
      void celebratePages(pagesAdded, before, { ...before, pages_read: todayPages + pagesAdded }, out, undo);
    }
  };

  return (
    <div className={s.screen}>
      <div className={s.top}>
        <span>{v.books.nowReading}</span>
        <span>{fill(v.books.year, { n: thisYear, goal: settings.yearBookGoal })}</span>
      </div>

      {current ? (
        <Player
          book={current}
          day={day}
          onOpen={() => setPicked(current)}
          onPlus={(n) => withUndo(current, () => readPages(current.id, n), n)}
          onSet={() => setSetting(true)}
          onFinish={async () => report(await finishBook(current.id))}
          todayLine={todayPages >= target ? `Today: ${todayPages} pages. ${v.books.habitDone}` : `Today: ${todayPages} of ${target} pages. ${fill(v.books.habitLeft, { n: target - todayPages })}`}
        />
      ) : (
        <div className={s.empty}>
          <div className={`${s.cover} ${s.coverEmpty}`}>
            <BookOpen size={40} strokeWidth={1.4} aria-hidden />
          </div>
          <h1 className={s.title}>{v.titles.books}</h1>
          <p className={s.emptyText}>{v.books.empty}</p>
          <button type="button" className={`${ui.btn} ${ui.primary} ${ui.big} ${ui.block}`} onClick={() => setAdding(true)}>
            {v.books.addBook}
          </button>
        </div>
      )}

      <section className={s.section}>
        {queue.length > 0 && <SectionTitle title={v.books.upNext} />}
        <List>
          {queue.map((b) => (
            <ListRow
              key={b.id}
              leading={<span className={s.thumb} aria-hidden />}
              title={b.title}
              sub={[b.author, b.pages_total ? `${nf(b.pages_total)} pages` : ''].filter(Boolean).join(', ') || undefined}
              value={<span className={s.reward}>+{moneyShort(v, RULES.book.pts)}</span>}
              onClick={() => setPicked(b)}
            />
          ))}
        </List>
        {current && (
          <button type="button" className={s.addRow} onClick={() => setAdding(true)}>
            <Plus size={18} aria-hidden /> {v.books.addBook}
          </button>
        )}
      </section>

      {finished.length > 0 && (
        <section className={s.section}>
          <button type="button" className={s.toggle} onClick={() => setShowFinished(!showFinished)} aria-expanded={showFinished}>
            {v.books.finished} · {finished.length}
          </button>
          {showFinished && (
            <List>
              {finished.map((b) => (
                <ListRow
                  key={b.id}
                  leading={<span className={s.thumb} aria-hidden />}
                  title={b.title}
                  sub={b.finished_at ? dayFmt.format(new Date(b.finished_at)) : undefined}
                  value={<span className={s.reward}>+{moneyShort(v, RULES.book.pts)} earned</span>}
                />
              ))}
            </List>
          )}
        </section>
      )}

      <AddBookSheet open={adding} onClose={() => setAdding(false)} />
      {current && (
        <NumberSheet
          open={setting}
          title="Set page"
          label="Set page"
          initial={current.current_page}
          onClose={() => setSetting(false)}
          onSave={(n) => withUndo(current, () => setPage(current.id, n))}
        />
      )}
      <Sheet open={!!picked} title={picked?.title ?? ''} onClose={() => setPicked(null)}>
        {picked && (
          <div className={ui.stack}>
            <p className={ui.muted}>
              {[picked.author, picked.pages_total ? `${nf(picked.pages_total)} pages` : null, picked.current_page ? `p. ${picked.current_page}` : null]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {picked.status === 'want' && (
              <button
                type="button"
                className={`${ui.btn} ${ui.primary}`}
                onClick={async () => {
                  await startReading(picked.id);
                  setPicked(null);
                }}
              >
                Start reading
              </button>
            )}
            {picked.status === 'reading' && (
              <button
                type="button"
                className={`${ui.btn} ${ui.primary}`}
                onClick={async () => {
                  report(await finishBook(picked.id));
                  setPicked(null);
                }}
              >
                {v.books.finishBook} · +{money(v, RULES.book.pts)}
              </button>
            )}
            <button
              type="button"
              className={`${ui.btn} ${ui.ghost}`}
              onClick={async () => {
                await removeBook(picked.id);
                setPicked(null);
              }}
            >
              Remove
            </button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Player({
  book,
  day,
  onOpen,
  onPlus,
  onSet,
  onFinish,
  todayLine,
}: {
  book: Book;
  day: string;
  onOpen: () => void;
  onPlus: (n: number) => void;
  onSet: () => void;
  onFinish: () => void;
  todayLine: string;
}) {
  const v = useVocab();
  const total = book.pages_total;
  const pct = total ? Math.min(1, book.current_page / total) : 0;
  const finishDay = bookFinishDay(book.current_page, total, day);
  const atEnd = !!total && book.current_page >= total;
  return (
    <>
      <button type="button" className={s.coverBtn} onClick={onOpen} aria-label={`${book.title}: options`}>
        {book.cover_url ? (
          <img className={s.cover} src={book.cover_url} alt="" />
        ) : (
          <span className={s.cover} aria-hidden>
            <span className={s.coverTitle}>{book.title}</span>
          </span>
        )}
      </button>
      <div className={s.meta}>
        <h1 className={s.title}>{book.title}</h1>
        {book.author && <span className={s.author}>{book.author}</span>}
      </div>

      <div className={s.scrub}>
        <div className={s.track} role="progressbar" aria-label="Pages read" aria-valuemin={0} aria-valuemax={total ?? undefined} aria-valuenow={book.current_page}>
          <div className={s.fill} style={{ width: `${pct * 100}%` }} />
          {total ? <div className={s.knob} style={{ left: `${pct * 100}%` }} /> : null}
        </div>
        <div className={s.scrubLabels}>
          <span>p. {book.current_page}</span>
          <span>
            {total ? `${nf(total)} pages` : 'Page count not set'}
            {finishDay && !atEnd ? `, ${fill(v.books.doneBy, { date: dayFmt.format(new Date(`${finishDay}T00:00:00Z`)) })}` : ''}
          </span>
        </div>
      </div>

      <div className={s.controls}>
        <button type="button" className={s.ctl} onClick={() => onPlus(1)} aria-label="Plus 1 page">
          +1
        </button>
        <button type="button" className={`${s.ctl} ${s.ctlMain}`} onClick={() => onPlus(5)} aria-label="Plus 5 pages">
          +5
        </button>
        <button type="button" className={`${s.ctl} ${s.ctlSet}`} onClick={onSet}>
          Set page
        </button>
      </div>
      <p className={s.today}>{todayLine}</p>
      {atEnd && (
        <button type="button" className={`${ui.btn} ${ui.primary} ${ui.big} ${s.finish}`} onClick={onFinish}>
          {v.books.finishBook} · +{moneyShort(v, RULES.book.pts)}
        </button>
      )}
    </>
  );
}

function AddBookSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const v = useVocab();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [pages, setPages] = useState('');
  const reset = () => {
    setTitle('');
    setAuthor('');
    setPages('');
    onClose();
  };
  return (
    <Sheet open={open} title={v.books.addBook} onClose={reset}>
      <form
        className={ui.stack}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!title.trim()) return;
          await addBook({ title, author, pages_total: Number(pages) || null });
          reset();
        }}
      >
        <label className={ui.label} htmlFor="book-title">
          Title
        </label>
        <input id="book-title" className={ui.input} value={title} autoFocus onChange={(e) => setTitle(e.target.value)} autoComplete="off" />
        <label className={ui.label} htmlFor="book-author">
          Author
        </label>
        <input id="book-author" className={ui.input} value={author} onChange={(e) => setAuthor(e.target.value)} autoComplete="off" />
        <label className={ui.label} htmlFor="book-pages">
          Pages
        </label>
        <input id="book-pages" className={ui.input} inputMode="numeric" value={pages} onChange={(e) => setPages(e.target.value.replace(/[^\d]/g, ''))} />
        <p className={ui.faint}>Search and covers come later. For now, type it in.</p>
        <button type="submit" className={`${ui.btn} ${ui.primary}`} disabled={!title.trim()}>
          Save
        </button>
      </form>
    </Sheet>
  );
}
