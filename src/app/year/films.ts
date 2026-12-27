// The films of the wrap, fetched whole and one picture ahead, so that each starts at once.
import { useEffect, useState } from 'react';

const got = new Map<string, Promise<string>>();
/** An address that can be played from any frame wherever the app runs. */
export function fetchFilm(src: string): Promise<string> {
  let p = got.get(src);
  if (!p) {
    p = fetch(src)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((b) => URL.createObjectURL(new Blob([b], { type: 'video/webm' })));
    // Without a connection it may come later.
    p.catch(() => got.delete(src));
    got.set(src, p);
  }
  return p;
}
/** Everything the pictures `next` need is fetched now. */
export function fetchAhead(films: readonly string[], stills: readonly string[]): void {
  films.forEach((f) => void fetchFilm(f).catch(() => {}));
  stills.forEach((s) => (new Image().src = s));
}
export function dropFilms(): void {
  got.forEach((p) => void p.then((url) => URL.revokeObjectURL(url), () => {}));
  got.clear();
}
export function useFilm(src: string | null): string | null {
  const [url, setUrl] = useState<{ src: string; url: string } | null>(null);
  useEffect(() => {
    if (!src) return;
    let gone = false;
    fetchFilm(src).then((u) => !gone && setUrl({ src, url: u }), () => {});
    return () => {
      gone = true;
    };
  }, [src]);
  return url && url.src === src ? url.url : null;
}
