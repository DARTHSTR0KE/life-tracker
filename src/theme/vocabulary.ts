import type { BadgeCode } from '../rules/achievements';

export type ThemeId = 'vice' | 'firstlight';

export const THEMES: readonly ThemeId[] = ['vice', 'firstlight'];

type Habit = 'walk' | 'pushups' | 'plank' | 'read';

/** Every user-facing word that differs between themes. Screens must read from here. {n}/{box} are filled in by screens. */
export interface Vocabulary {
  themeName: string;
  nav: { today: string; books: string; games: string; tasks: string; shop: string };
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
}

export const vocabulary: Record<ThemeId, Vocabulary> = {
  vice: {
    themeName: 'Vice Nights',
    nav: { today: 'Today', books: 'Books', games: 'Games', tasks: 'Tasks', shop: 'Shop' },
    titles: {
      today: "Today's jobs",
      tasks: 'Jobs board',
      books: 'The Library',
      games: 'The Garage',
      shop: 'The Shop',
      achievements: 'Hall of Fame',
      settings: 'Settings',
    },
    habits: 'Missions',
    habitNames: { walk: 'Walk {n} steps', pushups: 'Push-ups', plank: '1-min plank', read: 'Read {n} pages' },
    ruleLine: '3 keep streak · 4 = bonus',
    newTask: 'New job',
    points: 'pts',
    pointsLong: 'cash',
    streak: 'streak',
    freeze: 'streak freeze',
    freezes: 'Freezes',
    repair: 'streak repair',
    done: 'DONE',
    doneState: 'Done',
    brainDump: 'Brain dump',
    level: 'Level',
    boxes: ['Do first', 'Plan it', 'Quick hit', 'Park it'],
    stat: { streak: 'Streak', points: 'Cash', freezes: 'Freezes' },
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
    characterName: 'Your character',
    ringsTitle: "Today's jobs",
    ringRule: 'Three keeps the streak going. All four adds {n} pts.',
    habitShort: { walk: 'Steps', pushups: 'Push-ups', plank: 'Plank', read: 'Read' },
    tapWhenDone: 'Tap when done',
    doneAction: '{x} done',
    remindLater: 'Remind me in 10',
    boxCaption: 'Top row matters more. Right side is due sooner.',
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
    boxFull: '{box} is full',
    park: 'Park for later',
    parked: 'Parked',
    startFocus: 'Start focus',
    shopEyebrow: 'Spend what you earned',
    rewardsTitle: 'Real rewards',
    claim: 'Claim',
    powerUps: 'Power-ups',
    milestones: 'Streak milestones',
    badgesTitle: 'Side hustles',
    hiddenBadge: 'Secret job · ???',
    hiddenBadgeHint: 'Hidden until found',
    unlocked: 'Unlocked',
    freezeUsed: 'Freeze used — streak safe.',
    fullDay: 'Full day bonus',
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
    panel: {
      header: 'Always on top · drag to move',
      nowLabel: 'Now · {box}',
      upNext: 'Up next',
      upNextMore: 'Up next · {n} more today',
      plus10: '+10 min',
      capture: 'Brain dump… (Ctrl+Shift+Space)',
      captured: 'Saved to Brain dump',
      workLeft: 'Work day · {t} left',
      workBefore: 'Work starts at {t}',
      workAfter: 'Work day done',
      breakIn: 'Break in {t}',
      breakNow: 'Break time',
      stepOf: 'Step {i} of {n} · {s}',
      allStepsDone: 'All steps done · tap Done to finish',
      habitSub: 'Tap Done when it’s done',
      clear: 'Board’s clear. Add a job or take five.',
      startTimer: 'Start focus',
      takeBreak: 'Take 5',
      keepGoing: 'Keep going',
      switchNow: 'Switch',
      switchTitle: 'Pick your NOW',
      doNow: 'Do now',
      unpin: 'Back to the usual order',
      pinned: 'Your pick',
      timerChips: 'Start a timer',
      back: 'Back',
      doThisNow: 'Do this now',
    },
    capture: {
      pickTitle: 'Which box?',
      save: 'Save job',
      skip: 'Skip · {box}',
      saved: 'Saved to {box}',
      savedNote: '{box} is full · kept in Brain dump',
      full: '{box} is full. Pick another box.',
    },
    time: { title: 'Time on the clock', total: '{t} on the clock', none: 'No timers yet. Start one from a job or the panel.' },
  },
  firstlight: {
    themeName: 'First Light',
    nav: { today: 'Brief', books: 'Intel', games: 'Ops', tasks: 'Desk', shop: 'Q-Lab' },
    titles: {
      today: "Today's mission",
      tasks: 'Desk',
      books: 'Intel',
      games: 'Ops',
      shop: 'Q-Lab',
      achievements: 'Commendations',
      settings: 'Configuration',
    },
    habits: 'Objectives',
    habitNames: { walk: 'Walk {n} steps', pushups: 'Push-ups', plank: '1-min plank', read: 'Read {n} pages' },
    ruleLine: '3 keep cover · 4 = commendation',
    newTask: 'New operation',
    points: 'CR',
    pointsLong: 'credits',
    streak: 'cover',
    freeze: 'cover kit',
    freezes: 'Gadgets',
    repair: 'extraction',
    done: 'CONFIRM',
    doneState: 'Cleared',
    brainDump: 'Field notes',
    level: 'Clearance',
    boxes: ['Priority', 'Strategy', 'Delegate', 'Cold storage'],
    stat: { streak: 'Cover', points: 'Credits', freezes: 'Gadgets' },
    cancel: 'Cancel',
    saveTask: 'Add to {box}',
    breakItUp: 'Split it',
    stepsLabel: 'Phases',
    stepWord: 'phase',
    addStep: 'Add a phase',
    nextStepPlaceholder: 'Next phase',
    stepsHelp: 'You write the phases. Keep phase 1 tiny. Drag to reorder, swipe to remove. Each phase cleared is +5 XP.',
    nextStep: 'Next phase',
    taskTitleLabel: 'Objective',
    streakDays: 'days under cover',
    characterName: 'Your handler',
    ringsTitle: 'Objectives',
    ringRule: 'Three keeps your cover. All four adds {n} CR.',
    habitShort: { walk: 'Steps', pushups: 'Push-ups', plank: 'Plank', read: 'Read' },
    tapWhenDone: 'Tap to confirm',
    doneAction: 'Confirm {x}',
    remindLater: 'In 10 min',
    boxCaption: 'Top row matters more. Right side is due sooner.',
    roomFor: 'Room for {n} more',
    books: {
      nowReading: 'Active file',
      upNext: 'Queued files',
      year: '{n} of {goal} closed this year',
      habitLeft: '{n} more clears the objective.',
      habitDone: 'Objective cleared. Extra pages still earn.',
      addBook: 'Add a file',
      finished: 'Closed files',
      finishBook: 'Close the file',
      doneBy: 'ETA {date}',
      empty: 'No active file. Add what you are reading and log pages here.',
    },
    boxFull: '{box} at capacity',
    park: 'Stand down',
    parked: 'Stood down',
    startFocus: 'Begin timer',
    shopEyebrow: 'Equipment',
    rewardsTitle: 'Requisitions',
    claim: 'Requisition',
    powerUps: 'Gadgets',
    milestones: 'Cover milestones',
    badgesTitle: 'Field honours',
    hiddenBadge: 'Classified',
    hiddenBadgeHint: 'Hidden until earned',
    unlocked: 'Commendation awarded',
    freezeUsed: 'Cover kit used — cover intact.',
    fullDay: 'Commendation',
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
    panel: {
      header: 'Field comms · live',
      nowLabel: 'Active operation · {box}',
      upNext: 'Queued',
      upNextMore: 'Queued · {n}',
      plus10: '+10 min',
      capture: 'Field note… (Ctrl+Shift+Space)',
      captured: 'Filed to field notes',
      workLeft: 'Shift ends in {t}',
      workBefore: 'Shift starts at {t}',
      workAfter: 'Shift over',
      breakIn: 'Break in {t}',
      breakNow: 'Stand down',
      stepOf: 'Phase {i} of {n} · {s}',
      allStepsDone: 'All phases cleared · confirm to close',
      habitSub: 'Confirm when it’s done',
      clear: 'Desk is clear. Log an operation or stand down.',
      startTimer: 'Start the clock',
      takeBreak: 'Stand down 5',
      keepGoing: 'Carry on',
      switchNow: 'Reassign',
      switchTitle: 'Select the active operation',
      doNow: 'Engage',
      unpin: 'Resume standard order',
      pinned: 'Your call',
      timerChips: 'Start the clock',
      back: 'Back',
      doThisNow: 'Make this the active operation',
    },
    capture: {
      pickTitle: 'Which tray?',
      save: 'File operation',
      skip: 'Skip · {box}',
      saved: 'Filed to {box}',
      savedNote: '{box} is full · kept in field notes',
      full: '{box} is full. Pick another tray.',
    },
    time: { title: 'Time logged', total: '{t} logged', none: 'Nothing logged yet. Start the clock from an operation or the panel.' },
  },
};

/** Fill {key} placeholders in a vocabulary string. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
