import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { BECAUSE, THEN, wasSo, whyOf, type WatchWhy } from './watchWords';

const read = (file: string) => readFileSync(`android/${file}`, 'utf8');

it('the phone’s notification says exactly the same (Notes.kt), for every code of the watch', () => {
  const codes = Object.fromEntries([...read('watch-shared/src/com/lifetracker/app/watch/WatchModel.kt').matchAll(/const val (OFF|CHARGING|THEATRE|BEDTIME|DND|FAR|NO_WORD) = "(\w+)"/g)].map((m) => [m[1], m[2]]));
  expect(Object.values(codes).sort()).toEqual(Object.keys(BECAUSE).sort());
  const kt = read('app/src/main/java/com/lifetracker/app/Notes.kt');
  const said = Object.fromEntries([...kt.slice(kt.indexOf('fun because(')).matchAll(/WatchModel\.(\w+) -> "([^"]+)"/g)].map((m) => [codes[m[1]], m[2]]));
  expect({ ...said, none: 'Your watch didn’t answer.' }).toEqual(BECAUSE);
  expect(kt).toContain(`else -> "${BECAUSE.none}"`);
});

it('for what has been', () => {
  expect((Object.keys(BECAUSE) as WatchWhy[]).map(wasSo)).toEqual([
    'the watch could not show notifications', 'the watch was charging', 'the watch was in Bedtime mode', 'the watch was in Theatre mode', 'the watch was on Do not disturb', 'the watch was out of reach', 'the watch didn’t answer',
  ]);
  expect(Object.keys(THEN)).toEqual(Object.keys(BECAUSE));
  // One this app doesn't know yet.
  expect([whyOf(null), whyOf('dnd'), whyOf('swimming')]).toEqual([null, 'dnd', 'none']);
});
