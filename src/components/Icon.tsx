// The app's own line icons (docs/DESIGN.md). 24 × 24, drawn with the text colour.
const PATHS = {
  today: 'M4 11l8-7 8 7v9H4z M10 20v-5h4v5',
  tasks: 'M4 6h2 M4 12h2 M4 18h2 M10 6h10 M10 12h10 M10 18h7',
  shelf: 'M5 4h4v16H5z M9 4h4v16H9z M14.5 5l3.8-1 3.4 15-3.8 1z',
  us: 'M12 20C2 13 4 5 9 5c2 0 3 2 3 2s1-2 3-2c5 0 7 8-3 15z',
  me: 'M12 12a4 4 0 100-8 4 4 0 000 8z M4 20c1-5 15-5 16 0',
  plus: 'M12 5v14 M5 12h14',
  minus: 'M5 12h14',
  tick: 'M5 13l5 5L20 6',
  close: 'M6 6l12 12 M18 6L6 18',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8 5v14 M16 5v14',
  dice: 'M5 5h14v14H5z M9 9h.01 M15 15h.01 M12 12h.01',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14z M20 20l-4-4',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18z M12 7v5l3 2',
  pad: 'M7 8h10a5 5 0 014 8c-2 2-4-2-5-2H8c-1 0-3 4-5 2a5 5 0 014-8z M8 10v3 M6.5 11.5h3 M16 11h.01',
  gift: 'M4 10h16v10H4z M3 6h18v4H3z M12 6v14 M12 6c-5 0-5-4-2-4 2 0 2 4 2 4s0-4 2-4c3 0 3 4-2 4z',
  film: 'M4 5h16v14H4z M8 5v14 M16 5v14',
  pin: 'M12 21c-8-9-6-17 0-17s8 8 0 17z M12 11h.01',
  moon: 'M19 14A8 8 0 0110 4a8 8 0 109 10z',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6z M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2 2 M16.4 16.4l2 2 M18.4 5.6l-2 2 M7.6 16.4l-2 2',
  inbox: 'M4 13l3-8h10l3 8v6H4z M4 13h5l1 3h4l1-3h5',
  chev: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  back: 'M15 6l-6 6 6 6',
  more: 'M5 12h.01 M12 12h.01 M19 12h.01',
  flame: 'M12 21c-5 0-7-3-7-7 0-3 2-5 3-7 1 2 2 2 2 2 0-3 1-5 3-6 0 4 6 5 6 11 0 4-2 7-7 7z',
  star: 'M12 4l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z',
  cake: 'M4 20v-7h16v7z M4 16c3 2 5-2 8 0s5-2 8 0 M12 13V9 M12 6v.01',
  up: 'M6 15l6-6 6 6',
  edit: 'M4 20l1-5L16 4l4 4L9 19z M13.5 6.5l4 4',
  bin: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v5 M14 11v5',
  lock: 'M6 11h12v9H6z M8 11V8a4 4 0 018 0v3',
  scan: 'M4 8V4h4 M16 4h4v4 M20 16v4h-4 M8 20H4v-4 M8 9v6 M12 9v6 M16 9v6',
  grip: 'M9 6h.01 M15 6h.01 M9 12h.01 M15 12h.01 M9 18h.01 M15 18h.01',
  note: 'M5 4h14v11l-5 5H5z M14 20v-5h5 M9 9h6 M9 13h3',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
  bell: 'M6 17V11a6 6 0 0112 0v6l2 2H4z M10 21h4',
  steps: 'M7 4c3 0 3 5 2 9H5C4 9 4 4 7 4z M5 16h4c0 4-4 4-4 0z M17 7c3 0 3 5 2 8h-4c-1-3-1-8 2-8z M15 18h4c0 4-4 4-4 0z',
  phone: 'M7 3h10v18H7z M11 18h2',
  laptop: 'M5 5h14v10H5z M2 19h20',
  brush: 'M4 20c4 0 5-2 5-4 M9 16L20 4 M9 16c-3-1-5 1-5 4 M9 16l3 2',
  cal: 'M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4',
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, weight = 2 }: { name: IconName; size?: number; weight?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flex: 'none' }} aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}
