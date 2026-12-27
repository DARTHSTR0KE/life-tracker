// [41] One book: where he is in it, twenty minutes to read, and the end.
import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Bar, Btn, TextLink } from '../../components/kit';
import { NumberSheet } from '../../components/NumberSheet';
import { CardPage } from '../../components/Page';
import { GoRow, Row, Stepper } from '../../components/rows';
import { removeBook, restoreBook, setBookPages, startReading } from '../../data/booksRepo';
import type { Book } from '../../data/db';
import { useGone } from '../../data/hooks';
import { NOTHING } from '../../data/outcome';
import { updateSettings } from '../../data/base';
import { clockOf } from '../../data/settings';
import { RULES } from '../../rules/config';
import { bookFinishDay } from '../../rules/media';
import { inWords } from '../../rules/words';
import { useFeedback } from '../feedback';
import { ForYesterday } from '../ForYesterday';
import tasks from '../tasks/tasks.module.css';
import { Cover } from './Cover';
import { itemLine, itemProgress, nextLine, readOut, useShelf, type Item, type Shelf } from './useShelf';
import css from './shelf.module.css';

export const longDate = (day: string): string => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long' }).format(new Date(day.length > 10 ? day : `${day}T12:00:00+05:30`));

export function BookPage() {
  const { id = '' } = useParams();
  const s = useShelf();
  const x = s.find(id);
  const gone = useGone('books', id);
  if (x?.kind !== 'book') return gone ? <Navigate to="/shelf" replace /> : null;
  return <TheBook key={id} s={s} x={x} book={x.it} />;
}

/** The numbers under the title, with the cover at the left. */
export function About({ x, line, children }: { x: Item; line: string; children?: React.ReactNode }) {
  const f = itemProgress(x);
  return (
    <div className={css.about}>
      <Cover item={x.it} w={96} />
      <div className={css.aboutText}>
        <p className={css.where}>{line}</p>
        {f !== undefined && (
          <div className={css.bar}>
            <Bar value={f} label={x.kind === 'book' ? 'Pages read' : 'Hours played'} />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

function TheBook({ s, x, book }: { s: Shelf; x: Item & { kind: 'book' }; book: Book }) {
  const navigate = useNavigate();
  const report = useFeedback((f) => f.report);
  const [more, setMore] = useState(false);
  const [setting, setSetting] = useState(false);
  const page = usePageDraft(s, book);
  const reading = book.status === 'reading';
  const by = reading ? bookFinishDay(book.current_page, book.pages_total, s.day, s.target) : null;
  const min = clockOf(s.settings);
  const back = () => navigate('/shelf');
  const out = readOut(x);
  const finish = async () => {
    await page.save();
    await s.finish(x);
    back();
  };
  const read = async () => {
    await page.save();
    await updateSettings({ reading: { book: book.id, started_at: new Date().toISOString(), min } });
    navigate(`/focus/book/${book.id}`);
  };
  return (
    <CardPage picture="read" back={back} say={book.title}>
      <About x={x} line={book.status === 'finished' ? `Finished on ${longDate(book.finished_at ?? s.day)}` : reading ? itemLine(x) : nextLine(x)}>
        <p className={css.say}>
          {book.status === 'finished'
            ? (book.author ?? '')
            : out
              ? 'You are on the last page.'
              : by
                ? `${inWords(s.target)} ${s.target === 1 ? 'page' : 'pages'} a day finishes it around ${longDate(by)}.`
                : reading
                  ? 'Say how many pages it has, and I can tell you when you are through.'
                  : (book.author ?? '')}
        </p>
      </About>
      {reading && (
        <div className={css.set}>
          <Row title="I’m on page">
            <Stepper
              label="I’m on page"
              value={
                <input
                  className={css.pageNow}
                  inputMode="numeric"
                  aria-label="I’m on page"
                  value={page.text}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => page.type(e.target.value)}
                  onBlur={() => void page.save()}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                />
              }
              less={page.at > 0 ? () => page.step(-1) : null}
              more={!book.pages_total || page.at < book.pages_total ? () => page.step(1) : null}
            />
          </Row>
          <ForYesterday />
        </div>
      )}
      {reading && !out && (
        <Btn block size="lg" className={tasks.save} onClick={() => void read()}>
          Read for {min} min
        </Btn>
      )}
      {reading && out && (
        <Btn block size="lg" className={tasks.save} onClick={() => void finish()}>
          Finished it, +{RULES.book.pts}
        </Btn>
      )}
      {book.status === 'want' && (
        <Btn block size="lg" className={tasks.save} onClick={() => void startReading(book.id)}>
          Start this one
        </Btn>
      )}
      {book.status === 'want' && s.reading.length > 0 && <p className={css.aside}>{s.reading[0].title} goes back on the shelf and keeps its page.</p>}
      <div className={tasks.links}>
        {reading && !out && <TextLink onClick={() => void finish()}>Finished it</TextLink>}
        <TextLink quiet onClick={() => setMore(!more)}>
          {more ? 'Less' : 'More'}
        </TextLink>
      </div>
      {more && (
        <div className={css.more}>
          {book.author && <Row title="By">{<span className={css.sub}>{book.author}</span>}</Row>}
          {reading && <Row title="Today">{<span className={css.sub}>{s.todayPages < s.target ? `${s.todayPages} of ${s.target} pages` : `${s.todayPages} pages`}</span>}</Row>}
          <GoRow line title="Pages in the book" note={book.pages_total ? book.pages_total.toLocaleString('en-IN') : 'Not set'} onClick={() => setSetting(true)} />
          <GoRow
            line
            plain
            title="Take it off the shelf"
            onClick={async () => {
              await removeBook(book.id);
              report(NOTHING, { text: 'Taken off the shelf', undo: () => restoreBook(book.id) });
              back();
            }}
          />
        </div>
      )}
      {setting && <NumberSheet open title="How many pages in the book?" initial={book.pages_total ?? 0} onClose={() => setSetting(false)} onSave={(n) => void setBookPages(book.id, n || null)} />}
    </CardPage>
  );
}

const WAIT_MS = 1400;
/** The page he sets with less and more, or types: saved once he stops, and when he leaves. */
function usePageDraft(s: Shelf, book: Book) {
  const [draft, setDraft] = useState<string | null>(null);
  const cap = (n: number) => Math.max(0, book.pages_total ? Math.min(book.pages_total, n) : n);
  const at = draft === null ? book.current_page : cap(Number(draft) || 0);
  const latest = useRef({ draft, at, s, book });
  latest.current = { draft, at, s, book };
  const save = async () => {
    const l = latest.current;
    if (l.draft === null) return;
    latest.current = { ...l, draft: null };
    if (l.draft.trim() && l.at !== l.book.current_page) await l.s.toPage(l.book, l.at);
    setDraft(null);
  };
  useEffect(() => {
    if (draft === null) return;
    const id = setTimeout(() => void save(), WAIT_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);
  useEffect(() => () => void save(), []);
  return { at, text: draft ?? String(book.current_page), step: (by: number) => setDraft(String(cap(at + by))), type: (t: string) => setDraft(t.replace(/\D/g, '').slice(0, 5)), save };
}
