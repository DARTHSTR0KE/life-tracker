/** Colours and a small drawing for a book or game without a cover picture (also on the widgets). */
export const COVER_LOOKS: readonly { ink: string; back: string; art: (c: string, b: string) => string }[] = [
  { ink: '#FF6AA2', back: '#3B1D78', art: (c) => `<circle cx="50" cy="58" r="24" fill="${c}"/><path d="M0,100 L40,74 L64,92 L100,66 V142 H0Z" fill="${c}" opacity=".5"/>` },
  { ink: '#E98A5B', back: '#3A1A12', art: (c, b) => `<path d="M50,30 q26,30 0,62 q-26,-32 0,-62z" fill="${c}"/><circle cx="50" cy="74" r="9" fill="${b}"/>` },
  { ink: '#5BE3FF', back: '#0B2C5A', art: (c) => `<circle cx="36" cy="50" r="17" fill="${c}"/><circle cx="68" cy="72" r="11" fill="${c}" opacity=".6"/><path d="M8,104 H92" stroke="${c}" stroke-width="3"/>` },
  { ink: '#7BE8B0', back: '#0D3B3A', art: (c) => [60, 73, 86, 99].map((y) => `<path d="M0,${y} q25,-14 50,0 t50,0" fill="none" stroke="${c}" stroke-width="4"/>`).join('') },
  { ink: '#FFD04A', back: '#5A2816', art: (c) => [8, 19, 30, 41].map((r) => `<circle cx="50" cy="66" r="${r}" fill="none" stroke="${c}" stroke-width="3.6"/>`).join('') },
  { ink: '#B9A6FF', back: '#1B1446', art: (c) => `<circle cx="50" cy="64" r="20" fill="${c}"/><ellipse cx="50" cy="64" rx="38" ry="9" fill="none" stroke="${c}" stroke-width="4" transform="rotate(-18 50 64)"/>` },
];
export const coverArt = (i: number): string => COVER_LOOKS[i].art(COVER_LOOKS[i].ink, COVER_LOOKS[i].back);
/** The same title always gets the same look. */
export const coverLook = (title: string): number => [...title].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % COVER_LOOKS.length;
