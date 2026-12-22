import firstlightCss from './firstlight.css?raw';
import frontierCss from './frontier.css?raw';
import skylineCss from './skyline.css?raw';
import viceCss from './vice.css?raw';
import type { ThemeId } from './vocabulary';

/**
 * Colours for the Android home-screen widgets (Phase 5). Glance can't read CSS, so the app sends
 * these with each widget snapshot. They are read from the theme's own token file, so the widgets
 * can never drift from the app's colours.
 */
export const PALETTE_ROLES = [
  'bg', // widget background
  'card', // inner cards
  'card2', // ring tracks, empty week days, bar tracks
  'text',
  'muted',
  'faint',
  'accent', // rings, bars, active marks
  'header', // the theme's header colour (Skyline red bar, First Light amber, Frontier white rule)
  'points', // money line
  'primary', // Done button
  'primaryInk',
  'primaryBorder',
  'rule', // lines between rows
] as const;
export type PaletteRole = (typeof PALETTE_ROLES)[number];
export type WidgetPalette = Record<PaletteRole, string>;

/** Which token each role reads, in order of preference (the first one the theme defines wins). */
const ROLE_TOKENS: Record<PaletteRole, readonly string[]> = {
  bg: ['--bg-solid'],
  card: ['--surface-solid', '--surface'],
  card2: ['--surface-2'],
  text: ['--text'],
  muted: ['--text-muted'],
  faint: ['--text-faint'],
  accent: ['--accent'],
  header: ['--widget-header', '--accent'],
  points: ['--points-ink', '--accent-2'],
  primary: ['--primary-bg'],
  primaryInk: ['--primary-ink'],
  primaryBorder: ['--primary-border'],
  rule: ['--row-rule'],
};

const CSS: Record<ThemeId, string> = { vice: viceCss, firstlight: firstlightCss, skyline: skylineCss, frontier: frontierCss };

/** The tokens of the theme's main block (`:root[data-theme='x']`), as name → value. */
export function themeTokens(css: string): Map<string, string> {
  const start = css.indexOf('{');
  const end = css.indexOf('}', start);
  const body = start >= 0 && end > start ? css.slice(start + 1, end) : css;
  const out = new Map<string, string>();
  for (const m of body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) out.set(m[1].toLowerCase(), m[2].trim());
  return out;
}

/** '#abc', '#aabbcc' or 'rgba(r, g, b, a)' → '#AARRGGBB' (Android colour). Anything else → null. */
export function androidColour(value: string): string | null {
  const v = value.trim().toLowerCase();
  if (v === 'transparent') return '#00000000';
  let m = /^#([0-9a-f]{3})$/.exec(v);
  if (m) return `#ff${m[1].split('').map((c) => c + c).join('')}`.toUpperCase();
  m = /^#([0-9a-f]{6})$/.exec(v);
  if (m) return `#ff${m[1]}`.toUpperCase();
  m = /^#([0-9a-f]{6})([0-9a-f]{2})$/.exec(v);
  if (m) return `#${m[2]}${m[1]}`.toUpperCase();
  m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(v);
  if (m) {
    const hex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    const a = m[4] === undefined ? 1 : Number(m[4]);
    return `#${hex(a * 255)}${hex(+m[1])}${hex(+m[2])}${hex(+m[3])}`.toUpperCase();
  }
  return null;
}

export function widgetPalette(theme: ThemeId): WidgetPalette {
  const tokens = themeTokens(CSS[theme]);
  const out = {} as WidgetPalette;
  for (const role of PALETTE_ROLES) {
    const raw = ROLE_TOKENS[role].map((t) => tokens.get(t)).find((x) => x !== undefined);
    const colour = raw ? androidColour(raw) : null;
    // A see-through row rule (Vice) falls back to the second surface, so rows still separate.
    out[role] = colour && !(role === 'rule' && colour.startsWith('#00')) ? colour : (androidColour(tokens.get('--surface-2') ?? '') ?? '#FF000000');
  }
  return out;
}
