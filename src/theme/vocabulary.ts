import type { BadgeCode } from '../rules/achievements';

export type ThemeId = 'vice' | 'skyline' | 'firstlight';

export const THEMES: readonly ThemeId[] = ['vice', 'skyline', 'firstlight'];

/** The theme to use for a stored value: Frontier (removed in Phase 8) and anything unknown open in Vice Nights. */
export const toTheme = (x: unknown): ThemeId => (THEMES.includes(x as ThemeId) ? (x as ThemeId) : 'vice');

type Habit = 'walk' | 'pushups' | 'plank' | 'read';

/** The app's words. Only a few differ per theme: the points, the badges. {n}/{box} are filled in by screens. */
export interface Vocabulary {
  themeName: string;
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
  /** NOW card eyebrow, {box} = box name. */
  nowFrom: string;
  /** A habit not done yet. */
  notYet: string;
  streak: string;
  freeze: string;
  freezes: string;
  repair: string;
  done: string;
  doneState: string;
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
  streakDays: string;
  characterName: string;
  ringsTitle: string;
  ringRule: string;
  habitShort: Record<Habit, string>;
  tapWhenDone: string;
  doneAction: string;
  remindLater: string;
  boxCaption: string;
  roomFor: string;
  books: {
    nowReading: string;
    upNext: string;
    year: string;
    habitLeft: string;
    habitDone: string;
    addBook: string;
    finished: string;
    finishBook: string;
    doneBy: string;
    empty: string;
  };
  games: {
    nowPlaying: string;
    upNext: string;
    finished: string;
    year: string;
    addGame: string;
    finishGame: string;
    logged: string;
    toBeat: string;
    noHours: string;
    pays: string;
    startSession: string;
    stopSession: string;
    bedtime: string;
    empty: string;
  };
  /** Special days (Phase 7): the theme's word for tasks in "Move all 3 jobs to Monday". */
  special: { jobs: string; job: string };
  boxFull: string;
  park: string;
  parked: string;
  startFocus: string;
  shopEyebrow: string;
  rewardsTitle: string;
  claim: string;
  powerUps: string;
  milestones: string;
  badgesTitle: string;
  hiddenBadge: string;
  hiddenBadgeHint: string;
  unlocked: string;
  freezeUsed: string;
  fullDay: string;
  badges: Record<BadgeCode, { name: string; desc: string }>;
  /** Desktop floating panel (Phase 3). {t} = a duration or time, {n} = a number, {box} = box name. */
  panel: {
    header: string;
    nowLabel: string;
    upNext: string;
    upNextMore: string;
    plus10: string;
    capture: string;
    captured: string;
    workLeft: string;
    workBefore: string;
    workAfter: string;
    breakIn: string;
    breakNow: string;
    stepOf: string;
    allStepsDone: string;
    habitSub: string;
    clear: string;
    startTimer: string;
    takeBreak: string;
    keepGoing: string;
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
  /** Home-screen widgets (Phase 5). */
  widgets: {
    yourDay: string;
    thisWeek: string;
    todayOf: string;
    weekNote: string;
    upNextLabel: string;
    upNextOf: string;
    later: string;
    reading: string;
    playing: string;
    tapToLog: string;
    stepsToGo: string;
    stepsDone: string;
    ofTarget: string;
    dumpLine: string;
    focusLeft: string;
    focusRun: string;
    idle: string;
    stop: string;
    xpToNext: string;
    openSome: string;
    allClear: string;
    logPages: string;
  };
  /** Character moments (Phase 4c). {n} = points or pages, {t} = a duration, {x} = what's next. */
  moments: {
    nice: string;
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
    letsGo: string;
    /** Celebration sheet title, {x} = the habit. */
    habitDone: string;
    taskCleared: string;
    /** {n} = habits done today. */
    ofFour: string;
  };
}

/** The words each theme has its own version of. */
type ThemeWords = 'themeName' | 'points' | 'pointsLong' | 'pointsAmount' | 'hiddenBadge' | 'hiddenBadgeHint' | 'unlocked' | 'badges';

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
      nowFrom: 'Now, from {box}',
  notYet: 'Not yet',
  streak: 'streak',
  freeze: 'Streak freeze',
  freezes: 'Freezes',
  repair: 'Streak repair',
  done: 'Done',
  doneState: 'Done',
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
  streakDays: 'days in a row',
  characterName: 'Ro',
  ringsTitle: 'Every day',
  ringRule: 'Three keep the streak going. All four add {n}.',
  habitShort: { walk: 'Steps', pushups: 'Push-ups', plank: 'Plank', read: 'Read' },
  tapWhenDone: 'Tap when done',
  doneAction: '{x} done',
  remindLater: 'Remind me in 10',
  boxCaption: 'Up to 5 in each, so it stays doable.',
  roomFor: 'Room for {n} more',
  books: {
    nowReading: 'Now reading',
    upNext: 'Up next',
    year: '{n} of {goal} this year',
    habitLeft: '{n} more ticks the habit.',
    habitDone: 'Habit done. Extra pages still earn.',
    addBook: 'Add a book',
    finished: 'Finished',
    finishBook: 'Finished it',
    doneBy: 'done by {date}',
    empty: 'Nothing on the go. Add the book you are reading and log pages here.',
  },
  games: {
    nowPlaying: 'Now playing',
    upNext: 'Up next',
    finished: 'Finished',
    year: '{n} finished this year',
    addGame: 'Add a game',
    finishGame: 'Finished it',
    logged: '{h} h logged',
    toBeat: '~{h} h to beat',
    noHours: 'Hours to beat not set',
    pays: 'finish pays {pts}',
    startSession: 'Start session',
    stopSession: 'Stop session',
    bedtime: 'Playing past midnight? The app reminds you at 23:30 so tomorrow stays easy.',
    empty: 'Nothing playing. Add the game you are on and log your time here.',
  },
  special: { jobs: 'tasks', job: 'task' },
  boxFull: '{box} is full',
  park: 'Park for later',
  parked: 'Parked',
  startFocus: 'Start focus',
  shopEyebrow: 'Spend what you earned',
  rewardsTitle: 'Treats',
  claim: 'Claim',
  powerUps: 'Power-ups',
  milestones: 'Streak',
  badgesTitle: 'Badges',
  freezeUsed: 'Freeze used. Your streak is safe.',
  fullDay: 'Full day bonus',
  panel: {
    header: 'Life Tracker',
    nowLabel: 'Now',
    upNext: 'Up next',
    upNextMore: 'Up next, {n} more today',
    plus10: '+10 min',
    capture: 'Add something (Ctrl+Shift+Space)',
    captured: 'Saved',
    workLeft: '{t} of work left',
    workBefore: 'Work starts at {t}',
    workAfter: 'Work day done',
    breakIn: 'Break in {t}',
    breakNow: 'Break time',
    stepOf: 'Step {i} of {n}, {s}',
    allStepsDone: 'All steps done, tap Done to finish',
    habitSub: 'Tap Done when it’s done',
    clear: 'Nothing left for now',
    startTimer: 'Start focus',
    takeBreak: 'Take 5',
    keepGoing: 'Keep going',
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
  widgets: {
    yourDay: 'Your day',
    thisWeek: 'This week',
    todayOf: 'Today: {n} of 4',
    weekNote: 'Filled: all four. Outline: three, streak kept.',
    upNextLabel: 'Up next',
    upNextOf: 'Up next, {i} of {n}',
    later: 'Later',
    reading: 'Reading',
    playing: 'Playing',
    tapToLog: 'Tap to log pages or time',
    stepsToGo: '{n} steps to go',
    stepsDone: 'Walk done',
    ofTarget: 'of {n}',
    dumpLine: 'Got a thought? Add it, sort it later.',
    focusLeft: '{t} left',
    focusRun: 'Focus',
    idle: 'No timer running',
    stop: 'Stop',
    xpToNext: '{n} XP to level {next}',
    openSome: '{n} of {total} open, next: {title}',
    allClear: 'All clear',
    logPages: 'Log pages',
  },
  moments: {
    nice: 'Nice',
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
    letsGo: 'Let’s go',
    habitDone: '{x} done!',
    taskCleared: 'Done',
    ofFour: '{n} of 4 today',
  },
} as const satisfies Omit<Vocabulary, ThemeWords>;

export const vocabulary: Record<ThemeId, Vocabulary> = {
  vice: {
    ...plain,
    themeName: 'Vice Nights',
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
      do_first_100: { name: 'Crusher', desc: 'Finish 100 Do first jobs' },
      early_bird: { name: 'Early bird', desc: 'All 4 missions before noon, 10 times' },
      night_owl_reformed: { name: 'Night owl reformed', desc: '7 nights in a row with no gaming after midnight' },
      full_week: { name: 'Perfect week', desc: '7 full days in a row' },
    },
  },
  skyline: {
    ...plain,
    themeName: 'Skyline',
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
      do_first_100: { name: 'First responder', desc: 'Close 100 Emergency cases' },
      early_bird: { name: 'Dawn patrol', desc: 'All 4 rounds before noon, 10 times' },
      night_owl_reformed: { name: 'Lights out', desc: '7 nights in a row with no gaming after midnight' },
      full_week: { name: 'Perfect week', desc: '7 full days in a row' },
    },
  },
  firstlight: {
    ...plain,
    themeName: 'First Light',
    points: 'CR',
    pointsLong: 'credits',
    pointsAmount: '{n} CR',
    hiddenBadge: 'Classified',
    hiddenBadgeHint: 'Hidden until earned',
    unlocked: 'Commendation awarded',
    badges: {
      comeback: { name: 'Back in the field', desc: 'Returned the day after a miss' },
      first_book: { name: 'First file closed', desc: 'Finish your first book' },
      bookworm: { name: 'Well read', desc: 'Close 10 files' },
      million_steps: { name: 'Long walk home', desc: '1,000,000 lifetime steps' },
      game_finisher: { name: 'Ops veteran', desc: 'Finish 5 games' },
      clean_desk_20: { name: 'Clean desk ×20', desc: 'Days with every work task cleared' },
      do_first_100: { name: 'Priority closer', desc: 'Close 100 Priority operations' },
      early_bird: { name: 'First light', desc: 'All 4 objectives before noon, 10 times' },
      night_owl_reformed: { name: 'Radio silence', desc: '7 nights in a row with no gaming after midnight' },
      full_week: { name: 'Clean sweep', desc: '7 commendation days in a row' },
    },
  },
};

/** Fill {key} placeholders in a vocabulary string. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
