import { describe, expect, it } from 'vitest';
import { captureDefaults, captureTarget, cleanCapture } from './capture';

const work = { start: '10:00', end: '19:00' };

describe('captureDefaults', () => {
  it('is Park it, in Work during work hours', () => {
    expect(captureDefaults(new Date('2026-12-21T06:00:00Z'), work)).toEqual({ quadrant: 4, list: 'work' }); // 11:30 IST
  });
  it('is Park it, in Personal outside them', () => {
    expect(captureDefaults(new Date('2026-12-21T15:00:00Z'), work)).toEqual({ quadrant: 4, list: 'personal' }); // 20:30 IST
  });
});

describe('captureTarget', () => {
  const defaults = { quadrant: 4 as const, list: 'personal' as const };
  const room = () => true;
  const noRoom = () => false;

  it('uses the box and list you picked', () => {
    expect(captureTarget({ quadrant: 1, list: 'work' }, defaults, room)).toEqual({ kind: 'task', quadrant: 1, list: 'work' });
  });
  it('skipped: Park it in the default list', () => {
    expect(captureTarget({ quadrant: null, list: null }, defaults, room)).toEqual({ kind: 'task', quadrant: 4, list: 'personal' });
  });
  it('a list but no box: Park it in that list', () => {
    expect(captureTarget({ quadrant: null, list: 'work' }, defaults, room)).toEqual({ kind: 'task', quadrant: 4, list: 'work' });
  });
  it('the box you picked is full: say so, nothing saved yet', () => {
    expect(captureTarget({ quadrant: 2, list: 'work' }, defaults, noRoom)).toEqual({ kind: 'full', quadrant: 2, list: 'work' });
  });
  it('skipped and Park it is full: keep it as a brain-dump note', () => {
    expect(captureTarget({ quadrant: null, list: null }, defaults, (_l, q) => q !== 4)).toEqual({ kind: 'note' });
  });
});

describe('cleanCapture', () => {
  it('trims and collapses spaces', () => {
    expect(cleanCapture('  buy   flowers\n for Coony ')).toBe('buy flowers for Coony');
  });
  it('empty → null', () => {
    expect(cleanCapture('   ')).toBeNull();
  });
  it('caps the length', () => {
    expect(cleanCapture('x'.repeat(300))?.length).toBe(200);
  });
});
