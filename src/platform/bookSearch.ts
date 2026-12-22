// Open Library: book search and ISBN lookup straight from the app (no key needed).
// Docs: https://openlibrary.org/dev/docs/api/search and /dev/docs/api/books

export interface BookHit {
  title: string;
  author: string | null;
  pages: number | null;
  year: number | null;
  isbn: string | null;
  olKey: string | null;
  coverUrl: string | null;
}

const OL = 'https://openlibrary.org';
export const coverUrlFor = (id: number | null | undefined, size: 'S' | 'M' | 'L' = 'M') =>
  id ? `https://covers.openlibrary.org/b/id/${id}-${size}.jpg` : null;

const posInt = (n: unknown) => (typeof n === 'number' && n > 0 ? Math.round(n) : null);

/** Prefer a 13-digit ISBN from the list, else the first one. */
function pickIsbn(list: unknown): string | null {
  if (!Array.isArray(list)) return null;
  const clean = list.filter((x): x is string => typeof x === 'string');
  return clean.find((x) => x.length === 13) ?? clean[0] ?? null;
}

/** Turns an Open Library search.json answer into hits (missing fields become null). */
export function parseSearch(json: unknown): BookHit[] {
  const docs = (json as { docs?: unknown[] })?.docs;
  if (!Array.isArray(docs)) return [];
  return docs
    .map((d) => d as Record<string, unknown>)
    .filter((d) => typeof d.title === 'string' && d.title.trim())
    .map((d) => ({
      title: String(d.title).trim(),
      author: Array.isArray(d.author_name) && typeof d.author_name[0] === 'string' ? d.author_name[0] : null,
      pages: posInt(d.number_of_pages_median),
      year: posInt(d.first_publish_year),
      isbn: pickIsbn(d.isbn),
      olKey: typeof d.key === 'string' ? d.key : null,
      coverUrl: coverUrlFor(posInt(d.cover_i)),
    }));
}

/** Turns an api/books?jscmd=data answer for one ISBN into a hit, or null when Open Library doesn't know it. */
export function parseIsbn(json: unknown, isbn: string): BookHit | null {
  const b = (json as Record<string, Record<string, unknown>> | null)?.[`ISBN:${isbn}`];
  if (!b || typeof b.title !== 'string') return null;
  const authors = Array.isArray(b.authors) ? (b.authors as Array<{ name?: unknown }>) : [];
  const cover = (b.cover ?? {}) as Record<string, unknown>;
  const date = typeof b.publish_date === 'string' ? b.publish_date.match(/\d{4}/)?.[0] : undefined;
  return {
    title: b.title.trim(),
    author: typeof authors[0]?.name === 'string' ? (authors[0].name as string) : null,
    pages: posInt(b.number_of_pages),
    year: date ? Number(date) : null,
    isbn,
    olKey: typeof b.key === 'string' ? b.key : null,
    coverUrl: typeof cover.medium === 'string' ? cover.medium : typeof cover.large === 'string' ? cover.large : null,
  };
}

const FIELDS = 'key,title,author_name,first_publish_year,cover_i,number_of_pages_median,isbn';

/** Search by title or author. Throws when offline, so the screen can offer typing it in. */
export async function searchBooks(q: string, signal?: AbortSignal): Promise<BookHit[]> {
  const text = q.trim();
  if (text.length < 2) return [];
  const r = await fetch(`${OL}/search.json?q=${encodeURIComponent(text)}&limit=12&fields=${FIELDS}`, { signal });
  if (!r.ok) throw new Error(`Open Library ${r.status}`);
  return parseSearch(await r.json());
}

/** Look up a scanned or typed ISBN. */
export async function lookupIsbn(isbn: string, signal?: AbortSignal): Promise<BookHit | null> {
  const r = await fetch(`${OL}/api/books?bibkeys=ISBN:${encodeURIComponent(isbn)}&format=json&jscmd=data`, { signal });
  if (!r.ok) throw new Error(`Open Library ${r.status}`);
  return parseIsbn(await r.json(), isbn);
}
