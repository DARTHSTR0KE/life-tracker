import { describe, expect, it } from 'vitest';
import { broken, reachRows, showsItself, type PhoneReach, type WatchReach } from './reach';

const phone: PhoneReach = { notes: true, exact: true, free: true, samsung: true, live: true };
const watch: WatchReach = { watch: 'Galaxy Watch', near: true, app: true, old: false, quiet: null };
const open = (p: Partial<PhoneReach> = {}, w: Partial<WatchReach> = {}, ticked = true) => reachRows({ ...phone, ...p }, { ...watch, ...w }, ticked).filter((r) => !r.ok);

describe('what a reminder needs', () => {
  it('all is well: nothing is missing', () => {
    expect(open()).toEqual([]);
    expect(reachRows(phone, watch, true)).toHaveLength(9);
  });
  it('each one by itself', () => {
    expect(open({ notes: false }).map((r) => r.id)).toEqual(['notes']);
    expect(open({ exact: false }).map((r) => r.id)).toEqual(['exact']);
    expect(open({ free: false }).map((r) => r.id)).toEqual(['battery']);
    expect(open({ live: false }).map((r) => r.id)).toEqual(['live']);
    expect(open({}, {}, false)).toMatchObject([{ id: 'never', fix: 'Open' }]);
    expect(open({}, { quiet: 'off' }).map((r) => r.id)).toEqual(['watchNotes']);
    expect(open({}, { quiet: 'charging' })).toMatchObject([{ id: 'modes', todo: 'Your watch is charging. It buzzes again when you wear it.', fix: null }]);
    expect(open({}, { old: true }).map((r) => r.id)).toEqual(['app']);
    expect(open({}, { near: false }).map((r) => r.id)).toEqual(['watch']);
  });
  it('only what this phone has', () => {
    expect(reachRows({ ...phone, samsung: false, live: null }, watch, false).map((r) => r.id)).toEqual(['notes', 'exact', 'battery', 'watch', 'app', 'watchNotes', 'modes']);
  });
});

describe('the page comes by itself', () => {
  it('once after the update, when anything is missing', () => {
    expect(showsItself(null, open({}, {}, false))).toBe(true);
    expect(showsItself(null, reachRows(phone, watch, true))).toBe(false);
  });
  it('and later only for something on the phone that was fine before', () => {
    const off = reachRows({ ...phone, free: false }, { ...watch, near: false }, true);
    expect(broken(off)).toEqual(['battery']);
    expect(showsItself(['battery'], off)).toBe(false);
    expect(showsItself([], off)).toBe(true);
    expect(showsItself([], reachRows(phone, { ...watch, quiet: 'dnd' }, true))).toBe(false);
  });
});
