// The picture to keep: 1080 × 1920, drawn here on the device. On the screen the film runs behind the same
// drawing, so what he sees is what he saves.
import type { PosterWords } from '../../content/year';
import { stillOf } from '../../scenes/pictures';
import type { ThemeId } from '../../theme/vocabulary';

/** In units of the page's poster, 308 wide. */
export const POSTER = { w: 308, h: (308 * 1920) / 1080, picture: 372, pixels: 1080 };
const LETTERS: Record<ThemeId, { head: string; weight: number; body: string; scale: number; year: number; name: number; num: string; line: string }> = {
  vice: { head: 'Sansita Swashed', weight: 700, body: 'Figtree', scale: 1, year: 70, name: 24, num: '#ff6f9c', line: '#241433' },
  skyline: { head: 'Bowlby One', weight: 400, body: 'Barlow', scale: 0.8, year: 54, name: 17.6, num: '#ffc93c', line: '#101c33' },
  firstlight: { head: 'Bodoni Moda', weight: 600, body: 'Jost', scale: 1.02, year: 74, name: 22.5, num: '#e6b85c', line: '#14272a' },
};
const CREAM = '#fff6e4';

/** Everything but the picture itself. */
export async function drawPoster(c: HTMLCanvasElement, words: PosterWords, world: ThemeId): Promise<void> {
  const l = LETTERS[world];
  const head = (size: number) => `${l.weight} ${size}px '${l.head}'`;
  await Promise.all([head(70), `600 16px '${l.body}'`].map((f) => document.fonts?.load(f, '2027'))).catch(() => {});
  c.width = POSTER.pixels;
  c.height = Math.round((POSTER.pixels * POSTER.h) / POSTER.w);
  const g = c.getContext('2d');
  if (!g) return;
  g.scale(c.width / POSTER.w, c.width / POSTER.w);
  g.fillStyle = l.line;
  g.fillRect(0, POSTER.picture, POSTER.w, POSTER.h - POSTER.picture);
  g.lineJoin = 'round';
  g.textBaseline = 'alphabetic';
  // The year, over the picture.
  g.font = head(l.year);
  g.textAlign = 'center';
  g.strokeStyle = l.line;
  g.lineWidth = 7;
  const base = 14 + l.year * 0.8;
  g.strokeText(String(words.year), POSTER.w / 2, base);
  g.fillStyle = CREAM;
  g.fillText(String(words.year), POSTER.w / 2, base);
  // The name, and up to six numbers.
  g.textAlign = 'left';
  const fits = (t: string, font: (s: number) => string, size: number, room: number) => {
    g.font = font(size);
    const w = g.measureText(t).width;
    if (w > room) g.font = font((size * room) / w);
  };
  fits(words.name, head, l.name, POSTER.w - 36);
  g.fillText(words.name, 18, POSTER.picture + 40);
  const col = (POSTER.w - 36 + 8) / 3;
  words.cells.forEach((cell, i) => {
    const x = 18 + (i % 3) * col;
    const y = POSTER.picture + 78 + Math.floor(i / 3) * 57;
    g.fillStyle = l.num;
    fits(cell.n, head, 27 * l.scale, col - 10);
    g.fillText(cell.n, x, y);
    g.fillStyle = CREAM;
    fits(cell.words, (s) => `600 ${s}px '${l.body}'`, 15.5, col - 8);
    g.fillText(cell.words, x, y + 20);
  });
}

/** The whole poster as a file. */
export async function posterFile(words: PosterWords, world: ThemeId): Promise<Blob> {
  const over = document.createElement('canvas');
  await drawPoster(over, words, world);
  const picture = new Image();
  picture.src = stillOf('phone', world, 'day', words.picture);
  await picture.decode();
  const c = document.createElement('canvas');
  c.width = over.width;
  c.height = over.height;
  const g = c.getContext('2d')!;
  const u = c.width / POSTER.w;
  g.drawImage(picture, 0, 0, picture.naturalWidth, (picture.naturalWidth * POSTER.picture) / POSTER.w, 0, 0, c.width, POSTER.picture * u);
  g.fillStyle = LETTERS[world].line;
  g.fillRect(0, (POSTER.picture - 1.5) * u, c.width, 3 * u);
  g.drawImage(over, 0, 0);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('No picture'))), 'image/png'));
}
