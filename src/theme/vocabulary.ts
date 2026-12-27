import type { BadgeCode } from '../rules/achievements';

export type ThemeId = 'vice' | 'skyline' | 'firstlight';

export const THEMES: readonly ThemeId[] = ['vice', 'skyline', 'firstlight'];

/** The theme to use for a stored value: Frontier (removed in Phase 8) and anything unknown open in Vice Nights. */
export const toTheme = (x: unknown): ThemeId => (THEMES.includes(x as ThemeId) ? (x as ThemeId) : 'vice');

type Habit = 'walk' | 'pushups' | 'plank' | 'read';

/** The app's words. Only a few differ per theme: the points, the badges. {n}/{box} are filled in by screens. */
export interface Vocabulary {
  themeName: string;
  /** Said under its name on the first day. */
  themeSays: string;
  /** Who asks the questions in this world. */
  mentor: { name: string; about: string };
  nav: { today: string; tasks: string; shelf: string; us: string; me: string };
  habits: string;
  ruleLine: string;
  newTask: string;
  pointsLong: string;
  /** An amount of points, e.g. "1,840 pts" or "$1,840". {n} is already formatted. */
  pointsAmount: string;
  streak: string;
  freeze: string;
  repair: string;
  done: string;
  boxes: readonly [string, string, string, string];
  /** What each of them is for. */
  boxWhy: readonly [string, string, string, string];
  breakItUp: string;
  stepsLabel: string;
  stepWord: string;
  addStep: string;
  nextStepPlaceholder: string;
  characterName: string;
  ringRule: string;
  habitShort: Record<Habit, string>;
  boxFull: string;
  park: string;
  parked: string;
  hiddenBadgeHint: string;
  badges: Record<BadgeCode, { name: string; desc: string }>;
  /** Desktop floating panel (Phase 3). {t} = a duration or time, {n} = a number, {box} = box name. */
  panel: {
    workLeft: string;
    workBefore: string;
    workAfter: string;
    workOff: string;
    breakIn: string;
    breakNow: string;
    unpin: string;
    /** Task sheet (main app). */
    doThisNow: string;
  };
  /** Box picker after typing into the brain dump / Quick note (Phase 4b). */
  capture: {
    pickTitle: string;
    save: string;
    saved: string;
    savedNote: string;
    full: string;
  };
  /** Time tracked per task (Phase 4b). */
  time: { title: string; total: string; none: string };
  /** The card for what just happened: plainly what it was; the mentor's line and the points go under it. */
  moments: {
    undo: string;
    collect: string;
    /** {x} = the task or the habit. */
    done: string;
    /** After an Undo, or a tap on the tick of something done. */
    openAgain: string;
    /** {n} = pages. */
    pages: string;
    /** {n} = habits done today. */
    ofFour: string;
  };
}

/** The words each theme has its own version of. */
type ThemeWords = 'themeName' | 'themeSays' | 'mentor' | 'pointsLong' | 'pointsAmount' | 'hiddenBadgeHint' | 'badges';

/** Words that are the same in every theme: navigation, titles, buttons and labels. */
const plain = {
  nav: { today: 'Today', tasks: 'Tasks', shelf: 'Shelf', us: 'Plans', me: 'Me' },
  habits: 'Every day',
  ruleLine: 'Three keep the streak, four add a bonus',
  newTask: 'New task',
  streak: 'streak',
  freeze: 'Streak freeze',
  repair: 'Streak repair',
  done: 'Done',
  boxes: ['Matters today', 'This week', 'Quick ones', 'Someday'],
  boxWhy: ['Do these first', 'Plan a time', 'Small and soon', 'No rush'],
  breakItUp: 'Break it up',
  stepsLabel: 'Steps',
  stepWord: 'step',
  addStep: 'Add a step',
  nextStepPlaceholder: 'Type the next step',
  characterName: 'Ro',
  ringRule: 'Three keep the streak going. All four add {n}.',
  habitShort: { walk: 'Steps', pushups: 'Push-ups', plank: 'Plank', read: 'Read' },
  boxFull: '{box} is full',
  park: 'Park for later',
  parked: 'Parked',
  panel: {
    workLeft: '{t} of work left',
    workBefore: 'Work starts at {t}',
    workAfter: 'Work day done',
    workOff: 'No work today',
    breakIn: 'Break in {t}',
    breakNow: 'Break time',
    unpin: 'Back to the usual order',
    doThisNow: 'Do this now',
  },
  capture: {
    pickTitle: 'When?',
    save: 'Save',
    saved: 'Saved to {box}',
    savedNote: '{box} is full. Kept in To sort',
    full: '{box} is full. Pick another.',
  },
  time: { title: 'Time', total: '{t} tracked', none: 'Nothing here yet. Press Start on a task and it counts.' },
  moments: {
    undo: 'Undo',
    collect: 'Collect',
    done: '{x}, done',
    openAgain: 'Open again.',
    pages: '{n} pages read',
    ofFour: '{n} of 4 today',
  },
} as const satisfies Omit<Vocabulary, ThemeWords>;

export const vocabulary: Record<ThemeId, Vocabulary> = {
  vice: {
    ...plain,
    themeName: 'Vice Nights',
    themeSays: 'Warm coast, neon after dark',
    mentor: { name: 'Dom Costa', about: 'He asks one question at a time and never raises his voice. No lists, no pep talk, no red marks.' },
    pointsLong: 'cash',
    pointsAmount: '{n} pts',
    hiddenBadgeHint: 'Hidden until found',
    badges: {
      comeback: { name: 'Comeback kid', desc: 'Came back the day after a miss' },
      first_book: { name: 'First chapter', desc: 'Finish your first book' },
      bookworm: { name: 'Bookworm', desc: 'Finish 10 books' },
      million_steps: { name: 'Million-step club', desc: '1,000,000 lifetime steps' },
      game_finisher: { name: 'Garage full', desc: 'Finish 5 games' },
      clean_desk_20: { name: 'Clean desk ×20', desc: 'Days with every work task cleared' },
      do_first_100: { name: 'Crusher', desc: 'Finish 100 tasks from Matters today' },
      early_bird: { name: 'Early bird', desc: 'All four habits before noon, 10 times' },
      night_owl_reformed: { name: 'Night owl reformed', desc: '7 nights in a row with no gaming after midnight' },
      full_week: { name: 'Perfect week', desc: '7 full days in a row' },
    },
  },
  skyline: {
    ...plain,
    themeName: 'Skyline',
    themeSays: 'Comic-book city, high up',
    mentor: { name: 'Doc Ila', about: 'She asks what you are testing, and what you learnt. No lists, no pep talk, no red marks.' },
    pointsLong: 'tokens',
    pointsAmount: '{n} tokens',
    hiddenBadgeHint: 'Hidden until cracked',
    badges: {
      comeback: { name: 'Back on the beat', desc: 'Came back the day after a miss' },
      first_book: { name: 'First edition', desc: 'Finish your first book' },
      bookworm: { name: 'Bookworm', desc: 'Finish 10 books' },
      million_steps: { name: 'Million-step patrol', desc: '1,000,000 lifetime steps' },
      game_finisher: { name: 'Five for five', desc: 'Finish 5 games' },
      clean_desk_20: { name: 'Clean desk ×20', desc: 'Days with every work task cleared' },
      do_first_100: { name: 'First responder', desc: 'Finish 100 tasks from Matters today' },
      early_bird: { name: 'Dawn patrol', desc: 'All four habits before noon, 10 times' },
      night_owl_reformed: { name: 'Lights out', desc: '7 nights in a row with no gaming after midnight' },
      full_week: { name: 'Perfect week', desc: '7 full days in a row' },
    },
  },
  firstlight: {
    ...plain,
    themeName: 'First Light',
    themeSays: 'A quiet coast, dressed up',
    mentor: { name: 'Colonel Rane', about: 'He asks what has to be done, and when it is enough. No lists, no pep talk, no red marks.' },
    pointsLong: 'credits',
    pointsAmount: '{n} CR',
    hiddenBadgeHint: 'Hidden until earned',
    badges: {
      comeback: { name: 'Back in the field', desc: 'Returned the day after a miss' },
      first_book: { name: 'First file closed', desc: 'Finish your first book' },
      bookworm: { name: 'Well read', desc: 'Finish 10 books' },
      million_steps: { name: 'Long walk home', desc: '1,000,000 lifetime steps' },
      game_finisher: { name: 'Ops veteran', desc: 'Finish 5 games' },
      clean_desk_20: { name: 'Clean desk ×20', desc: 'Days with every work task cleared' },
      do_first_100: { name: 'Priority closer', desc: 'Finish 100 tasks from Matters today' },
      early_bird: { name: 'First light', desc: 'All four habits before noon, 10 times' },
      night_owl_reformed: { name: 'Radio silence', desc: '7 nights in a row with no gaming after midnight' },
      full_week: { name: 'Clean sweep', desc: '7 full days in a row' },
    },
  },
};

/** Fill {key} placeholders in a vocabulary string. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
