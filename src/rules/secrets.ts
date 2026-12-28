// The little secrets: five in each world, worked out from the date, the time and what you did.
// Found by tapping (or holding) them. They give no points and nothing ever needs them.
import type { ThemeId } from '../theme/vocabulary';

export interface SecretInfo {
  code: string;
  theme: ThemeId;
  name: string;
  /** On Me, once found. */
  done: string;
  /** Said when you find it. */
  found: string;
  /** Shown on Me before it is found: a nudge, not an instruction. */
  hint: string;
}

export const SECRETS: readonly SecretInfo[] = [
  { code: 'painted_egg', theme: 'vice', name: 'The painted egg', done: 'Found the painted egg', found: 'All the way up there, and you saw it.', hint: 'Look up at sunset' },
  { code: 'two_am_visitor', theme: 'vice', name: 'Two in the morning', done: 'Met the visitor at two', found: 'It only comes at 2 am. So do you, it seems.', hint: 'Something for night owls' },
  { code: 'jet_ski_dog', theme: 'vice', name: 'Dog on a jet ski', done: 'Saw the dog on a jet ski', found: 'Work done by six. The dog approves.', hint: 'Finish early and watch the bay' },
  { code: 'secret_station', theme: 'vice', name: 'Secret station', done: 'Found the secret station', found: 'You found the station nobody lists.', hint: 'Hold on to the car' },
  { code: 'alligator_hat', theme: 'vice', name: 'The alligator’s hat', done: 'Tipped the alligator’s hat', found: 'A new hat every week.', hint: 'Someone on the beach has style' },
  { code: 'thread_spider', theme: 'skyline', name: 'Spider on a thread', done: 'Met the spider on the thread', found: 'It waved.', hint: 'Stay still for a bit' },
  { code: 'upside_down', theme: 'skyline', name: 'Upside down', done: 'Caught him upside down', found: 'On the last day, and still done.', hint: 'Finish something on its last day' },
  { code: 'photo_of_the_day', theme: 'skyline', name: 'Photo of the day', done: 'Got the photo of the day', found: 'A new best. It goes on his wall.', hint: 'He keeps a photo of your best days' },
  { code: 'ledge_pizza', theme: 'skyline', name: 'Pizza on the ledge', done: 'Found pizza on the ledge', found: 'Still warm. Have you had lunch?', hint: 'Around lunch, on the ledge' },
  { code: 'two_of_them', theme: 'skyline', name: 'Two of them', done: 'Saw the two of them', found: 'There they go.', hint: 'On date days, behind the towers' },
  { code: 'briefcase', theme: 'firstlight', name: 'The briefcase', done: 'Opened the briefcase', found: 'Inside: one treat of your choice, today.', hint: 'Once a week, somewhere new' },
  { code: 'scan_mode', theme: 'firstlight', name: 'Scan mode', done: 'Tried scan mode', found: 'Only what matters.', hint: 'Hold the watch' },
  { code: 'laser_hallway', theme: 'firstlight', name: 'Laser hallway', done: 'Made it past the lasers', found: 'He made it under.', hint: 'While something loads' },
  { code: 'dressed_up', theme: 'firstlight', name: 'Dressed up', done: 'Saw him dressed up', found: 'After eight, the tie comes loose.', hint: 'See him after eight' },
  { code: 'getaway_car', theme: 'firstlight', name: 'The getaway car', done: 'Found the getaway car', found: 'Hardest thing first. Your car is here.', hint: 'Start with what matters' },
];
/** The one about the two of them is not there while only his own things show. */
export const secretsShown = (onlyMine: boolean): readonly SecretInfo[] => (onlyMine ? SECRETS.filter((s) => s.code !== 'two_of_them') : SECRETS);
export const secretInfo = (code: string): SecretInfo | undefined => SECRETS.find((s) => s.code === code);
/** How many of the known ones are found (codes from a newer version are left out). */
export const secretsFound = (codes: Iterable<string>, of: readonly SecretInfo[] = SECRETS): number => [...codes].filter((c) => of.some((s) => s.code === c)).length;

/** The same small number for the same text, always. */
export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  return (Math.imul(h, 2246822519) >>> 0) % 100_003;
}

export interface SecretFacts {
  theme: ThemeId;
  /** The day ('YYYY-MM-DD') and the Monday its week starts on. */
  day: string;
  weekStart: string;
  /** Minutes after midnight, India time. */
  clockMin: number;
  /** Everything for today was finished, and the last one before 18:00. */
  clearedBySix: boolean;
  /** Something was finished on its due day in the last few minutes. */
  doneOnLastDay: boolean;
  /** The day streak is the best ever today (3 days or more). */
  bestToday: boolean;
  dateDay: boolean;
  /** The first task finished today came from "Do first". */
  hardestFirst: boolean;
}

const between = (t: number, from: number, to: number) => t >= from * 60 && t < to * 60;

/** The secrets that are out in the scene now. The spider is left to the screen: it drops when you pause. */
export function secretsOut(f: SecretFacts): Set<string> {
  const out = new Set<string>();
  const add = (code: string, when: boolean) => when && out.add(code);
  if (f.theme === 'vice') {
    add('painted_egg', between(f.clockMin, 17, 19.5));
    add('two_am_visitor', between(f.clockMin, 2, 4));
    add('jet_ski_dog', f.clearedBySix && f.clockMin < 21 * 60);
    add('alligator_hat', true);
  } else if (f.theme === 'skyline') {
    add('upside_down', f.doneOnLastDay);
    add('photo_of_the_day', f.bestToday);
    add('ledge_pizza', between(f.clockMin, 11.5, 13));
    add('two_of_them', f.dateDay);
  } else {
    add('briefcase', briefcaseDay(f.weekStart) === f.day);
    add('dressed_up', f.clockMin >= 20 * 60);
    add('getaway_car', f.hardestFirst);
  }
  return out;
}

// One find a month (docs/FEATURE-ROUND-4.md § 16): the same in all three worlds, no points, never announced.
const NAMES = ['The kite', 'The balloon', 'The colours', 'The mango', 'The ice gola', 'The umbrella', 'The paper boat', 'The spinning top', 'The modak', 'The marigold', 'The diya', 'The star lantern'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export interface Find {
  /** `find-01` to `find-12`: the month. */
  code: string;
  name: string;
  month: string;
}
export const FINDS: readonly Find[] = NAMES.map((name, i) => ({ code: `find-${String(i + 1).padStart(2, '0')}`, name, month: MONTHS[i] }));
export const findOf = (code: string): Find | undefined => FINDS.find((f) => f.code === code);
export const findOfDay = (day: string): string => `find-${day.slice(5, 7)}`;

/** The one day of the week the briefcase turns up. */
export function briefcaseDay(weekStart: string): string {
  const d = new Date(`${weekStart}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + (hash(`case ${weekStart}`) % 7));
  return d.toISOString().slice(0, 10);
}
const weekNo = (weekStart: string): number => Math.round(Date.parse(`${weekStart}T00:00:00Z`) / (7 * 86_400_000));
/** Which of a picture's `n` places the find of the month has this week: the next one each week, not the same one in all pictures; null where there is no other for the briefcase. */
export const findPlace = (weekStart: string, n: number, picture = ''): number | null => (n < 2 ? null : (weekNo(weekStart) + hash(picture)) % n);
/** Which one the briefcase has: never the same as the find. */
export const briefcasePlace = (weekStart: string, n: number, picture = ''): number => (n < 2 ? 0 : (findPlace(weekStart, n, picture)! + 1 + (hash(`spot ${weekStart}`) % (n - 1))) % n);
/** A different hat from last week's, always. */
export const hatOfWeek = (weekStart: string): number => weekNo(weekStart) % 5;
