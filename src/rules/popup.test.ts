import { describe, expect, it } from 'vitest';
import { hidings, keysOf, mayCome, POPUP, popupPrefs, sayKeys, stepsTo, whereAsked } from './popup';

const S = 1000;
describe('a question on the pop-up', () => {
  it('the ring glows for five seconds first', () => {
    expect(mayCome({ for: 4 * S, idle: 60 * S, busy: false })).toBe(false);
    expect(mayCome({ for: 5 * S, idle: 60 * S, busy: false })).toBe(true);
  });
  it('waits while he types, until ten seconds without a key, two minutes at most', () => {
    expect(mayCome({ for: 30 * S, idle: 2 * S, busy: false })).toBe(false);
    expect(mayCome({ for: 30 * S, idle: 10 * S, busy: false })).toBe(true);
    expect(mayCome({ for: 119 * S, idle: 0, busy: false })).toBe(false);
    expect(mayCome({ for: 120 * S, idle: 0, busy: false })).toBe(true);
  });
  it('never while he pulls it or writes in it', () => expect(mayCome({ for: 999 * S, idle: 999 * S, busy: true })).toBe(false));
  it('is in exactly one place', () => {
    expect([whereAsked(true, null), whereAsked(false, null)]).toEqual(['main', 'panel']);
    // He called the mentor on the open pop-up while the app is in front.
    expect(whereAsked(true, 'panel')).toBe('panel');
  });
});

describe('hiding it', () => {
  const now = 1_000_000_000;
  it('30 minutes, until five minutes before the next event, today', () => {
    const at = now + 90 * 60 * S;
    expect(hidings(now, { title: 'Edit review', at, clock: '4:00 pm' }, now + 10 * 3600 * S)).toEqual([
      { label: '30 min', till: now + 30 * 60 * S },
      { label: 'Until Edit review, 4:00 pm', till: at - 5 * 60 * S },
      { label: 'Today', till: now + 10 * 3600 * S },
    ]);
  });
  it('not until an event that is about to begin', () => expect(hidings(now, { title: 'Call', at: now + 5 * 60 * S, clock: '1:00 pm' }, now + 1).map((h) => h.label)).toEqual(['30 min', 'Today']));
});

describe('what this laptop remembers', () => {
  it('whatever was saved before', () => {
    expect(popupPrefs(null)).toEqual(POPUP);
    expect(popupPrefs({ size: 'huge', fade: false, add: null, show: 7 })).toEqual({ ...POPUP, fade: false, add: null });
    expect(popupPrefs({ size: 'tiny', show: 'Alt+P', till: 5 })).toMatchObject({ size: 'tiny', show: 'Alt+P', till: 5 });
  });
  it('his own keys', () => {
    const k = { key: 'l', code: 'KeyL', ctrlKey: true, altKey: false, shiftKey: true, metaKey: false };
    expect(keysOf(k)).toBe('Ctrl+Shift+L');
    expect(keysOf({ ...k, key: ' ', code: 'Space' })).toBe('Ctrl+Shift+Space');
    expect(keysOf({ ...k, key: 'F9', code: 'F9', ctrlKey: false, altKey: true, shiftKey: false })).toBe('Alt+F9');
    // Only Shift would take a letter away from him, and Ctrl alone is not finished.
    expect(keysOf({ ...k, ctrlKey: false })).toBeNull();
    expect(keysOf({ ...k, key: 'Control', code: 'ControlLeft' })).toBeNull();
    expect(sayKeys('Ctrl+Shift+L')).toBe('Ctrl Shift L');
  });
});

it('its window changes once: bigger before what is in it, smaller after', () => {
  const [small, open] = [{ width: 376, height: 92 }, { width: 376, height: 540 }];
  expect(stepsTo(small, open)).toEqual(['resize', 'draw']);
  expect(stepsTo(open, small)).toEqual(['draw', 'resize']);
  expect(stepsTo(open, open)).toEqual(['draw']);
  expect(stepsTo(null, open)).toEqual(['draw', 'resize']);
});
