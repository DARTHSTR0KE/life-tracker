import type { AwardSlot, LedgerDraft, LedgerEntry } from './types';

export const UNDO_SUFFIX = ':undo';

export function baseRefId(refId: string): string {
  return refId.split('#')[0];
}

function baseKind(kind: string): string {
  return kind.endsWith(UNDO_SUFFIX) ? kind.slice(0, -UNDO_SUFFIX.length) : kind;
}

function slotKey(kind: string, refType: string, refId: string, day: string): string {
  return `${kind}|${refType}|${refId}|${day}`;
}

/** The identity of a ledger row: never two rows with the same key (sync uses insert-ignore on it). */
export function ledgerKey(e: Pick<LedgerDraft, 'kind' | 'ref_type' | 'ref_id' | 'day'>): string {
  return slotKey(e.kind, e.ref_type, e.ref_id, e.day);
}

interface SlotState {
  grants: LedgerDraft[];
  reversals: number;
}

function slotStates(existing: readonly LedgerDraft[]): Map<string, SlotState> {
  const map = new Map<string, SlotState>();
  const sorted = [...existing].sort((a, b) => a.ts.localeCompare(b.ts));
  for (const e of sorted) {
    const key = slotKey(baseKind(e.kind), e.ref_type, baseRefId(e.ref_id), e.day);
    const s = map.get(key) ?? { grants: [], reversals: 0 };
    if (e.kind.endsWith(UNDO_SUFFIX)) s.reversals += 1;
    else s.grants.push(e);
    map.set(key, s);
  }
  return map;
}

function isActive(s: SlotState | undefined): boolean {
  return !!s && s.grants.length > s.reversals;
}

export function isSlotActive(existing: readonly LedgerDraft[], slot: Pick<AwardSlot, 'kind' | 'refType' | 'refId' | 'day'>): boolean {
  return isActive(slotStates(existing).get(slotKey(slot.kind, slot.refType, slot.refId, slot.day)));
}

/**
 * Brings the ledger in line with the awards that should exist right now.
 * Missing awards are granted; awards in `managedKinds` that should no longer exist are reversed
 * with a negated row. Nothing is ever deleted. Returns only the new rows to append.
 */
export function reconcileAwards(args: {
  desired: readonly AwardSlot[];
  existing: readonly LedgerDraft[];
  managedKinds: readonly string[];
  day: string;
  ts: string;
}): LedgerDraft[] {
  const { desired, existing, managedKinds, day, ts } = args;
  const relevant = existing.filter((e) => e.day === day && managedKinds.includes(baseKind(e.kind)));
  const states = slotStates(relevant);
  const out: LedgerDraft[] = [];
  const wanted = new Set<string>();

  for (const slot of desired) {
    const key = slotKey(slot.kind, slot.refType, slot.refId, slot.day);
    wanted.add(key);
    const s = states.get(key);
    if (isActive(s)) continue;
    const n = s?.grants.length ?? 0;
    out.push({
      ts,
      kind: slot.kind,
      // One number since round 4: an older app that still adds up XP sees the same.
      xp_delta: slot.pts,
      pts_delta: slot.pts,
      ref_type: slot.refType,
      ref_id: n === 0 ? slot.refId : `${slot.refId}#${n + 1}`,
      day: slot.day,
      note: slot.note ?? null,
    });
  }

  for (const [key, s] of states) {
    if (wanted.has(key) || !isActive(s)) continue;
    const last = s.grants[s.grants.length - 1];
    out.push({
      ts,
      kind: last.kind + UNDO_SUFFIX,
      xp_delta: -last.xp_delta,
      pts_delta: -last.pts_delta,
      ref_type: last.ref_type,
      ref_id: `${baseRefId(last.ref_id)}#${s.reversals + 1}`,
      day: last.day,
      note: 'undo',
    });
  }
  return out;
}

/** For awards that are given once and never taken back (tasks, clean desk, achievements). */
export function grantOnce(slot: AwardSlot, existing: readonly LedgerDraft[], ts: string): LedgerDraft | null {
  if (isSlotActive(existing, slot)) return null;
  return reconcileAwards({ desired: [slot], existing, managedKinds: [slot.kind], day: slot.day, ts })[0] ?? null;
}

/** What takes points out of his hand, and what gives them back: neither is earned. */
const SPENT: readonly string[] = ['purchase', 'redeem', 'refund'];

/**
 * What he has, and what he ever earned: the level. Spending never lowers that; Undo does. Up to round 4
 * XP was counted apart, and doubled at times: whichever of the two is more counts, so nobody's level
 * went down with the update.
 */
export function balances(entries: readonly Pick<LedgerEntry, 'kind' | 'xp_delta' | 'pts_delta'>[]): { pts: number; earned: number } {
  let pts = 0;
  let earned = 0;
  let xp = 0;
  for (const e of entries) {
    pts += e.pts_delta;
    xp += e.xp_delta;
    if (!SPENT.includes(baseKind(e.kind))) earned += e.pts_delta;
  }
  return { pts, earned: Math.max(earned, xp) };
}
