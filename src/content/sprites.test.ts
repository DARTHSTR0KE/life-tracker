import { describe, expect, it } from 'vitest';
import { characterName, framePixels, SPRITE_SIZE, stillFrameName, THEME_CHARACTER } from './sprites';

describe('pixel characters', () => {
  it('Rio for Vice Nights, Ash for First Light', () => {
    expect(characterName(THEME_CHARACTER.vice)).toBe('Rio');
    expect(characterName(THEME_CHARACTER.firstlight)).toBe('Ash');
  });

  it('still frames are the first frame of each mode', () => {
    expect(stillFrameName('idle')).toBe('idleA');
    expect(stillFrameName('walk')).toBe('walkA');
    expect(stillFrameName('sleep')).toBe('sleep');
  });

  it('frames stay inside 15 × 22 and use palette colours only', () => {
    for (const id of ['rio', 'ash'] as const) {
      const px = framePixels(id, 'idleA');
      expect(px.length).toBeGreaterThan(100);
      for (const p of px) {
        expect(p.x).toBeLessThan(SPRITE_SIZE.w);
        expect(p.y).toBeLessThan(SPRITE_SIZE.h);
        expect(p.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      }
    }
  });
});
