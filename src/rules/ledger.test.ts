import { describe, expect, it } from 'vitest';
import { balances, grantOnce, ledgerKey, reconcileAwards } from './ledger';
import type { AwardSlot, LedgerDraft } from './types';

const day = '2026-12-17';
const walk: AwardSlot = { kind: 'habit', refType: 'habit', refId: 'walk', day, pts: 50 };
let clock = 0;
const ts = () => new Date(Date.UTC(2026, 11, 17, 5, 0, clock++)).toISOString();

function apply(ledger: LedgerDraft[], desired: AwardSlot[]) {
  const rows = reconcileAwards({ desired, existing: ledger, managedKinds: ['habit'], day, ts: ts() });
  ledger.push(...rows);
  return rows;
}

describe('ledger reconcile', () => {
  it('grants a missing award once (idempotent)', () => {
    const ledger: LedgerDraft[] = [];
    expect(apply(ledger, [walk])).toHaveLength(1);
    expect(apply(ledger, [walk])).toHaveLength(0);
    expect(balances(ledger)).toEqual({ pts: 50, earned: 50 });
  });

  it('undo writes a reversing row; nothing is deleted', () => {
    const ledger: LedgerDraft[] = [];
    apply(ledger, [walk]);
    const [rev] = apply(ledger, []);
    expect(rev.kind).toBe('habit:undo');
    expect(rev.pts_delta).toBe(-50);
    expect(ledger).toHaveLength(2);
    expect(balances(ledger)).toEqual({ pts: 0, earned: 0 });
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

  it('one number: a new row says the same twice, and takes back what an older one gave', () => {
    const ledger: LedgerDraft[] = [];
    apply(ledger, [walk]);
    expect(ledger[0]).toMatchObject({ xp_delta: 50, pts_delta: 50 });
    const old: LedgerDraft[] = [{ ...ledger[0], xp_delta: 100 }];
    apply(old, []);
    expect(balances(old)).toEqual({ pts: 0, earned: 0 });
  });
  it('spending never lowers what he earned, and Undo does', () => {
    const row = (kind: string, pts: number, xp = pts) => ({ kind, pts_delta: pts, xp_delta: xp });
    expect(balances([row('habit', 900), row('redeem', -400, 0), row('refund', 250, 0)])).toEqual({ pts: 750, earned: 900 });
    expect(balances([row('habit', 900), row('habit:undo', -900)])).toEqual({ pts: 0, earned: 0 });
  });
  it('his level is never lower than the XP he had', () => {
    const row = (kind: string, pts: number, xp: number) => ({ kind, pts_delta: pts, xp_delta: xp });
    // Badges gave points only, steps XP only, an hour gave it twice.
    expect(balances([row('step', 0, 700), row('habit', 300, 600), row('task', 40, 40)]).earned).toBe(1340);
    expect(balances([row('achievement', 2000, 0), row('habit', 300, 600)]).earned).toBe(2300);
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
