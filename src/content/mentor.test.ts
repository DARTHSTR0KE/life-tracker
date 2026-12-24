import { expect, it } from 'vitest';
import { FINISH, lessonOf, oneSays, quickSays, said, SAY, STUCK, WAITS, WAY_OUT } from './mentor';
import { SLIP_EASIER, SLIP_REASONS, type SlipEasier, type SlipReason } from '../rules/slips';

it('says a title short enough for a sentence', () => {
  expect(said('Annual report, second draft')).toBe('“Annual report”');
  expect(said('Call the printer?')).toBe('“Call the printer”');
  expect(said('A, B and C')).toBe('“A, B and C”');
  expect(said('Write down everything about the new office in Pune')).toBe('“Write down everything about the…”');
});
it('counts in words', () => {
  expect(quickSays('vice', 3)).toContain('Three easy shots');
  expect(quickSays('firstlight', 1)).toContain('This one');
  expect(quickSays('skyline', 9)).toContain('9 small ones');
});
it('every answer changes something, and says so', () => {
  const i = { t: '“The deck”', was: '1 h', now: '1 h 10' };
  const of = (reason: SlipReason, easier: SlipEasier | null = null, who?: string) => lessonOf({ reason, easier, who }, i);
  expect(new Set(SLIP_REASONS.map((r) => of(r.code).sub)).size).toBe(5);
  expect(of('longer').sub).toBe('Next time I count 1 h 10 for “The deck”, not 1 h.');
  expect(of('forgot', 'smaller').say).toBe('Then we start smaller.');
  expect(of('too_big', 'more_time').sub).toContain('1 h 10');
  expect(of('too_big', 'ask_first', 'Meera').say).toBe('Then start with Meera.');
  for (const r of SLIP_REASONS) for (const e of [null, ...SLIP_EASIER.map((x) => x.code)]) expect(JSON.stringify(of(r.code, e))).not.toMatch(/fail|overdue|\blate\b|should have|give up|—|–/i);
});
it('never blames, in any world', () => {
  const all = JSON.stringify([SAY, FINISH, STUCK, WAITS, WAY_OUT, ...(['vice', 'skyline', 'firstlight'] as const).flatMap((w) => [oneSays(w, 'x'), quickSays(w, 2), quickSays(w, 1)])]);
  expect(all).not.toMatch(/fail|overdue|\blate\b|should have|give up|—|–/i);
});
