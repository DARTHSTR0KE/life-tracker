import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CAST } from '../characters/cast';
import { THEMES } from '../theme/vocabulary';
import { Character } from './Character';

describe('Character', () => {
  it('draws the figure at the asked height with the 5 : 8 viewBox', () => {
    const { container } = render(<Character id="kai" size={160} />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('viewBox')).toBe('0 0 200 320');
    expect(svg.getAttribute('height')).toBe('160');
    expect(svg.getAttribute('width')).toBe('100');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelector('.br')).toBeTruthy();
    expect(svg.querySelector('.bl')).toBeTruthy();
  });

  it('waves, holds props, sleeps and mirrors', () => {
    expect(render(<Character id="rio" pose="wave" />).container.querySelector('.wv')).toBeTruthy();
    const sleep = render(<Character id="rio" pose="sleep" />).container;
    expect(sleep.querySelector('.bl')).toBeNull();
    const mirrored = render(<Character id="mia" mirror label="Partner" />).container.querySelector('svg')!;
    expect(mirrored.style.transform).toBe('scaleX(-1)');
    expect(mirrored.getAttribute('role')).toBe('img');
    expect(mirrored.getAttribute('aria-label')).toBe('Partner');
  });

  it('crops a round head-and-shoulders avatar from the idle pose', () => {
    const svg = render(<Character id="cole" avatar size={40} pose="cheer" />).container.querySelector('svg')!;
    expect(svg.getAttribute('viewBox')).toBe('30 30 140 140');
    expect(svg.getAttribute('width')).toBe('40');
    expect(svg.dataset.pose).toBe('avatar');
    expect(svg.classList.contains('lt-char-avatar')).toBe(true);
  });

  it('gives every theme its own two characters', () => {
    const ids = THEMES.flatMap((t) => [CAST[t].companion, CAST[t].partner]);
    expect(new Set(ids).size).toBe(8);
    expect(CAST.vice).toEqual({ companion: 'rio', partner: 'mia' });
    expect(CAST.frontier).toEqual({ companion: 'cole', partner: 'rose' });
  });
});
