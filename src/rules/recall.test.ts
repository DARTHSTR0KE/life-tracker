import { expect, it } from 'vitest';
import { recallOf } from './recall';

const slip = (day: string, reason: string | null, more: object = {}) => ({ task_id: 'a', day, reason: reason as never, had_steps: false, ...more });
const TODAY = '2026-12-22';

it('the reason of the last time, for a week, and only for this task', () => {
  expect(recallOf([slip('2026-12-18', 'came_up'), slip('2026-12-20', 'longer')], { id: 'a', steps: 0 }, TODAY)).toEqual({ why: 'longer', day: '2026-12-20' });
  expect(recallOf([slip('2026-12-15', 'no_mood')], { id: 'a', steps: 0 }, TODAY)).toEqual({ why: 'boring', day: '2026-12-15' });
  expect(recallOf([slip('2026-12-14', 'came_up')], { id: 'a', steps: 0 }, TODAY)).toBeNull();
  expect(recallOf([slip('2026-12-20', 'came_up')], { id: 'b', steps: 0 }, TODAY)).toBeNull();
});
it('nothing that is not true any more, and nothing he never said', () => {
  expect(recallOf([slip('2026-12-20', 'too_big')], { id: 'a', steps: 0 }, TODAY)?.why).toBe('too_big');
  expect(recallOf([slip('2026-12-20', 'too_big')], { id: 'a', steps: 3 }, TODAY)).toBeNull();
  expect(recallOf([slip('2026-12-20', 'too_big', { had_steps: true })], { id: 'a', steps: 3 }, TODAY)?.why).toBe('too_big');
  // It slipped again since, and he gave no reason: the older one says nothing.
  expect(recallOf([slip('2026-12-18', 'came_up'), slip('2026-12-20', null)], { id: 'a', steps: 0 }, TODAY)).toBeNull();
  expect(recallOf([slip('2026-12-20', 'forgot')], { id: 'a', steps: 0 }, TODAY)).toBeNull();
});
