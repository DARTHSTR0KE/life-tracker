/** One row of the append-only ledger (without the client-generated id). */
export interface LedgerDraft {
  ts: string;
  kind: string;
  xp_delta: number;
  pts_delta: number;
  ref_type: string;
  ref_id: string;
  day: string;
  note: string | null;
}

export interface LedgerEntry extends LedgerDraft {
  id: string;
}

/** An award that should exist (once) for a given key. */
export interface AwardSlot {
  kind: string;
  refType: string;
  refId: string;
  day: string;
  xp: number;
  pts: number;
  note?: string;
}
