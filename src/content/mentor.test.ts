import { expect, it } from 'vitest';
import { FINISH, lessonOf, oneSays, quickSays, said, SAY, STUCK, WAITS, wayOut, backSays, longSays, weekSays } from './mentor';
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
  const of = (reason: SlipReason, easier: SlipEasier | null = null, who?: string) => lessonOf('skyline', { reason, easier, who }, i);
  expect(new Set(SLIP_REASONS.map((r) => of(r.code).sub)).size).toBe(5);
  expect(of('longer').sub).toBe('Next time I count 1 h 10 for “The deck”, not 1 h.');
  expect(of('forgot', 'smaller').say).toBe('Then we test a smaller piece first.');
  expect(of('too_big', 'more_time').sub).toContain('1 h 10');
  expect(of('too_big', 'ask_first', 'Meera').say).toBe('Then start with Meera.');
  for (const r of SLIP_REASONS) for (const e of [null, ...SLIP_EASIER.map((x) => x.code)]) expect(JSON.stringify(of(r.code, e))).not.toMatch(/fail|overdue|\blate\b|should have|give up|—|–/i);
});
const WORLDS = ['vice', 'skyline', 'firstlight'] as const;
const i = { t: 'x', was: '1 h', now: '2 h' };
/** Everything the mentor of a world says. */
const mind = (w: (typeof WORLDS)[number]): string[] => [
  ...Object.values(SAY).map((s) => s[w]), weekSays(w, 3), oneSays(w, 'x'), quickSays(w, 2), quickSays(w, 1), longSays(w, '1 h 10'), backSays(w, 'x'),
  ...STUCK.flatMap((s) => [wayOut(w, s.code).say, wayOut(w, s.code).sub]), ...SLIP_REASONS.map((r) => lessonOf(w, { reason: r.code, easier: null }, i).say),
];
it('each mentor has a voice of their own', () => {
  for (const s of Object.values(SAY)) expect(new Set(Object.values(s)).size).toBe(3);
  for (const s of STUCK) expect(new Set(WORLDS.map((w) => wayOut(w, s.code).say)).size).toBe(3);
  for (const r of SLIP_REASONS) expect(new Set(WORLDS.map((w) => lessonOf(w, { reason: r.code, easier: null }, i).say)).size).toBe(3);
  // The Colonel speaks in full words, and never of spies (docs/COPY.md § 2).
  expect(mind('firstlight').join(' ')).not.toMatch(/\w(n’t|’ll|’ve|’re)\b|\b(it|that|what|there|here|break)’s\b|operation|intel\b|cover|dossier|debrief/i);
  expect(WORLDS.flatMap(mind).join(' ')).not.toMatch(/!|—|–|great job|you’ve got this|crush it|let’s go|champ|\bboss\b/i);
});
it('never blames, in any world', () => {
  const all = JSON.stringify([SAY, FINISH, STUCK, WAITS, ...WORLDS.map(mind)]);
  expect(all).not.toMatch(/fail|overdue|\blate\b|should have|give up|—|–/i);
});
