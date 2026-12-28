// "Same bag as last time" (docs/FEATURE-ROUND-4.md § 18): what he packed for the last plan of this kind.
import { kindOf, type KindLike, type PlanKind } from './planKinds';

interface Item { id: string; title: string; done: boolean }
type Packed = KindLike & { id: string; start_date: string; bag: Item[] | null; deleted_at?: string | null };

/** The bag of the last one of its kind that had something in it; null: there was none. */
export function lastBagOf(plans: readonly Packed[], kind: PlanKind, not?: string): Item[] | null {
  const had = plans.filter((p) => !p.deleted_at && p.id !== not && p.bag?.length && kindOf(p) === kind);
  return had.sort((a, b) => b.start_date.localeCompare(a.start_date))[0]?.bag ?? null;
}
/** The same things, none of them packed yet. */
export const sameBag = (bag: readonly Item[]): Item[] => bag.map((b) => ({ id: crypto.randomUUID(), title: b.title, done: false }));
