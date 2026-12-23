import { describe, expect, it } from 'vitest';
import { playSound, soundFor } from './sounds';

describe('sounds', () => {
  it('a tick for points, a chord for a full day, a run for an unlock, nothing for an undo', () => {
    expect(soundFor({ toastId: null, unlocks: 0 }, { toastId: 1, xp: 20, pts: 10, unlocks: 0 })).toBe('tick');
    expect(soundFor({ toastId: 1, unlocks: 0 }, { toastId: 2, xp: 50, pts: 50, unlocks: 0 })).toBe('reward');
    expect(soundFor({ toastId: 2, unlocks: 0 }, { toastId: 2, xp: 50, pts: 50, unlocks: 1 })).toBe('unlock');
    expect(soundFor({ toastId: 2, unlocks: 0 }, { toastId: 3, xp: -20, pts: -10, unlocks: 0 })).toBeNull();
    expect(soundFor({ toastId: 3, unlocks: 0 }, { toastId: 3, xp: 20, pts: 10, unlocks: 0 })).toBeNull();
  });
  it('stays silent when the switch is off or there is no audio', () => {
    expect(() => playSound('tick', false)).not.toThrow();
    expect(() => playSound('tick', true)).not.toThrow();
  });
});
