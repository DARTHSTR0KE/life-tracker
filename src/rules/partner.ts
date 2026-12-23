/**
 * Notes about your partner (Phase 4b): what they like, love and enjoy, gift ideas, and free
 * notes. The name comes from Settings (default "Coony").
 */

export const PARTNER_GROUPS = ['likes', 'loves', 'enjoys', 'gifts', 'notes', 'ideas'] as const;
export type PartnerGroup = (typeof PARTNER_GROUPS)[number];

export const DEFAULT_PARTNER_NAME = 'Coony';

/** Group headings, in screen order. */
export const PARTNER_GROUP_LABELS: Record<PartnerGroup, string> = {
  likes: 'Likes',
  loves: 'Loves',
  enjoys: 'Enjoys',
  gifts: 'Gift ideas',
  notes: 'Notes',
  ideas: 'Ideas for a day',
};

export function isPartnerGroup(x: unknown): x is PartnerGroup {
  return typeof x === 'string' && (PARTNER_GROUPS as readonly string[]).includes(x);
}

/** The name to show: the one in Settings, or Coony when it's blank. */
export function partnerName(setting: string | null | undefined): string {
  const t = (setting ?? '').replace(/\s+/g, ' ').trim();
  return t || DEFAULT_PARTNER_NAME;
}

export interface PartnerNoteLike {
  id: string;
  category: string;
  text: string;
  created_at: string;
  deleted_at?: string | null;
}

/**
 * Live notes by group, every group present (possibly empty), newest first inside a group.
 * Notes with an unknown group (from a newer app version) land in free notes.
 */
export function groupPartnerNotes<T extends PartnerNoteLike>(notes: readonly T[]): Record<PartnerGroup, T[]> {
  const out = Object.fromEntries(PARTNER_GROUPS.map((g) => [g, [] as T[]])) as Record<PartnerGroup, T[]>;
  for (const n of notes) {
    if (n.deleted_at) continue;
    out[isPartnerGroup(n.category) ? n.category : 'notes'].push(n);
  }
  for (const g of PARTNER_GROUPS) out[g].sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id));
  return out;
}
