/** A step you typed yourself (Break it up). No AI: steps are always entered by hand. */
export interface StepLike {
  id: string;
  task_id: string;
  title: string;
  done: boolean;
  sort_order: number;
  est_min?: number | null;
  deleted_at?: string | null;
}

const live = (s: { deleted_at?: string | null }) => !s.deleted_at;

/** Steps of one task in their order (soft-deleted ones dropped). */
export function orderedSteps<T extends StepLike>(steps: readonly T[], taskId?: string): T[] {
  return steps.filter((s) => live(s) && (taskId === undefined || s.task_id === taskId)).sort((a, b) => a.sort_order - b.sort_order);
}

/** Only the first open step is shown on Today, widgets and the panel; ticking it reveals the next. */
export function firstOpenStep<T extends StepLike>(steps: readonly T[], taskId?: string): T | null {
  return orderedSteps(steps, taskId).find((s) => !s.done) ?? null;
}

/** Move one item from index `from` to index `to`, returning a new array. Out-of-range moves are clamped. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (from < 0 || from >= items.length) return [...items];
  const target = Math.max(0, Math.min(items.length - 1, to));
  const next = [...items];
  const [it] = next.splice(from, 1);
  next.splice(target, 0, it);
  return next;
}

/** New sort_order values (0, 1, 2…) for the ids in the order given. */
export function sortOrdersFor(ids: readonly string[]): Map<string, number> {
  return new Map(ids.map((id, i) => [id, i]));
}
