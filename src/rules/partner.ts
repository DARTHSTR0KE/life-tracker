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
  ideas: 'For a day out',
};

const DRINKS = /\b(coffee|filter|tea|chai|juice|wine|beer|cocktails?|smoothies?|water|soda|lassi|milk|drinks?|matcha|cola)\b/i;
const FOOD = /\b(eats?|food|coriander|spicy|sweet|chocolate|cakes?|pizza|sushi|ramen|noodles|momos?|biryani|dosa|cheese|mushrooms?|breakfast|lunch|dinner|dessert|ice cream|allergic|vegetarian|fish|chicken|paneer|fruit|mango|brunch|snacks?|bakery|curry|pasta|bread)\b/i;
const PLACES = /\b(museum|gallery|beach|cafe|café|restaurant|parks?|gardens?|fort|hills?|lake|island|city|zoo|aquarium|theatre|concert|wing|market|visit|travel|goes? to|go to|been to|wants? to see|exhibition|bookshop|library|temple|waterfall|trek)\b/i;
const PRESENT = /\b(presents?|gifts?|buy|needs? (a|an|new)|wants? (a|an|the|new)\b(?! to)|broken|broke|keeps? (cutting|breaking|falling|dying|stopping)|worn out|lost (her|his|their)|old .+ is|size)\b/i;

/** Where a new note goes by itself: something to buy is a present idea. */
export const groupFor = (text: string): PartnerGroup => (PRESENT.test(text) && !/\bwants? to\b/i.test(text) ? 'gifts' : 'notes');

const GROUP_WORD: Record<PartnerGroup, string> = { likes: 'likes', loves: 'loves', enjoys: 'enjoys', gifts: 'present ideas', notes: 'good to know', ideas: 'a day out' };
export type NoteWord = 'drinks' | 'food' | 'places' | (typeof GROUP_WORD)[PartnerGroup] | string;
/** The small word under a note: its group, or what it is about when he never said. */
export function noteWord(n: { category: string; text: string }): NoteWord {
  if (n.category === 'gifts' || n.category === 'ideas') return GROUP_WORD[n.category];
  if (PLACES.test(n.text)) return 'places';
  if (DRINKS.test(n.text)) return 'drinks';
  if (FOOD.test(n.text)) return 'food';
  return GROUP_WORD[isPartnerGroup(n.category) ? n.category : 'notes'];
}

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
