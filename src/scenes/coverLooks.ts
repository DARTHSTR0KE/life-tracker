/** Small drawings for a book or game without a cover picture (also on the widgets), 92 × 128. */
export const COVER_W = 92;
export const COVER_H = 128;
export interface CoverLook {
  back: string;
  /** Its title. */
  ink: string;
  art: string;
}
export const COVER_LOOKS: readonly CoverLook[] = [
  { back: '#12224a', ink: '#fff', art: '<circle cx="58" cy="84" r="25" fill="#ffcf4a"/><ellipse cx="58" cy="84" rx="42" ry="10" fill="none" stroke="#ff7a5c" stroke-width="5" transform="rotate(-18 58 84)"/><path d="M35 79a25 25 0 0 1 48 0" fill="#ffcf4a"/><g fill="#fff"><circle cx="16" cy="58" r="1.8"/><circle cx="30" cy="112" r="1.6"/><circle cx="80" cy="50" r="1.8"/><circle cx="12" cy="92" r="1.4"/></g>' },
  { back: '#f3e3c3', ink: '#241b2e', art: '<circle cx="62" cy="58" r="13" fill="#e8624a"/><path d="M0 78q12-9 23 0t23 0 23 0 23 0v50H0Z" fill="#2f8f8a"/><path d="M0 94q12-9 23 0t23 0 23 0 23 0v34H0Z" fill="#1d5f66"/><path d="M0 110q12-9 23 0t23 0 23 0 23 0v18H0Z" fill="#123f49"/>' },
  { back: '#5a2a6b', ink: '#fff', art: '<path d="M58 60a26 26 0 1 0 10 42a22 22 0 0 1-10-42Z" fill="#fff3dc"/><path d="M12 54l18 8-10 12Z" fill="#ff8fb0"/><path d="M70 108l14-4-4 14Z" fill="#ffcf4a"/>' },
  { back: '#1f3f45', ink: '#fff', art: '<rect x="26" y="56" width="40" height="52" rx="3" fill="#f0c878"/><path d="M46 56v52M26 82h40" stroke="#1f3f45" stroke-width="4"/><path d="M0 128V108h92v20Z" fill="#132a2f"/>' },
  { back: '#b93a2c', ink: '#fff', art: '<circle cx="66" cy="62" r="11" fill="#ffcf4a"/><path d="M0 106 26 68l18 24 14-16 34 40v12H0Z" fill="#7c2019"/><path d="M0 118l24-20 26 20 20-14 22 18v6H0Z" fill="#4f120f"/><path d="M26 68l7 9-7 5-6-5Z" fill="#fff3dc"/>' },
  { back: '#ffcf4a', ink: '#241b2e', art: '<path d="M46 118V78" stroke="#1d5f3c" stroke-width="5" stroke-linecap="round"/><path d="M46 96q-26 2-28-24q26-2 28 24Z" fill="#2f8f5f"/><path d="M46 88q24 0 28-26q-26 0-28 26Z" fill="#1d5f3c"/><path d="M28 128l4-14h28l4 14Z" fill="#e8624a"/>' },
];
/** The drawing alone; the title is written over it. */
export const coverArt = (i: number): string => COVER_LOOKS[i].art;
/** The same title always gets the same look. */
export const coverLook = (title: string): number => [...title].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % COVER_LOOKS.length;

/** The title in up to three short lines, as it stands on a drawn cover. */
export function coverLines(title: string, max = 9, rows = 3): string[] {
  const out: string[] = [];
  for (const word of title.trim().split(/\s+/)) {
    const last = out.at(-1);
    if (last && last.length + 1 + word.length <= max) out[out.length - 1] = `${last} ${word}`;
    else out.push(word.length > max + 2 ? `${word.slice(0, max)}…` : word);
  }
  return out.length > rows ? [...out.slice(0, rows - 1), `${out[rows - 1].slice(0, max - 1)}…`] : out;
}
