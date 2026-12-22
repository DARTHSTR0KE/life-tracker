/** Always a good word for the day, whatever got done. */
export function asHeading(tasks: number, habits: number): string {
  if (habits === 4 || tasks >= 5) return 'That was a full day';
  if (tasks + habits >= 3) return 'That was a good day';
  if (tasks + habits > 0) return 'Good. That counts';
  return 'A quiet day. Rest well';
}

/** "5 things done, 6,200 steps, 22 pages." Zeros are left out. */
export function dayWords(tasks: number, steps: number, pages: number): string {
  const n = (x: number, one: string, many: string) => (x > 0 ? `${x.toLocaleString('en-IN')} ${x === 1 ? one : many}` : '');
  const all = [n(tasks, 'thing done', 'things done'), n(steps, 'step', 'steps'), n(pages, 'page', 'pages')].filter(Boolean);
  return all.length ? `${all.join(', ')}.` : 'Tomorrow starts fresh.';
}
