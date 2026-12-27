import type { TaskList } from '../../rules/tasks';

const KEY = 'lt-last-list';
/** Work or Personal, as he chose last time. */
export function lastList(): TaskList {
  try {
    return localStorage.getItem(KEY) === 'personal' ? 'personal' : 'work';
  } catch {
    return 'work';
  }
}
export function rememberList(list: TaskList): void {
  try {
    localStorage.setItem(KEY, list);
  } catch {
    /* fine: it starts on Work */
  }
}
