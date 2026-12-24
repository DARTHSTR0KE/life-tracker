import { describe, expect, it } from 'vitest';
import { androidColour, PALETTE_ROLES, themeTokens, widgetPalette } from './widgetPalette';
import { THEMES } from './vocabulary';

describe('widget palette', () => {
  it('converts CSS colours to Android colours', () => {
    expect(androidColour('#e9639b')).toBe('#FFE9639B');
    expect(androidColour('#fff')).toBe('#FFFFFFFF');
    expect(androidColour('rgba(30, 26, 23, 0.86)')).toBe('#DB1E1A17');
    expect(androidColour('transparent')).toBe('#00000000');
    expect(androidColour('linear-gradient(red, blue)')).toBeNull();
  });

  it.each(THEMES.flatMap((t) => (['day', 'night'] as const).map((l) => [t, l] as const)))('%s by %s: every role is a solid colour taken from the theme tokens', (theme, light) => {
    const p = widgetPalette(theme, light);
    const tokens = themeTokens(theme, light);
    for (const role of PALETTE_ROLES) expect(p[role], role).toMatch(/^#FF[0-9A-F]{6}$/);
    expect(p.bg).toBe(androidColour(tokens.get('--pg')!));
    expect(p.accent).toBe(androidColour(tokens.get('--acc')!));
  });

  it('is different in each world', () => {
    expect(new Set(THEMES.map((t) => widgetPalette(t).accent)).size).toBe(3);
  });
});
