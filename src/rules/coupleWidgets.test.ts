import { describe, expect, it } from 'vitest';
import { coupleWidgets, movieStartMs } from './coupleWidgets';
import { seedRows } from './specialDays';
import seed from '../../seed/special-days.json';

const seeded = seedRows(seed as never).map((r, i) => ({ ...r, id: `s${i}` }));
const date = (d: string, extra = {}) => ({
  id: 'dd', kind: 'date_day' as const, group: null, date: d, month: null, day: null, since_year: null, repeat_yearly: false,
  title: 'Date day with {partner}', reminders: null, plan: [{ time: '11:00', title: 'Brunch' }, { time: '14:30', title: 'Movie' }], plan_final: false, ...extra,
});
const movie = (d: string, extra = {}) => ({
  id: 'mn', kind: 'movie_night' as const, group: null, date: d, month: null, day: null, since_year: null, repeat_yearly: false,
  title: 'Movie night with {partner}', reminders: null, time: '21:00', film: 'Past Lives', started_at: null, ...extra,
});
const ist = (s: string) => new Date(`${s}+05:30`);

describe('couple widgets', () => {
  it('days together counts from 17 May 2026', () => {
    expect(coupleWidgets(seeded, '2026-12-27', ist('2026-12-27T10:00:00'), 'Coony').together).toEqual({ n: 224, line: '224 days together' });
  });

  it('shows "Date day tomorrow" from 17:00 the evening before', () => {
    const days = [...seeded, date('2026-12-27')];
    expect(coupleWidgets(days, '2026-12-26', ist('2026-12-26T16:00:00'), 'Coony').date.title).not.toBe('Date day tomorrow');
    const w = coupleWidgets(days, '2026-12-26', ist('2026-12-26T18:00:00'), 'Coony').date;
    expect(w).toMatchObject({ title: 'Date day tomorrow', line: 'Finalise the plan', scene: 'sway', route: 'special/dd/plan' });
    const final = coupleWidgets([...seeded, date('2026-12-27', { plan_final: true })], '2026-12-26', ist('2026-12-26T18:00:00'), 'Coony').date;
    expect(final.line).toBe('Plan’s final. See you, Coony');
  });

  it('on the day shows the next stop', () => {
    const w = coupleWidgets([date('2026-12-27')], '2026-12-27', ist('2026-12-27T15:00:00'), 'Coony').date;
    expect(w).toMatchObject({ title: 'Date day with Coony', line: '2:30 pm · Movie', scene: 'highfive' });
  });

  it('otherwise the next couple day', () => {
    const w = coupleWidgets(seeded, '2026-12-22', ist('2026-12-22T10:00:00'), 'Coony').date;
    expect(w.scene).toBe('together');
    expect(w.title).toMatch(/official|met|Coony/);
  });

  it('counts down to tonight’s movie night, then shows it on', () => {
    const days = [movie('2026-12-30')];
    const before = coupleWidgets(days, '2026-12-30', ist('2026-12-30T18:00:00'), 'Coony').movie;
    expect(before).toMatchObject({ title: 'Movie night · Past Lives', line: 'With Coony at 9 pm', startsAt: movieStartMs('2026-12-30', '21:00') });
    const during = coupleWidgets(days, '2026-12-30', ist('2026-12-30T21:30:00'), 'Coony').movie;
    expect(during).toMatchObject({ line: 'On now with Coony', startsAt: null });
    const later = coupleWidgets(days, '2026-12-31', ist('2026-12-31T01:00:00'), 'Coony').movie;
    expect(later.line).toBe('None planned yet. Add one in Special days');
    const ahead = coupleWidgets(days, '2026-12-27', ist('2026-12-27T10:00:00'), 'Coony').movie;
    expect(ahead.line).toBe('In 3 days, 9 pm');
  });
});
