import { readFileSync } from 'node:fs';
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

  it.each([...THEMES])('%s: every role is a solid colour taken from the theme tokens', (theme) => {
    const p = widgetPalette(theme);
    const tokens = themeTokens(readFileSync(`src/theme/${theme}.css`, 'utf8'));
    for (const role of PALETTE_ROLES) expect(p[role], role).toMatch(/^#[0-9A-F]{8}$/);
    expect(p.bg).toBe(androidColour(tokens.get('--bg-solid')!));
    expect(p.text).toBe(androidColour(tokens.get('--text')!));
    expect(p.accent).toBe(androidColour(tokens.get('--accent')!));
    expect(p.primary).toBe(androidColour(tokens.get('--primary-bg')!));
    expect(p.bg.startsWith('#FF')).toBe(true);
  });

  it('uses each theme’s own header colour', () => {
    expect(widgetPalette('skyline').header).toBe('#FFD3283F');
    expect(widgetPalette('frontier').header).toBe('#FFF2EFE9');
    expect(widgetPalette('firstlight').header).toBe('#FFE7A85A');
    expect(widgetPalette('vice').header).toBe('#FFE9639B');
  });

  it('Vice rows still get a visible rule', () => {
    expect(widgetPalette('vice').rule.startsWith('#00')).toBe(false);
  });
});
