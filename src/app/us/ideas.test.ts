import { describe, expect, it } from 'vitest';
import { groupFor, noteWord } from '../../rules/partner';
import { namelessPlan, PARTNER } from '../../rules/planKinds';
import { ideasFrom, planWords } from './NotesPage';

const n = (id: string, text: string, category = 'notes') => ({ id, text, category, created_at: `2026-12-0${id}T10:00:00Z`, deleted_at: null }) as never;

describe('what comes of a note', () => {
  it('a wish becomes the words of a plan', () => {
    expect(planWords('Wants to see the new museum wing')).toBe('The new museum wing');
    expect(planWords('She loves the ferry')).toBe('The ferry');
    expect(planWords('Pottery class')).toBe('Pottery class');
    expect(planWords('Wants to')).not.toBe('');
  });
  it('sorts itself: something to eat, a place, a present', () => {
    const text = 'Filter coffee, no sugar';
    expect(noteWord({ category: groupFor(text), text } as never)).toBe('drinks');
    const i = ideasFrom([n('1', 'Wants to see the new museum wing'), n('2', 'Hates mushrooms', 'food'), n('3', 'A yellow raincoat', 'gifts'), n('4', 'Kayaking', 'ideas')]);
    expect(i.forDays).toHaveLength(2);
    expect(i.toEat).toHaveLength(0);
    expect(i.presents).toHaveLength(1);
    expect(i.about).toHaveLength(3);
  });
});

describe('no title has a name in it', () => {
  const plan = (title: string, with_name: string | null) => namelessPlan({ title, with_name }).title;
  it('drops "with …" when it is known who goes', () => {
    expect(plan('Movie with Coony', PARTNER)).toBe('Movie');
    expect(plan('Dinner with Vicky', 'Vicky')).toBe('Dinner');
  });
  it('leaves what he wrote when nobody is set', () => expect(plan('Call with the bank', null)).toBe('Call with the bank'));
});
