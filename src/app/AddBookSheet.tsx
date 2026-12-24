import { useCallback, useState } from 'react';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { addBook, type NewBook } from '../data/booksRepo';
import { canScan, scanIsbn } from '../platform/barcode';
import { lookupIsbn, searchBooks, type BookHit } from '../platform/bookSearch';
import { useVocab } from '../theme/themeStore';
import { useSearch } from './useSearch';
import { Searching } from './Searching';
import a from './add.module.css';

const toNew = (h: BookHit): NewBook => ({ title: h.title, author: h.author, pages_total: h.pages, isbn: h.isbn, ol_key: h.olKey, cover_url: h.coverUrl });

/** Add a book: search Open Library, scan the barcode (Android), or type it in. */
export function AddBookSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const v = useVocab();
  const [mode, setMode] = useState<'search' | 'manual'>('search');
  const [q, setQ] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [picked, setPicked] = useState<NewBook | null>(null);
  const search = useCallback((text: string, signal: AbortSignal) => searchBooks(text, signal), []);
  const found = useSearch(q, search);

  const close = () => {
    setMode('search');
    setQ('');
    setNote(null);
    setPicked(null);
    onClose();
  };

  const scan = async () => {
    setNote(null);
    const r = await scanIsbn();
    if ('isbn' in r) {
      setNote('Looking up the barcode…');
      try {
        const hit = await lookupIsbn(r.isbn);
        if (hit) {
          setPicked(toNew(hit));
          setNote(null);
        } else {
          setPicked({ title: '', isbn: r.isbn });
          setMode('manual');
          setNote(`Open Library doesn’t know ISBN ${r.isbn}. Type the title in and it will be saved with it.`);
        }
      } catch {
        setPicked({ title: '', isbn: r.isbn });
        setMode('manual');
        setNote('No connection right now. Type the title in; the ISBN is kept.');
      }
    } else if (r.problem === 'not_isbn') setNote('That barcode isn’t a book’s ISBN. Try the one on the back cover.');
    else if (r.problem === 'unavailable') setNote('The scanner isn’t ready yet (Google Play services may be downloading it). Search or type it in instead.');
  };

  return (
    <Sheet open={open} title={v.books.addBook} onClose={close}>
      {picked && mode === 'search' ? (
        <Confirm book={picked} onBack={() => setPicked(null)} onSave={async (b) => (await addBook(b), close())} />
      ) : mode === 'search' ? (
        <div className={ui.stack}>
          <div className={a.searchBox}>
            <input className={ui.input} value={q} autoFocus placeholder="Title or author" aria-label="Search books by title or author" onChange={(e) => setQ(e.target.value)} autoComplete="off" />
            {canScan() && (
              <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={scan} aria-label="Scan the barcode">
                <Icon name="scan" size={20} />
              </button>
            )}
          </div>
          {note && <p className={a.note}>{note}</p>}
          <Searching on={found.loading}>Searching Open Library…</Searching>
          {found.failed && <p className={a.note}>Search isn’t reachable right now. You can type the book in.</p>}
          {found.data && found.data.length === 0 && <p className={a.note}>Nothing found. Try fewer words, or type it in.</p>}
          {found.data && found.data.length > 0 && (
            <ul className={a.results}>
              {found.data.map((h, i) => (
                <li key={`${h.olKey}-${i}`}>
                  <button type="button" className={a.hit} onClick={() => setPicked(toNew(h))}>
                    {h.coverUrl ? <img className={a.thumb} src={h.coverUrl} alt="" loading="lazy" /> : <span className={a.thumb} aria-hidden />}
                    <span className={a.hitText}>
                      <span className={a.hitTitle}>{h.title}</span>
                      <span className={a.hitSub}>{[h.author, h.year, h.pages ? `${h.pages} pages` : null].filter(Boolean).join(', ')}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => (setPicked({ title: q.trim() }), setMode('manual'))}>
            Type it in instead
          </button>
        </div>
      ) : (
        <ManualBook initial={picked ?? { title: q.trim() }} note={note} onBack={() => (setMode('search'), setPicked(null), setNote(null))} onSave={async (b) => (await addBook(b), close())} />
      )}
    </Sheet>
  );
}

function Confirm({ book, onBack, onSave }: { book: NewBook; onBack: () => void; onSave: (b: NewBook) => void }) {
  const [pages, setPages] = useState(book.pages_total ? String(book.pages_total) : '');
  return (
    <form
      className={ui.stack}
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ ...book, pages_total: Number(pages) || null });
      }}
    >
      <div className={a.hit} style={{ cursor: 'default' }}>
        {book.cover_url ? <img className={a.thumb} src={book.cover_url} alt="" /> : <span className={a.thumb} aria-hidden />}
        <span className={a.hitText}>
          <span className={a.hitTitle}>{book.title}</span>
          <span className={a.hitSub}>{book.author ?? ''}</span>
        </span>
      </div>
      <label className={ui.label} htmlFor="book-pages">
        Pages
      </label>
      <input id="book-pages" className={ui.input} inputMode="numeric" value={pages} onChange={(e) => setPages(e.target.value.replace(/[^\d]/g, ''))} placeholder="Check your copy" />
      <div className={a.row}>
        <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={onBack}>
          Back
        </button>
        <button type="submit" className={`${ui.btn} ${ui.primary}`}>
          Add
        </button>
      </div>
    </form>
  );
}

function ManualBook({ initial, note, onBack, onSave }: { initial: NewBook; note: string | null; onBack: () => void; onSave: (b: NewBook) => void }) {
  const [title, setTitle] = useState(initial.title);
  const [author, setAuthor] = useState(initial.author ?? '');
  const [pages, setPages] = useState(initial.pages_total ? String(initial.pages_total) : '');
  return (
    <form
      className={ui.stack}
      onSubmit={(e) => {
        e.preventDefault();
        if (title.trim()) onSave({ ...initial, title, author, pages_total: Number(pages) || null });
      }}
    >
      {note && <p className={a.note}>{note}</p>}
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
      <div className={a.row}>
        <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={onBack}>
          Search
        </button>
        <button type="submit" className={`${ui.btn} ${ui.primary}`} disabled={!title.trim()}>
          Save
        </button>
      </div>
    </form>
  );
}
