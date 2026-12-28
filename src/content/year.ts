// What the yearly wrap says (docs/FEATURE-YEARLY-WRAP.md § 3): fixed sentences, chosen by the numbers.
// Low numbers are said plainly, and nothing here puts him down.
import { cap1 } from './mentor';
import { dayMonth, DAYS } from '../rules/slipWeeks';
import type { Picture } from '../rules/scene';
import { SLIP_REASONS, type SlipReason } from '../rules/slips';
import { cardsOf, kmOf, litDays, nameOf, walkTo, type BigDay, type WrapCard, type Year } from '../rules/year';
import { ideaOf, titleOf } from '../rules/tries';
import { count, spelled } from '../rules/words';
import type { ThemeId } from '../theme/vocabulary';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WORLDS: Record<ThemeId, string> = { vice: 'Vice Nights', skyline: 'Skyline', firstlight: 'First Light' };
const num = (n: number) => n.toLocaleString('en-IN');
const and = (words: readonly string[]) => (words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);
const low1 = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
/** With one or two in front there is something to say; with more they are just equal. */
const few = (of: readonly string[], one: (a: string) => string, two: (ab: string) => string): string => (of.length === 1 ? one(of[0]) : of.length === 2 ? two(and(of)) : '');

/** "2.9 million", "840,000" */
export const stepWords = (n: number): string => (n >= 1e6 ? `${(Math.round(n / 1e5) / 10).toLocaleString('en-IN')} million` : num(Math.round(n / 1000) * 1000));
/** "three and a half times", "twice"; once needs no words. */
export function timesWords(t: number): string {
  if (t === 2) return 'twice';
  const whole = low1(spelled(Math.floor(t)));
  return `${whole}${t % 1 ? ' and a half' : ''} times`;
}
export function plankWords(s: number): string {
  if (s < 60) return count(s, 'second');
  const [m, r] = [Math.floor(s / 60), s % 60];
  return `${count(m, 'minute')}${r ? ` ${r}` : ''}`;
}
const clock = (h: number) => (h % 24 === 0 ? 'midnight' : h === 12 ? 'noon' : low1(spelled(h % 12)));
/** "between eleven and midnight", "between three and four in the afternoon" */
export function hourWords(h: number): string {
  const after = h === 23 || h === 11 || h === 0 || h === 12 ? '' : h < 5 ? ' at night' : h < 12 ? ' in the morning' : h < 17 ? ' in the afternoon' : h < 21 ? ' in the evening' : ' at night';
  return `between ${clock(h)} and ${clock(h + 1)}${after}`;
}
const LONG = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
export const longDay = (day: string): string => LONG.format(new Date(`${day}T12:00:00Z`)).replace(',', '');

/** What he began, for "You started … in June." */
const BEGAN: Record<string, string> = {
  cut: 'cutting big things into steps',
  big_early: 'doing the big one before lunch',
  two_big: 'planning two big things a day',
  first_step: 'giving everything a first step',
  two_min: 'starting with two minutes',
  ask_who: 'asking someone first',
  more_room: 'leaving more room',
  own_hour: 'keeping an hour for yourself',
  after_event: 'taking a break after meetings',
  third: 'adding a third to every guess',
  one_only: 'doing one thing at a time',
  good_enough: 'stopping at good enough',
  three_out: 'putting three things on the lock screen',
  ask_twice: 'being asked twice more',
  give_time: 'giving things a time',
  ten_first: 'starting with ten minutes',
  dull_first: 'doing the dull one first',
  treat: 'taking a treat after it',
};
const HELPED: Record<string, string> = { cut: 'smaller steps' };

/** The four pictures on strings: what each kind of day is called. */
export const KINDS: Partial<Record<Picture, string>> = {
  cinema_2: 'Cinema', ferry_2: 'The sea', dinner: 'Dinner', bike_2: 'On the bike', show_2: 'Live music', comic_2: 'Comic con', flight_2: 'Flying', train_2: 'By train', bus_2: 'By bus', car_2: 'On the road',
  wedding_2: 'Weddings', date: 'Out and about', gym: 'Gym', movie: 'Movie nights', apart: 'Each at home',
};

const NAMES: Record<ReturnType<typeof nameOf>, { name: string; why: (y: Year) => string }> = {
  back: { name: 'The one who comes back', why: (y) => `For the ${y.back} times.` },
  walker: { name: 'The walker', why: (y) => `For ${stepWords(y.steps)} steps.` },
  books: { name: 'The one with the books', why: (y) => `For all ${y.books.n} of them.` },
  out: { name: 'Out and about', why: (y) => `For ${y.out.days} days out together.` },
  finisher: { name: 'The finisher', why: (y) => `For the ${num(y.tasks.n)} things you finished.` },
  steady: { name: 'The steady one', why: (y) => `For ${y.doneDays} good days.` },
  sleeper: { name: 'The early sleeper', why: (y) => `For ${y.sleep.byOne} nights asleep by one.` },
  player: { name: 'The player', why: (y) => `For ${num(Math.round(y.play.min / 60))} hours of play.` },
  tried: { name: 'The one who tried things', why: (y) => `For the ${low1(spelled(y.ideas))} ideas you tried.` },
  began: { name: 'The one who began', why: () => 'For everything you started.' },
};
export const yearName = (y: Year): string => NAMES[nameOf(y)].name;

export interface CardWords {
  id: WrapCard;
  /** The big number, and what stands behind it on the same line. */
  n?: number;
  unit?: string;
  /** A sentence in the world's own letters. */
  title?: string;
  /** Above the title. */
  first?: string;
  say?: string;
  small?: string;
  rows?: { id: ThemeId | SlipReason; words: string; n: number }[];
  /** What he kept with Ar, in his own words: the day and the words, the newest first. */
  kept?: { day: string; words: string }[];
  /** "And 9 more moments" */
  more?: string;
  /** Two numbers side by side. */
  two?: { n: number; words: string }[];
  /** All of it in one sentence, for a screen reader. */
  all: string;
}
const helpedWords = (h: NonNullable<Year['helped']>) => (h.idea === 'own' ? low1(titleOf({ idea: h.idea, own_words: h.own }).replace(/[.!?]+$/, '')) : (HELPED[h.idea] ?? ideaOf(h.idea)?.said ?? h.idea));

/** The stops of a day in one sentence, or what there is to say instead. */
function dayWords(d: BigDay): string | undefined {
  if (d.stops.length) return `${cap1([d.stops[0], ...d.stops.slice(1).map(lowStart)].join(', ').replace(/[.!?]+$/, ''))}.`;
  return d.done ? `${count(d.done, 'thing', 'things', true)} done that day.` : undefined;
}
/** "Lunch by the water" in the middle of a sentence; a name keeps its capital ("Bandra Fort"). */
const COMMON = /^(the|a|an|our|lunch|dinner|breakfast|brunch|coffee|tea|chai|walk|walking|ferry|boat|beach|museum|movie|film|drive|train|bus|ice|drinks?|shopping|home|back|swim|sunset|sunrise|snacks?|dessert|picnic|check|arcade|bowling|market|park|garden)\b/i;
const lowStart = (t: string) => (COMMON.test(t.trim()) ? low1(t.trim()) : t.trim());

function wordsFor(id: WrapCard, y: Year, cards: number, tap: string): Omit<CardWords, 'id' | 'all'> {
  switch (id) {
    case 'open':
      return { title: `That was your year${y.soFar ? ', so far' : ''}`, small: `${count(cards, 'picture', 'pictures', true).replace(/^\d+/, spelled(cards))}. ${tap} when you are ready for the next one.` };
    case 'world': {
      const [top, ...others] = y.worlds;
      if (!others.length) return { n: top.n, say: `Every day in ${WORLDS[top.id]}`, small: 'So this is the world your wrap plays in.' };
      return { n: top.n, say: `${top.n === 1 ? 'day' : 'days'} in ${WORLDS[top.id]}`, small: 'So this is the world your wrap plays in.', rows: others.map((w) => ({ id: w.id, words: WORLDS[w.id], n: w.n })) };
    }
    case 'lights': {
      const most = Math.max(...y.lit.map((m) => m.length));
      const best = MONTHS.filter((_, m) => y.lit[m].length === most);
      return { n: litDays(y), say: 'days with something finished', small: `Every window is a day and every floor is a month. ${few(best, (a) => `${a} is your brightest floor.`, (ab) => `${ab} are your brightest floors.`)}`.trim() };
    }
    case 'work': {
      const when = { morning: 'Most of them before noon. ', afternoon: 'Most of them between noon and five. ', evening: 'Most of them after five. ' };
      return { n: y.tasks.n, say: 'things done', small: `${y.tasks.when ? when[y.tasks.when] : ''}${few(y.tasks.weekdays.map((d) => DAYS[d]), (a) => `${a} was your day.`, (ab) => `${ab} were your days.`)}`.trim() };
    }
    case 'rocks': {
      const shown = y.slips.stones.slice(0, 4);
      const more = y.slips.n - shown.reduce((s, x) => s + x.n, 0);
      return { n: y.slips.n, say: y.slips.n === 1 ? 'thing slipped' : 'things slipped', rows: shown.map((s) => ({ id: s.code, words: SLIP_REASONS.find((r) => r.code === s.code)!.words, n: s.n })), small: more ? `And ${more} for other reasons.` : undefined };
    }
    case 'slabs': {
      const h = y.helped!;
      return {
        title: `What helped: ${helpedWords(h)}`,
        two: [{ n: h.before, words: 'slipped before' }, { n: h.after, words: 'slipped after' }],
        small: `You started ${BEGAN[h.idea] ?? 'it'} in ${MONTHS[h.month - 1]}. Both numbers are four weeks.`,
      };
    }
    case 'back':
      return { n: y.back, say: y.back === 1 ? 'time you came back' : 'times you came back', small: 'You stopped for a few days, and then you started again. That counts for more than a long streak.' };
    case 'map': {
      const km = kmOf(y.steps);
      const to = walkTo(km);
      return { n: km, unit: 'km', say: 'on foot', small: `${cap1(stepWords(y.steps))} steps.${!to ? '' : to.times <= 1 ? ` That is all the way from Mumbai to ${to.name}.` : ` That is Mumbai to ${to.name}, ${timesWords(to.times)}.`}` };
    }
    case 'push':
      return { n: y.pushups.n, say: `push-ups, on ${count(y.pushups.days, 'day')}`, small: y.pushups.plankS ? `Your longest plank was ${plankWords(y.pushups.plankS)}.` : undefined };
    case 'sleep': {
      const by = [...y.sleep.months].sort((a, b) => a.n - b.n);
      const [least, most] = [by[0], by.at(-1)!];
      const line = (m: { month: number; n: number }, unit: boolean) => `In ${MONTHS[m.month - 1]} it was ${unit ? count(m.n, 'night') : m.n}.`;
      const two = least && least.n < most.n ? [least, most].sort((a, b) => a.month - b.month) : [];
      return { n: y.sleep.byOne, say: `${y.sleep.byOne === 1 ? 'night' : 'nights'} asleep by one`, small: two.map((m, k) => line(m, !k)).join(' ') || undefined };
    }
    case 'game': {
      const [top] = y.play.games;
      const done = y.play.games.filter((g) => g.finished);
      const h = Math.round(y.play.min / 60);
      const finished = done.length ? `${and(done.map((g) => g.title))} ${done.length > 1 ? 'are' : 'is'} finished. ` : '';
      return { n: h, say: `${h === 1 ? 'hour' : 'hours'} of play`, small: `${finished}${top && y.play.month ? `You played ${done.length === 1 && done[0] === top ? 'it' : top.title} most in ${MONTHS[y.play.month - 1]}.` : ''}`.trim() || undefined };
    }
    case 'books': {
      const pages = `${num(y.books.pages)} ${y.books.pages === 1 ? 'page' : 'pages'}`;
      const small = [y.books.hour === null ? '' : `You read most ${hourWords(y.books.hour)}.`, y.chapters ? `And ${chapterCount(y.chapters)}.` : ''].filter(Boolean).join('\n') || undefined;
      return y.books.n ? { n: y.books.n, say: `${y.books.n === 1 ? 'book' : 'books'}${y.books.pages ? `, and ${pages}` : ''}`, small } : { n: y.books.pages, say: 'pages', small };
    }
    case 'out': {
      const { days, movies, apart, moments } = y.out;
      const more = moments.n - moments.list.length;
      const kept = {
        ...(moments.list.length ? { kept: moments.list.map((m) => ({ day: dayMonth(m.day), words: m.words })) } : {}),
        ...(more && (days || movies || moments.list.length) ? { more: moments.list.length ? `And ${count(more, 'more moment')}` : `And ${count(more, 'moment')} you kept` } : {}),
      };
      if (!days && !movies) return { n: moments.n, say: `${moments.n === 1 ? 'moment' : 'moments'} you kept`, ...kept };
      const films = count(movies, 'movie night');
      const home = !apart ? '' : apart === movies ? (movies === 1 ? ', each at home' : ', all of them each at home') : `, ${apart} of them each at home`;
      if (!days) return { n: movies, say: `${movies === 1 ? 'movie night' : 'movie nights'} together`, small: apart ? `${cap1(home.slice(2))}.` : undefined, ...kept };
      return { n: days, say: `${days === 1 ? 'day' : 'days'} out together`, small: movies ? `And ${films}${home}.` : undefined, ...kept };
    }
    case 'day':
      return { title: longDay(y.day!.day), say: y.day!.heart ? 'You gave this day a heart.' : 'The day with the most stops.', small: dayWords(y.day!) };
    case 'name':
      return { first: 'Every year gets a name. Yours is', title: yearName(y), small: NAMES[nameOf(y)].why(y) };
    case 'next':
      return { title: 'More of what next year?' };
    case 'keep':
      return {};
  }
}
const END = /[.!?]$/;
/** The pictures of a year, in order, with everything they say. */
export function wrapOf(y: Year, tap: 'Tap' | 'Click' = 'Tap'): CardWords[] {
  const ids = cardsOf(y);
  return ids.map((id) => {
    const w = wordsFor(id, y, ids.length, tap);
    const head = [w.first, w.n === undefined ? w.title : `${num(w.n)}${w.unit ? ` ${w.unit}` : ''} ${id === 'world' ? low1(w.say!) : w.say}`].filter(Boolean).join(' ');
    const rest = [w.n === undefined ? w.say : undefined, ...(w.two ?? []).map((t) => `${t.n} ${t.words}`), ...(w.rows ?? []).map((r) => `${r.words}: ${num(r.n)}`), w.small, ...(w.kept ?? []).map((k) => `${k.day}: ${k.words}`), w.more].filter((x): x is string => !!x);
    const all = id === 'keep' ? 'One picture to keep, with the numbers of your year.' : [head, ...rest].map((s) => (END.test(s) ? s : `${s}.`)).join(' ');
    return { id, ...w, all };
  });
}

/* ---- The pictures to keep ---- */
export interface PosterWords {
  picture: 'wr_hero' | 'date';
  year: number;
  name: string;
  /** Six at most: a number and one word. */
  cells: { n: string; words: string }[];
}
export function posterOf(y: Year): PosterWords {
  const cells = [
    { n: litDays(y), words: 'days' },
    { n: y.tasks.n, words: 'done' },
    { n: kmOf(y.steps), words: 'km' },
    { n: Math.round(y.play.min / 60), words: 'hours' },
    { n: y.books.n, words: 'books' },
    { n: y.out.days, words: 'with Ar' },
  ];
  return { picture: 'wr_hero', year: y.year, name: yearName(y), cells: cells.filter((c) => c.n > 0).map((c) => ({ ...c, n: num(c.n) })) };
}
/** Hers: only what they did together, and nothing about his own days. */
export function posterForAr(y: Year): PosterWords {
  const { days, movies, kinds, together } = y.out;
  const both = y.day && y.day.stops.length ? dayMonth(y.day.day).replace(/(\w{3})\w*$/, '$1') : null;
  const cells = [
    ...(together ? [{ n: num(together), words: 'days together' }] : []),
    ...(days ? [{ n: num(days), words: days === 1 ? 'day out' : 'days out' }] : []),
    ...(movies ? [{ n: num(movies), words: movies === 1 ? 'movie night' : 'movie nights' }] : []),
    ...(both ? [{ n: both, words: y.day!.heart ? 'our day' : 'most stops' }] : []),
    ...[...kinds].sort((a, b) => b.n - a.n).filter((k) => k.picture !== 'movie' && k.picture !== 'apart').map((k) => ({ n: num(k.n), words: low1(KINDS[k.picture] ?? 'out') })),
  ];
  return { picture: 'date', year: y.year, name: 'Our year', cells: cells.slice(0, 6) };
}

/** "31 chapters", on a line of its own: they are not pages of a book. */
export const chapterCount = (n: number): string => count(n, 'chapter');
/** "212 days in, 143 with something finished. Opens on 31 December." */
export function yearLine(year: number, y: Year | null, daysIn: number): string {
  if (!daysIn || !y) return `Until then nothing counts for it. The first wrap opens on 31 December ${year}.`;
  const lit = litDays(y);
  return `${count(daysIn, 'day')} in, ${lit} with something finished. Opens on 31 December.`;
}
/** 1 January, on Today. */
export const wishLine = (line: string | null): string => (line ? `A new year. You wanted ${line}` : 'A new year, as good as the last');
