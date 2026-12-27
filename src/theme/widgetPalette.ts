import css from './tokens.css?raw';
import type { Light } from '../rules/sun';
import type { ThemeId } from './vocabulary';

/**
 * Colours for the Android home-screen widgets [74]. Glance can't read CSS, so the app sends these
 * with each snapshot. The words and accents are read from the world's own token file, so the
 * widgets can never drift from the app; the light card is the page's, by day and by night.
 */
export const PALETTE_ROLES = ['card', 'ink', 'acc', 'rest'] as const;
export type PaletteRole = (typeof PALETTE_ROLES)[number];
export type WidgetPalette = Record<PaletteRole, string>;
const CARD: Record<ThemeId, string> = { vice: '#fff6ee', skyline: '#f7fafd', firstlight: '#fbf5e6' };

/** The colours of a world by day or by night in tokens.css, as name → value. */
export function themeTokens(theme: ThemeId, light: Light): Map<string, string> {
  const start = css.indexOf('{', css.indexOf(`:root[data-theme='${theme}'][data-light='${light}']`));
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

/** `rest`: the part of a dial that is still open. */
export function widgetPalette(theme: ThemeId): WidgetPalette {
  const tokens = themeTokens(theme, 'day');
  const read = (name: string) => androidColour(tokens.get(name) ?? '') ?? '#FF000000';
  const ink = read('--ink');
  return { card: androidColour(CARD[theme])!, ink, acc: read('--acc'), rest: `#33${ink.slice(3)}` };
}
