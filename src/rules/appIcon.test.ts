import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addDays } from './day';
import {
  APP_ICON_SWITCHING,
  appIconNow,
  ALL_ICONS,
  DEFAULT_APP_ICON,
  DEFAULT_ICON,
  EVERYDAY_ICONS,
  dailyIcon,
  iconPlan,
  iconAsset,
  newYearOf,
  ALL_ASSETS,
  festivalOn,
  iconFor,
  isOccasionIcon,
  withIconDefaults,
  type AppIconSettings,
  type IconInput,
} from './appIcon';

const at = (over: Omit<Partial<IconInput>, 'settings'> & { settings?: Partial<AppIconSettings> } = {}): IconInput => ({
  now: '2026-12-18T05:30:00Z', // 11:00 IST
  day: '2026-12-18',
  theme: 'skyline',
  streak: 12,
  ...over,
  settings: { ...DEFAULT_APP_ICON, ...over.settings },
});

describe('app icon ids', () => {
  it('has every icon drawn in design/app-icons/svg (14 styles × 4 themes) plus the monochrome layer', () => {
    expect(ALL_ICONS).toHaveLength(56);
    for (const id of ALL_ICONS) expect(existsSync(`design/app-icons/svg/${id}.svg`), id).toBe(true);
    expect(existsSync('design/app-icons/svg/monochrome.svg')).toBe(true);
    expect(EVERYDAY_ICONS).toHaveLength(12);
  });
});

describe('choosing', () => {
  it('follows the theme by default with the ring', () => {
    expect(iconFor(at())).toBe('ring-skyline');
    expect(iconFor(at({ theme: 'frontier', settings: { style: 'companion' } }))).toBe('companion-frontier');
  });

  it('keeps one icon when picked, whatever the theme', () => {
    expect(iconFor(at({ settings: { mode: 'fixed', fixed: 'monogram-vice' } }))).toBe('monogram-vice');
  });

  it('surprise me daily picks from the ticked mix, the same answer for the same day', () => {
    const mix = ['ring-vice', 'companion-skyline', 'monogram-frontier'] as const;
    const s = { mode: 'daily' as const, mix: [...mix] };
    const pick = iconFor(at({ settings: s }));
    expect(mix).toContain(pick);
    expect(iconFor(at({ settings: s }))).toBe(pick);
  });

  it('never shows the same icon two days running, over a whole year', () => {
    for (const mix of [['ring-vice', 'ring-skyline'], EVERYDAY_ICONS] as const) {
      let day = '2026-01-01';
      let prev = dailyIcon(addDays(day, -1), mix);
      const seen = new Set<string>();
      for (let i = 0; i < 366; i++) {
        const pick = dailyIcon(day, mix);
        expect(pick, day).not.toBe(prev);
        seen.add(pick);
        prev = pick;
        day = addDays(day, 1);
      }
      expect(seen.size).toBe(mix.length);
    }
  });

  it('an empty mix falls back to the default; a mix of one keeps it', () => {
    expect(dailyIcon('2026-12-18', [])).toBe(DEFAULT_ICON);
    expect(dailyIcon('2026-12-18', ['holi-vice'])).toBe('holi-vice');
  });
});

describe('occasions', () => {
  it('a date day wins over the daily or picked icon, as couple or just the heart', () => {
    expect(iconFor(at({ special: { dateDay: true } }))).toBe('couple-skyline');
    expect(iconFor(at({ special: { dateDay: true }, settings: { dateIcon: 'date' } }))).toBe('date-skyline');
    expect(iconFor(at({ special: { dateDay: true }, settings: { mode: 'daily' } }))).toBe('couple-skyline');
  });

  it('a kept icon keeps its own theme for occasions', () => {
    expect(iconFor(at({ special: { dateDay: true }, settings: { mode: 'fixed', fixed: 'monogram-firstlight' } }))).toBe('couple-firstlight');
  });

  it('movie night shows from 17:00 India time', () => {
    expect(iconFor(at({ special: { movieNight: true }, now: '2026-12-18T11:29:00Z' }))).toBe('ring-skyline'); // 16:59
    expect(iconFor(at({ special: { movieNight: true }, now: '2026-12-18T11:30:00Z' }))).toBe('movie-skyline'); // 17:00
  });

  it('birthdays, anniversaries and streak milestones', () => {
    expect(iconFor(at({ special: { partnerBirthday: true } }))).toBe('bday-skyline');
    expect(iconFor(at({ special: { friendBirthday: true } }))).toBe('friend-skyline');
    expect(iconFor(at({ day: '2027-05-17' }))).toBe('anniv-skyline');
    expect(iconFor(at({ day: '2027-10-18' }))).toBe('anniv-skyline');
    for (const n of [100, 200, 365]) expect(iconFor(at({ streak: n }))).toBe('streak-skyline');
    expect(iconFor(at({ streak: 101 }))).toBe('ring-skyline');
  });

  it('festivals show only when ticked', () => {
    expect(iconFor(at({ day: '2026-12-25' }))).toBe('ring-skyline');
    expect(iconFor(at({ day: '2026-12-25', settings: { festivals: ['xmas'] } }))).toBe('xmas-skyline');
    expect(iconFor(at({ day: '2026-11-08', settings: { festivals: ['diwali'] } }))).toBe('diwali-skyline');
    expect(iconFor(at({ day: '2027-03-22', settings: { festivals: ['holi'] } }))).toBe('holi-skyline');
    expect(iconFor(at({ day: '2027-03-23', settings: { festivals: ['holi'] } }))).toBe('holi-skyline');
    expect(festivalOn('2027-03-21')).toBeNull();
  });

  it('festival dates: Christmas 24–25 Dec, New Year 31 Dec–1 Jan, Diwali and Holi from the table', () => {
    expect(festivalOn('2026-12-24')).toBe('xmas');
    expect(festivalOn('2026-12-26')).toBeNull();
    expect(festivalOn('2026-12-31')).toBe('newyear');
    expect(festivalOn('2027-01-01')).toBe('newyear');
    expect(festivalOn('2027-01-02')).toBeNull();
    expect(festivalOn('2027-10-29')).toBe('diwali');
  });

  it('the next day goes back to the everyday icon', () => {
    expect(iconFor(at({ day: '2026-12-26', settings: { festivals: ['xmas'] } }))).toBe('ring-skyline');
  });

  it('turning occasion icons off keeps the everyday icon', () => {
    expect(iconFor(at({ special: { dateDay: true }, settings: { occasions: false } }))).toBe('ring-skyline');
  });

  it('knows which icons are occasions', () => {
    expect(isOccasionIcon('movie-vice')).toBe(true);
    expect(isOccasionIcon('companion-vice')).toBe(false);
  });
});

describe('settings', () => {
  it('fills defaults and drops unknown icons from synced settings', () => {
    expect(withIconDefaults(undefined)).toEqual(DEFAULT_APP_ICON);
    const s = withIconDefaults({ fixed: 'nope' as never, mix: ['ring-vice', 'x' as never], festivals: ['xmas', 'eid' as never] });
    expect(s.fixed).toBe(DEFAULT_ICON);
    expect(s.mix).toEqual(['ring-vice']);
    expect(s.festivals).toEqual(['xmas']);
    expect(DEFAULT_APP_ICON).toMatchObject({ mode: 'theme', occasions: true, festivals: [] });
  });
});

describe('the plan handed to Android', () => {
  const start = (d: string) => Date.parse(`${d}T00:00:00+05:30`);
  it('is today’s icon now and tomorrow’s from midnight', () => {
    const plan = iconPlan(at({ settings: { mode: 'daily' } }), start);
    expect(plan).toHaveLength(2);
    expect(plan[0]).toEqual({ fromMs: 0, id: dailyIcon('2026-12-18', EVERYDAY_ICONS) });
    expect(plan[1]).toEqual({ fromMs: start('2026-12-19'), id: dailyIcon('2026-12-19', EVERYDAY_ICONS) });
  });

  it('adds movie night at 17:00, then back to everyday tomorrow', () => {
    const plan = iconPlan(at({ special: { movieNight: true } }), start);
    expect(plan.map((e) => e.id)).toEqual(['ring-skyline', 'movie-skyline', 'ring-skyline']);
    expect(plan[1].fromMs).toBe(start('2026-12-18') + 17 * 3_600_000);
  });

  it('Christmas Eve plans Christmas Day for tomorrow', () => {
    const plan = iconPlan(at({ day: '2026-12-24', settings: { festivals: ['xmas'] } }), start);
    expect(plan.map((e) => e.id)).toEqual(['xmas-skyline', 'xmas-skyline']);
  });
});

describe('festival fixes (Dec 2026)', () => {
  it('Diwali 2029 is 5 November', () => {
    expect(festivalOn('2029-11-05')).toBe('diwali');
  });

  it('Holi shows on both Holika Dahan and Rangwali Holi', () => {
    for (const d of ['2028-03-10', '2028-03-11', '2029-02-28', '2029-03-01', '2030-03-19', '2030-03-20']) expect(festivalOn(d), d).toBe('holi');
    expect(festivalOn('2028-03-12')).toBeNull();
  });

  it('the New Year icon shows the year it welcomes', () => {
    expect(newYearOf('2027-12-31')).toBe(2028);
    expect(newYearOf('2028-01-01')).toBe(2028);
    expect(iconAsset('newyear-vice', '2027-12-31')).toBe('newyear-vice-2028');
    expect(iconAsset('newyear-vice', '2028-01-01')).toBe('newyear-vice-2028');
    expect(iconAsset('ring-vice', '2028-01-01')).toBe('ring-vice');
    // The picker previews the coming New Year.
    expect(iconAsset('newyear-vice', '2026-12-22', true)).toBe('newyear-vice-2027');
    expect(iconAsset('newyear-vice', '2027-06-01', true)).toBe('newyear-vice-2028');
    expect(ALL_ASSETS).toContain('newyear-frontier-2031');
    expect(ALL_ASSETS).not.toContain('newyear-frontier');
  });

  it('skips New Year once the drawn years run out', () => {
    expect(festivalOn('2031-01-01')).toBe('newyear');
    expect(festivalOn('2031-12-31')).toBeNull();
  });

  it('hands Android the per-year picture', () => {
    const start = (d: string) => Date.parse(`${d}T00:00:00+05:30`);
    const plan = iconPlan(at({ day: '2027-12-31', settings: { festivals: ['newyear'] } }), start);
    expect(plan.map((e) => e.id)).toEqual(['newyear-skyline-2028', 'newyear-skyline-2028']);
  });
});

describe('special days in the plan', () => {
  it('switches to tomorrow’s date-day icon at the start of the day', () => {
    const settings = withIconDefaults(undefined);
    const plan = iconPlan(
      { now: '2026-12-26T10:00:00+05:30', day: '2026-12-26', theme: 'vice', settings, streak: 3, special: {}, specialTomorrow: { dateDay: true } },
      (d) => new Date(`${d}T00:00:00+05:30`).getTime(),
    );
    expect(plan.at(-1)!.id).toBe('couple-vice');
    expect(plan[0].id).not.toBe('couple-vice');
  });
});

describe('one fixed icon for now', () => {
  it('shows the Vice Nights everyday ring whatever the theme, setting or special day', () => {
    expect(APP_ICON_SWITCHING).toBe(false);
    expect(appIconNow(at())).toBe('ring-vice');
    expect(appIconNow(at({ theme: 'frontier', settings: { style: 'companion' } }))).toBe('ring-vice');
    expect(appIconNow(at({ special: { dateDay: true, movieNight: true } }))).toBe('ring-vice');
  });
});
