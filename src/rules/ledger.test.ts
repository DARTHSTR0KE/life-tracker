import { describe, expect, it } from 'vitest';
import { balances, grantOnce, ledgerKey, reconcileAwards } from './ledger';
import type { AwardSlot, LedgerDraft } from './types';

const day = '2026-12-17';
const walk: AwardSlot = { kind: 'habit', refType: 'habit', refId: 'walk', day, xp: 50, pts: 50 };
let clock = 0;
const ts = () => new Date(Date.UTC(2026, 11, 17, 5, 0, clock++)).toISOString();

function apply(ledger: LedgerDraft[], desired: AwardSlot[], mult = 1) {
  const rows = reconcileAwards({ desired, existing: ledger, managedKinds: ['habit'], day, ts: ts(), xpMultiplier: mult });
  ledger.push(...rows);
  return rows;
}

describe('ledger reconcile', () => {
  it('grants a missing award once (idempotent)', () => {
    const ledger: LedgerDraft[] = [];
    expect(apply(ledger, [walk])).toHaveLength(1);
    expect(apply(ledger, [walk])).toHaveLength(0);
    expect(balances(ledger)).toEqual({ xp: 50, pts: 50 });
  });

  it('undo writes a reversing row; nothing is deleted', () => {
    const ledger: LedgerDraft[] = [];
    apply(ledger, [walk]);
    const [rev] = apply(ledger, []);
    expect(rev.kind).toBe('habit:undo');
    expect(rev.pts_delta).toBe(-50);
    expect(ledger).toHaveLength(2);
    expect(balances(ledger)).toEqual({ xp: 0, pts: 0 });
  });

  it('re-tick after undo grants again with a unique key', () => {
    const ledger: LedgerDraft[] = [];
    apply(ledger, [walk]);
    apply(ledger, []);
    apply(ledger, [walk]);
    apply(ledger, []);
    apply(ledger, [walk]);
    expect(balances(ledger).pts).toBe(50);
    expect(new Set(ledger.map(ledgerKey)).size).toBe(ledger.length);
  });

  it('reverses exactly what was granted, including doubled XP', () => {
    const ledger: LedgerDraft[] = [];
    apply(ledger, [walk], 2);
    expect(ledger[0].xp_delta).toBe(100);
    apply(ledger, []);
    expect(balances(ledger)).toEqual({ xp: 0, pts: 0 });
  });

  it('leaves kinds it does not manage alone', () => {
    const ledger: LedgerDraft[] = [
      { ts: ts(), kind: 'task', xp_delta: 40, pts_delta: 40, ref_type: 'task', ref_id: 't1', day, note: null },
    ];
    expect(apply(ledger, [])).toHaveLength(0);
  });

  it('grantOnce never grants twice', () => {
    const ledger: LedgerDraft[] = [];
    const first = grantOnce(walk, ledger, ts());
    expect(first).not.toBeNull();
    ledger.push(first!);
    expect(grantOnce(walk, ledger, ts())).toBeNull();
  });
});
