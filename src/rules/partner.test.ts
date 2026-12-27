import { describe, expect, it } from 'vitest';
import { isPartnerGroup, PARTNER_GROUPS, partnerName } from './partner';

describe('partnerName', () => {
  it('defaults to Coony', () => {
    expect(partnerName(undefined)).toBe('Coony');
    expect(partnerName('   ')).toBe('Coony');
  });
  it('uses the name from Settings, tidied', () => {
    expect(partnerName('  Mia  ')).toBe('Mia');
  });
});

describe('the groups of notes', () => {
  it('has every group in order: Likes, Loves, Enjoys, Gift ideas, Notes, Ideas for a day', () => {
    expect(PARTNER_GROUPS).toEqual(['likes', 'loves', 'enjoys', 'gifts', 'notes', 'ideas']);
  });

  it('isPartnerGroup', () => {
    expect(isPartnerGroup('loves')).toBe(true);
    expect(isPartnerGroup('hates')).toBe(false);
  });
});
