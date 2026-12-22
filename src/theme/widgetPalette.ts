import css from './tokens.css?raw';
import type { ThemeId } from './vocabulary';

/**
 * Colours for the Android home-screen widgets (Phase 5). Glance can't read CSS, so the app sends
 * these with each widget snapshot. They are read from the theme's own token file, so the widgets
 * can never drift from the app's colours.
 */
export const PALETTE_ROLES = ['bg', 'card', 'card2', 'text', 'muted', 'accent', 'ink', 'points', 'done'] as const;
export type PaletteRole = (typeof PALETTE_ROLES)[number];
export type WidgetPalette = Record<PaletteRole, string>;

/** Which token each role reads. */
const ROLE_TOKENS: Record<PaletteRole, string> = {
  bg: '--bg',
  card: '--surface',
  card2: '--surface-2',
  text: '--text',
  muted: '--text-muted',
  accent: '--accent',
  ink: '--ink',
  points: '--points',
  done: '--done',
};

/** The tokens of a theme's block in tokens.css, as name → value. */
export function themeTokens(theme: ThemeId): Map<string, string> {
  const start = css.indexOf('{', css.indexOf(`:root[data-theme='${theme}']`));
  const out = new Map<string, string>();
  for (const m of css.slice(start + 1, css.indexOf('}', start)).matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) out.set(m[1].toLowerCase(), m[2].trim());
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
  const tokens = themeTokens(theme);
  return Object.fromEntries(PALETTE_ROLES.map((r) => [r, androidColour(tokens.get(ROLE_TOKENS[r]) ?? '') ?? '#FF000000'])) as WidgetPalette;
}
