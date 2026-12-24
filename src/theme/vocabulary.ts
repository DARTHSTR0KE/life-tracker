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
  titles: {
    today: string;
    tasks: string;
    books: string;
    games: string;
    shop: string;
    achievements: string;
    settings: string;
  };
  habits: string;
  habitNames: Record<Habit, string>;
  ruleLine: string;
  newTask: string;
  points: string;
  pointsLong: string;
  /** An amount of points, e.g. "1,840 pts" or "$1,840". {n} is already formatted. */
  pointsAmount: string;
  streak: string;
  freeze: string;
  freezes: string;
  repair: string;
  done: string;
  brainDump: string;
  level: string;
  boxes: readonly [string, string, string, string];
  stat: { streak: string; points: string; freezes: string };
  cancel: string;
  saveTask: string;
  breakItUp: string;
  stepsLabel: string;
  stepWord: string;
  addStep: string;
  nextStepPlaceholder: string;
  stepsHelp: string;
  nextStep: string;
  taskTitleLabel: string;
  characterName: string;
  ringRule: string;
  habitShort: Record<Habit, string>;
  doneAction: string;
  remindLater: string;
  books: {
    upNext: string;
    year: string;
    habitDone: string;
    addBook: string;
    finished: string;
    finishBook: string;
    doneBy: string;
    empty: string;
  };
  games: {
    upNext: string;
    finished: string;
    year: string;
    addGame: string;
    finishGame: string;
    noHours: string;
    bedtime: string;
    empty: string;
  };
  /** Special days (Phase 7): the theme's word for tasks in "Move all 3 jobs to Monday". */
  special: { jobs: string; job: string };
  boxFull: string;
  park: string;
  parked: string;
  rewardsTitle: string;
  claim: string;
  powerUps: string;
  milestones: string;
  badgesTitle: string;
  hiddenBadge: string;
  hiddenBadgeHint: string;
  unlocked: string;
  fullDay: string;
  badges: Record<BadgeCode, { name: string; desc: string }>;
  /** Desktop floating panel (Phase 3). {t} = a duration or time, {n} = a number, {box} = box name. */
  panel: {
    header: string;
    nowLabel: string;
    upNext: string;
    plus10: string;
    capture: string;
    workLeft: string;
    workBefore: string;
    workAfter: string;
    workOff: string;
    breakIn: string;
    breakNow: string;
    clear: string;
    startTimer: string;
    /** Pinned NOW: the Switch button, its list, the hint on Up next rows, back to the usual order. */
    switchNow: string;
    switchTitle: string;
    doNow: string;
    unpin: string;
    pinned: string;
    timerChips: string;
    back: string;
    /** Task sheet (main app). */
    doThisNow: string;
  };
  /** Box picker after typing into the brain dump / Quick note (Phase 4b). */
  capture: {
    pickTitle: string;
    save: string;
    skip: string;
    saved: string;
    savedNote: string;
    full: string;
  };
  /** Time tracked per task (Phase 4b). */
  time: { title: string; total: string; none: string };
  /** Character moments (Phase 4c). {n} = points or pages, {t} = a duration, {x} = what's next. */
  moments: {
    undo: string;
    collect: string;
    startBreak: string;
    skipOnce: string;
    timeSpent: string;
    whatsNext: string;
    quietTitle: string;
    quietSub: string;
    welcomeTitle: string;
    welcomeBonus: string;
    /** Celebration sheet title, {x} = the habit. */
    habitDone: string;
    /** {n} = habits done today. */
    ofFour: string;
  };
}

/** The words each theme has its own version of. */
type ThemeWords = 'themeName' | 'themeSays' | 'mentor' | 'points' | 'pointsLong' | 'pointsAmount' | 'hiddenBadge' | 'hiddenBadgeHint' | 'unlocked' | 'badges';

/** Words that are the same in every theme: navigation, titles, buttons and labels. */
const plain = {
  nav: { today: 'Today', tasks: 'Tasks', shelf: 'Shelf', us: 'Us', me: 'Me' },
  titles: {
    today: 'Today',
    tasks: 'Tasks',
    books: 'Books',
    games: 'Games',
    shop: 'Treats',
    achievements: 'Badges',
    settings: 'Settings',
  },
  habits: 'Every day',
  habitNames: { walk: 'Walk {n} steps', pushups: 'Push-ups', plank: '1-min plank', read: 'Read {n} pages' },
  ruleLine: 'Three keep the streak, four add a bonus',
  newTask: 'New task',
  streak: 'streak',
  freeze: 'Streak freeze',
  freezes: 'Freezes',
  repair: 'Streak repair',
  done: 'Done',
  brainDump: 'Quick add',
  level: 'Level',
  boxes: ['Matters today', 'This week', 'Quick ones', 'Someday'],
  stat: { streak: 'Streak', points: 'Points', freezes: 'Freezes' },
  cancel: 'Cancel',
  saveTask: 'Add to {box}',
  breakItUp: 'Break it up',
  stepsLabel: 'Steps',
  stepWord: 'step',
  addStep: 'Add a step',
  nextStepPlaceholder: 'Type the next step',
  stepsHelp: 'You type the steps. Keep step 1 tiny. Drag to reorder, swipe to remove. Each step done is +5 XP.',
  nextStep: 'Next step',
  taskTitleLabel: 'What is it?',
  characterName: 'Ro',
  ringRule: 'Three keep the streak going. All four add {n}.',
  habitShort: { walk: 'Steps', pushups: 'Push-ups', plank: 'Plank', read: 'Read' },
  doneAction: '{x} done',
  remindLater: 'Remind me in 10',
  books: {
    upNext: 'Up next',
    year: '{n} of {goal} this year',
    habitDone: 'Habit done. Extra pages still earn.',
    addBook: 'Add a book',
    finished: 'Finished',
    finishBook: 'Finished it',
    doneBy: 'done by {date}',
    empty: 'Nothing on the go. Add the book you are reading and log pages here.',
  },
  games: {
    upNext: 'Up next',
    finished: 'Finished',
    year: '{n} finished this year',
    addGame: 'Add a game',
    finishGame: 'Finished it',
    noHours: 'Hours to beat not set',
    bedtime: 'Playing late? The app reminds you at {t} so tomorrow stays easy.',
    empty: 'Nothing playing. Add the game you are on and log your time here.',
  },
  special: { jobs: 'tasks', job: 'task' },
  boxFull: '{box} is full',
  park: 'Park for later',
  parked: 'Parked',
  rewardsTitle: 'Treats',
  claim: 'Claim',
  powerUps: 'Power-ups',
  milestones: 'Streak',
  badgesTitle: 'Badges',
  fullDay: 'Full day bonus',
  panel: {
    header: 'Life Tracker',
    nowLabel: 'Now',
    upNext: 'Up next',
    plus10: '+10 min',
    capture: 'Add something (Ctrl+Shift+Space)',
    workLeft: '{t} of work left',
    workBefore: 'Work starts at {t}',
    workAfter: 'Work day done',
    workOff: 'No work today',
    breakIn: 'Break in {t}',
    breakNow: 'Break time',
    clear: 'Nothing left for now',
    startTimer: 'Start focus',
    switchNow: 'Switch',
    switchTitle: 'What now?',
    doNow: 'Do now',
    unpin: 'Back to the usual order',
    pinned: 'Your pick',
    timerChips: 'Start a timer',
    back: 'Back',
    doThisNow: 'Do this now',
  },
  capture: {
    pickTitle: 'When?',
    save: 'Save',
    skip: 'Skip, {box}',
    saved: 'Saved to {box}',
    savedNote: '{box} is full. Kept in To sort',
    full: '{box} is full. Pick another.',
  },
  time: { title: 'Time', total: '{t} tracked', none: 'No timers yet. Start one from a task.' },
  moments: {
    undo: 'Undo',
    collect: 'Collect',
    startBreak: 'Start 5 min break',
    skipOnce: 'Skip once',
    timeSpent: '{t} on this',
    whatsNext: 'Next up: {x}',
    quietTitle: 'Quiet hours',
    quietSub: 'Reminders are paused until {t}. Sleep well.',
    welcomeTitle: 'Welcome back',
    welcomeBonus: 'Do one thing today and earn {n} for coming back.',
    habitDone: '{x} done!',
    ofFour: '{n} of 4 today',
  },
} as const satisfies Omit<Vocabulary, ThemeWords>;

export const vocabulary: Record<ThemeId, Vocabulary> = {
  vice: {
    ...plain,
    themeName: 'Vice Nights',
    themeSays: 'Warm coast, neon after dark',
    mentor: { name: 'Dom Costa', about: 'He asks one question at a time and never raises his voice. No lists, no pep talk, no red marks.' },
    points: 'pts',
    pointsLong: 'cash',
    pointsAmount: '{n} pts',
    hiddenBadge: 'A secret one',
    hiddenBadgeHint: 'Hidden until found',
    unlocked: 'Unlocked',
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
    points: 'tokens',
    pointsLong: 'tokens',
    pointsAmount: '{n} tokens',
    hiddenBadge: 'A sealed case',
    hiddenBadgeHint: 'Hidden until cracked',
    unlocked: 'Made the headlines',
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
    points: 'CR',
    pointsLong: 'credits',
    pointsAmount: '{n} CR',
    hiddenBadge: 'Classified',
    hiddenBadgeHint: 'Hidden until earned',
    unlocked: 'Commendation awarded',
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
