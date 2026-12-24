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

  it.each([...THEMES])('%s: a light card with the words and accent of its day', (theme) => {
    const p = widgetPalette(theme);
    const tokens = themeTokens(theme, 'day');
    for (const role of PALETTE_ROLES) expect(p[role], role).toMatch(/^#[0-9A-F]{8}$/);
    expect(p.ink).toBe(androidColour(tokens.get('--ink')!));
    expect(p.acc).toBe(androidColour(tokens.get('--acc')!));
  });

  it('is different in each world', () => {
    expect(new Set(THEMES.map((t) => widgetPalette(t).acc)).size).toBe(3);
  });
});
