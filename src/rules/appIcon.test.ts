import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import art from './appIconArt.json';
import { ALL_ICONS, DEFAULT_APP_ICON, festivalOn, iconFor, iconPlan, withIconDefaults, type AppIconSettings, type IconInput } from './appIcon';

const DRAWN = 'design/round-3/icons';
const RES = 'android/app/src/main/res';
const at = (over: Omit<Partial<IconInput>, 'settings'> & { settings?: Partial<AppIconSettings> } = {}): IconInput => ({
  now: '2026-12-18T05:30:00Z', // 11:00 IST
  day: '2026-12-18',
  theme: 'skyline',
  streak: 12,
  ...over,
  settings: { ...DEFAULT_APP_ICON, ...over.settings },
});
const start = (d: string) => Date.parse(`${d}T00:00:00+05:30`);

describe('app icon ids', () => {
  it('has the 27 icons drawn in design/round-3/icons, both layers copied as they are', () => {
    expect(ALL_ICONS).toHaveLength(27);
    for (const id of ALL_ICONS)
      for (const [end, layer] of [['bg', 'background'], ['fg', 'foreground']])
        expect(readFileSync(`${RES}/drawable-nodpi/appicon_${id.replace('-', '_')}_${end}.webp`).equals(readFileSync(`${DRAWN}/phone/${layer}-${id}.webp`)), `${layer} ${id}`).toBe(true);
  });
});

describe('the pictures', () => {
  it('are drawn from the current ones (npm run icons:art)', () => {
    expect(Object.keys(art)).toHaveLength(27 * 2 + 3);
    for (const [f, hash] of Object.entries(art)) expect(createHash('sha256').update(readFileSync(`${DRAWN}/${f}`)).digest('hex').slice(0, 16), f).toBe(hash);
  });
  const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
  const aliases = [...manifest.matchAll(/<activity-alias\s+android:name="\.icon\.(\w+)"[\s\S]*?android:icon="@mipmap\/(\w+)"[\s\S]*?android:enabled="(\w+)"/g)].map(([, name, icon, on]) => ({ name, icon, on: on === 'true' }));
  it('leave exactly one icon after an install, the one older versions had on', () => {
    expect(aliases.filter((a) => a.on)).toEqual([{ name: 'RingVice', icon: 'appicon_vice', on: true }]);
  });
  it('keep every launcher name an older version used, so no phone is left without an icon', () => {
    const styles = ['Ring', 'Companion', 'Monogram', 'Date', 'Couple', 'Movie', 'Bday', 'Friend', 'Anniv', 'Streak', 'Diwali', 'Holi', 'Xmas'];
    const old = ['Vice', 'Firstlight', 'Skyline', 'Frontier'].flatMap((t) => [...styles.map((x) => x + t), ...[2027, 2028, 2029, 2030, 2031].map((y) => `Newyear${t}${y}`)]);
    expect(old).toHaveLength(72);
    const names = aliases.map((a) => a.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toEqual(expect.arrayContaining(old));
    for (const a of aliases) expect(existsSync(`${RES}/mipmap-anydpi-v26/${a.icon}.xml`), a.icon).toBe(true);
  });
});

describe('choosing', () => {
  it('follows the theme on an ordinary day', () => {
    expect(iconFor(at())).toBe('skyline');
    expect(iconFor(at({ theme: 'firstlight' }))).toBe('firstlight');
  });

  it('stays Vice Nights when it does not follow the theme', () => {
    expect(iconFor(at({ settings: { followTheme: false } }))).toBe('vice');
    expect(iconFor(at({ special: { dateDay: true }, settings: { followTheme: false } }))).toBe('vice-date');
  });

  it('keeps the everyday icon when special days are off', () => {
    expect(iconFor(at({ special: { dateDay: true }, settings: { specialDays: false } }))).toBe('skyline');
  });
});

describe('special days', () => {
  it('movie night shows from 17:00 India time', () => {
    expect(iconFor(at({ special: { movieNight: true }, now: '2026-12-18T11:29:00Z' }))).toBe('skyline'); // 16:59
    expect(iconFor(at({ special: { movieNight: true }, now: '2026-12-18T11:30:00Z' }))).toBe('skyline-movie'); // 17:00
  });

  it('birthdays, anniversaries and streak milestones', () => {
    expect(iconFor(at({ special: { partnerBirthday: true } }))).toBe('skyline-birthday');
    expect(iconFor(at({ special: { friendBirthday: true } }))).toBe('skyline-birthday');
    expect(iconFor(at({ day: '2027-05-17' }))).toBe('skyline-date');
    expect(iconFor(at({ day: '2027-10-18' }))).toBe('skyline-date');
    for (const n of [100, 200, 365]) expect(iconFor(at({ streak: n }))).toBe('skyline-milestone');
    expect(iconFor(at({ streak: 101 }))).toBe('skyline');
  });

  it('"Only my own things": a date day, a film for two and an anniversary look like any other day', () => {
    const day = { day: '2027-05-17', now: '2027-05-17T14:00:00Z', special: { dateDay: true, movieNight: true, partnerBirthday: true }, onlyMine: true };
    expect(iconFor(at(day))).toBe('skyline');
    expect(iconPlan(at({ ...day, specialTomorrow: { dateDay: true } }), start).map((e) => e.id)).toEqual(['skyline', 'skyline']);
    expect(iconFor(at({ special: { friendBirthday: true }, onlyMine: true }))).toBe('skyline-birthday');
  });

  it('festivals: Christmas 24–25 Dec, New Year 31 Dec–1 Jan, Diwali and Holi from the table', () => {
    const on: [string, string | null][] = [
      ['2026-12-23', null], ['2026-12-24', 'christmas'], ['2026-12-25', 'christmas'], ['2026-12-26', null],
      ['2026-12-31', 'newyear'], ['2027-01-01', 'newyear'], ['2027-01-02', null],
      ['2026-11-08', 'diwali'], ['2027-10-29', 'diwali'], ['2029-11-05', 'diwali'],
      ['2027-03-21', null], ['2027-03-22', 'holi'], ['2027-03-23', 'holi'], ['2028-03-12', null],
    ];
    for (const [d, f] of on) expect(festivalOn(d), d).toBe(f);
    expect(iconFor(at({ day: '2026-12-25' }))).toBe('skyline-christmas');
    expect(iconFor(at({ day: '2026-12-26' }))).toBe('skyline');
  });

  it('when several match: date, movie, birthdays, anniversary, milestone, festival', () => {
    const all = { dateDay: true, movieNight: true, partnerBirthday: true, friendBirthday: true };
    const evening = '2027-05-17T14:00:00Z';
    const base = { day: '2027-05-17', now: evening, streak: 100 };
    expect(iconFor(at({ ...base, special: all }))).toBe('skyline-date');
    expect(iconFor(at({ ...base, special: { ...all, dateDay: false } }))).toBe('skyline-movie');
    expect(iconFor(at({ ...base, special: { partnerBirthday: true } }))).toBe('skyline-birthday');
    expect(iconFor(at(base))).toBe('skyline-date'); // the anniversary
    expect(iconFor(at({ day: '2026-12-25', streak: 100 }))).toBe('skyline-milestone');
  });
});

describe('settings', () => {
  it('is on for both by default, and drops the old picker’s settings', () => {
    expect(withIconDefaults(undefined)).toEqual({ followTheme: true, specialDays: true });
    expect(withIconDefaults({ mode: 'fixed', fixed: 'ring-frontier', mix: [], festivals: ['xmas'], occasions: true })).toEqual({ followTheme: true, specialDays: true });
    expect(withIconDefaults({ occasions: false })).toEqual({ followTheme: true, specialDays: false });
    expect(withIconDefaults({ followTheme: false, specialDays: false })).toEqual({ followTheme: false, specialDays: false });
    expect(withIconDefaults('x')).toEqual(DEFAULT_APP_ICON);
  });
});

describe('the plan handed to Android', () => {
  it('is today’s icon now and tomorrow’s from midnight', () => {
    expect(iconPlan(at(), start)).toEqual([
      { fromMs: 0, id: 'skyline' },
      { fromMs: start('2026-12-19'), id: 'skyline' },
    ]);
  });

  it('adds movie night at 17:00, then back to everyday tomorrow', () => {
    const plan = iconPlan(at({ special: { movieNight: true } }), start);
    expect(plan.map((e) => e.id)).toEqual(['skyline', 'skyline-movie', 'skyline']);
    expect(plan[1].fromMs).toBe(start('2026-12-18') + 17 * 3_600_000);
  });

  it('switches to tomorrow’s date day at the start of the day', () => {
    const plan = iconPlan(at({ specialTomorrow: { dateDay: true } }), start);
    expect(plan.map((e) => e.id)).toEqual(['skyline', 'skyline-date']);
  });
});
