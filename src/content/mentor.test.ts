import { expect, it } from 'vitest';
import { FINISH, oneSays, quickSays, said, SAY, STUCK, WAITS, WAY_OUT } from './mentor';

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
it('never blames, in any world', () => {
  const all = JSON.stringify([SAY, FINISH, STUCK, WAITS, WAY_OUT, ...(['vice', 'skyline', 'firstlight'] as const).flatMap((w) => [oneSays(w, 'x'), quickSays(w, 2), quickSays(w, 1)])]);
  expect(all).not.toMatch(/fail|overdue|\blate\b|should have|give up|—|–/i);
});
