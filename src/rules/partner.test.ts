import { describe, expect, it } from 'vitest';
import { groupPartnerNotes, isPartnerGroup, PARTNER_GROUPS, partnerName } from './partner';

describe('partnerName', () => {
  it('defaults to Coony', () => {
    expect(partnerName(undefined)).toBe('Coony');
    expect(partnerName('   ')).toBe('Coony');
  });
  it('uses the name from Settings, tidied', () => {
    expect(partnerName('  Mia  ')).toBe('Mia');
  });
});

describe('groupPartnerNotes', () => {
  const n = (id: string, category: string, created_at: string, deleted_at: string | null = null) => ({ id, category, text: id, created_at, deleted_at });

  it('has every group in order: Likes, Loves, Enjoys, Gift ideas, Notes, Ideas for a day', () => {
    expect(PARTNER_GROUPS).toEqual(['likes', 'loves', 'enjoys', 'gifts', 'notes', 'ideas']);
    const g = groupPartnerNotes([]);
    expect(Object.keys(g)).toEqual([...PARTNER_GROUPS]);
    expect(g.gifts).toEqual([]);
  });

  it('newest first, deleted left out, unknown groups go to free notes', () => {
    const g = groupPartnerNotes([
      n('a', 'likes', '2026-12-01T00:00:00Z'),
      n('b', 'likes', '2026-12-02T00:00:00Z'),
      n('c', 'likes', '2026-12-03T00:00:00Z', '2026-12-04T00:00:00Z'),
      n('d', 'wishes', '2026-12-01T00:00:00Z'),
      n('e', 'gifts', '2026-12-01T00:00:00Z'),
    ]);
    expect(g.likes.map((x) => x.id)).toEqual(['b', 'a']);
    expect(g.notes.map((x) => x.id)).toEqual(['d']);
    expect(g.gifts.map((x) => x.id)).toEqual(['e']);
  });

  it('isPartnerGroup', () => {
    expect(isPartnerGroup('loves')).toBe(true);
    expect(isPartnerGroup('hates')).toBe(false);
  });
});
