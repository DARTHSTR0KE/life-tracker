import type { BadgeCode } from '../rules/achievements';

export type ThemeId = 'vice' | 'firstlight' | 'skyline' | 'frontier';

export const THEMES: readonly ThemeId[] = ['vice', 'firstlight', 'skyline', 'frontier'];

type Habit = 'walk' | 'pushups' | 'plank' | 'read';

/** Every user-facing word that differs between themes. Screens must read from here. {n}/{box} are filled in by screens. */
export interface Vocabulary {
  themeName: string;
  nav: { today: string; books: string; games: string; tasks: string; shop: string; more: string };
  titles: {
    today: string;
    tasks: string;
    books: string;
    games: string;
    shop: string;
    achievements: string;
    settings: string;
    more: string;
  };
  habits: string;
  habitNames: Record<Habit, string>;
  ruleLine: string;
  newTask: string;
  points: string;
  pointsLong: string;
  /** An amount of points, e.g. "1,840 pts" or "$1,840". {n} is already formatted. */
  pointsAmount: string;
  /** Today's hero heading where a theme shows one (Frontier: "Chapter {n}"). */
  chapter: string;
  /** Small label above screen titles where the theme shows one (First Light). */
  sectionEyebrow: string;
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

export const vocabulary: Record<ThemeId, Vocabulary> = {
  vice: {
    themeName: 'Vice Nights',
    nav: { today: 'Today', books: 'Books', games: 'Games', tasks: 'Tasks', shop: 'Shop', more: 'More' },
    titles: {
      today: "Today's jobs",
      tasks: 'Jobs board',
      books: 'The Library',
      games: 'The Garage',
      shop: 'The Shop',
      achievements: 'Hall of Fame',
      settings: 'Settings',
      more: 'More',
    },
    habits: 'Missions',
    habitNames: { walk: 'Walk {n} steps', pushups: 'Push-ups', plank: '1-min plank', read: 'Read {n} pages' },
    ruleLine: '3 keep streak · 4 = bonus',
    newTask: 'New job',
    points: 'pts',
    pointsLong: 'cash',
    pointsAmount: '{n} pts',
    chapter: 'Day {n}',
    sectionEyebrow: 'Section /',
    nowFrom: 'Now, from {box}',
    notYet: 'Not yet',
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
      bedtime: 'Playing past midnight? The app nudges at 11:30 pm so tomorrow’s streak stays safe.',
      empty: 'Nothing in the garage. Add the game you are playing and log your time here.',
    },
    special: { jobs: 'jobs', job: 'job' },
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
      dumpLine: 'Got a thought? Drop it, sort it later.',
      focusLeft: '{t} left',
      focusRun: 'Focus run',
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
      timeSpent: '{t} on the clock',
      whatsNext: 'Next up: {x}',
      quietTitle: 'Off the clock',
      quietSub: 'Reminders are paused until {t}. Sleep well.',
      welcomeTitle: 'Welcome back',
      welcomeBonus: 'Do one job today and Comeback kid pays {n} pts.',
      letsGo: 'Let’s go',
      habitDone: '{x} done!',
      taskCleared: 'Job done',
      ofFour: 'that’s {n} of 4 missions today',
    },
  },
  firstlight: {
    themeName: 'First Light',
    nav: { today: 'Brief', books: 'Intel', games: 'Ops', tasks: 'Desk', shop: 'Q-Lab', more: 'More' },
    titles: {
      today: "Today's mission",
      tasks: 'Desk',
      books: 'Intel',
      games: 'Ops',
      shop: 'Q-Lab',
      achievements: 'Commendations',
      settings: 'Configuration',
      more: 'More',
    },
    habits: 'Objectives',
    habitNames: { walk: 'Walk {n} steps', pushups: 'Push-ups', plank: '1-min plank', read: 'Read {n} pages' },
    ruleLine: '3 keep cover · 4 = commendation',
    newTask: 'New operation',
    points: 'CR',
    pointsLong: 'credits',
    pointsAmount: '{n} CR',
    chapter: 'Day {n}',
    sectionEyebrow: 'Section /',
    nowFrom: 'Now, from {box}',
    notYet: 'Not yet',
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
    games: {
      nowPlaying: 'Active op',
      upNext: 'Queued ops',
      finished: 'Completed ops',
      year: '{n} completed this year',
      addGame: 'Add an op',
      finishGame: 'Op complete',
      logged: '{h} h in the field',
      toBeat: '~{h} h to complete',
      noHours: 'Op length not set',
      pays: 'completion pays {pts}',
      startSession: 'Start session',
      stopSession: 'End session',
      bedtime: 'Still in the field after midnight? A check-in comes at 23:30 so tomorrow stays on track.',
      empty: 'No active op. Add the game you are playing and log your time here.',
    },
    special: { jobs: 'operations', job: 'operation' },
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
    widgets: {
      yourDay: 'Your day',
      thisWeek: 'This week',
      todayOf: 'Today: {n} of 4',
      weekNote: 'Filled: all four. Outline: three, streak kept.',
      upNextLabel: 'Next objective',
      upNextOf: 'Next objective, {i} of {n}',
      later: 'Later',
      reading: 'Intel',
      playing: 'Ops',
      tapToLog: 'Tap to log pages or time',
      stepsToGo: '{n} steps to go',
      stepsDone: 'Walk confirmed',
      ofTarget: 'of {n}',
      dumpLine: 'Something came up? Log it, sort it later.',
      focusLeft: '{t} left',
      focusRun: 'Op running',
      idle: 'No op running',
      stop: 'Stop',
      xpToNext: '{n} XP to clearance {next}',
      openSome: '{n} of {total} open, next: {title}',
      allClear: 'All clear',
      logPages: 'Log pages',
    },
    moments: {
      nice: 'Confirmed',
      undo: 'Undo',
      collect: 'Collect',
      startBreak: 'Stand down 5 min',
      skipOnce: 'Skip once',
      timeSpent: '{t} logged',
      whatsNext: 'Next: {x}',
      quietTitle: 'Radio silence',
      quietSub: 'Reminders are paused until {t}. Rest up, agent.',
      welcomeTitle: 'Back in the field',
      welcomeBonus: 'Clear one objective today: Back in the field pays {n} CR.',
      letsGo: 'Proceed',
      habitDone: '{x} confirmed',
      taskCleared: 'Operation complete',
      ofFour: 'that’s {n} of 4 objectives today',
    },
  },
  skyline: {
    themeName: 'Skyline',
    nav: { today: 'Patrol', books: 'Reading', games: 'Games', tasks: 'Cases', shop: 'Gear lab', more: 'More' },
    titles: {
      today: 'Patrol',
      tasks: 'Case file',
      books: 'Reading',
      games: 'Games',
      shop: 'Gear lab',
      achievements: 'Headlines',
      settings: 'Settings',
      more: 'More',
    },
    habits: 'Rounds',
    habitNames: { walk: 'Walk {n} steps', pushups: 'Push-ups', plank: '1-min plank', read: 'Read {n} pages' },
    ruleLine: '3 keep the run · 4 = bonus',
    newTask: 'New case',
    points: 'tokens',
    pointsLong: 'tokens',
    pointsAmount: '{n} tokens',
    chapter: 'Night {n}',
    sectionEyebrow: 'Case file /',
    nowFrom: 'Now, from {box}',
    notYet: 'Not yet',
    streak: 'run',
    freeze: 'run shield',
    freezes: 'Shields',
    repair: 'run repair',
    done: 'DONE',
    doneState: 'Done',
    brainDump: 'Tip line',
    level: 'Rank',
    boxes: ['Emergency', 'Big case', 'Quick save', 'Cold case'],
    stat: { streak: 'Best run', points: 'Tokens', freezes: 'Shields' },
    cancel: 'Cancel',
    saveTask: 'Add to {box}',
    breakItUp: 'Break it up',
    stepsLabel: 'Steps',
    stepWord: 'step',
    addStep: 'Add a step',
    nextStepPlaceholder: 'Type the next step',
    stepsHelp: 'You type the steps. Keep step 1 tiny. Drag to reorder, swipe to remove. Each step done is +5 XP.',
    nextStep: 'Next step',
    taskTitleLabel: 'What’s the case?',
    streakDays: 'nights on patrol',
    characterName: 'Your partner',
    ringsTitle: 'Rounds',
    ringRule: 'Three keeps the run going. All four adds {n} tokens.',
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
      habitLeft: '{n} more ticks the round.',
      habitDone: 'Round done. Extra pages still earn.',
      addBook: 'Add a book',
      finished: 'Finished',
      finishBook: 'Finished it',
      doneBy: 'done by {date}',
      empty: 'Nothing on the go. Add the book you are reading and log pages here.',
    },
    games: {
      nowPlaying: 'Now playing',
      upNext: 'Backlog',
      finished: 'Finished',
      year: 'Finished this year: {n}',
      addGame: 'Add a game',
      finishGame: 'Finished it',
      logged: '{h} h played',
      toBeat: '~{h} h main story',
      noHours: 'Main story length not set',
      pays: 'finish pays {pts}',
      startSession: 'Log a session',
      stopSession: 'Stop session',
      bedtime: 'Still playing after midnight? A nudge comes at 11:30 pm so tomorrow’s run stays safe.',
      empty: 'Nothing playing. Add the game you are on and log your time here.',
    },
    special: { jobs: 'cases', job: 'case' },
    boxFull: '{box} is full',
    park: 'Move to Cold case',
    parked: 'In Cold case',
    startFocus: 'Start focus',
    shopEyebrow: 'Spend your tokens',
    rewardsTitle: 'Real rewards',
    claim: 'Claim',
    powerUps: 'Gear',
    milestones: 'Run milestones',
    badgesTitle: 'Front pages',
    hiddenBadge: 'Sealed case · ???',
    hiddenBadgeHint: 'Hidden until cracked',
    unlocked: 'Made the headlines',
    freezeUsed: 'Shield used — run safe.',
    fullDay: 'Full patrol bonus',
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
    panel: {
      header: 'Patrol radio · drag to move',
      nowLabel: 'Now · {box}',
      upNext: 'Up next',
      upNextMore: 'Up next · {n} more tonight',
      plus10: '+10 min',
      capture: 'Tip line… (Ctrl+Shift+Space)',
      captured: 'Saved to the tip line',
      workLeft: 'Shift · {t} left',
      workBefore: 'Shift starts at {t}',
      workAfter: 'Shift done',
      breakIn: 'Break in {t}',
      breakNow: 'Break time',
      stepOf: 'Step {i} of {n} · {s}',
      allStepsDone: 'All steps done · tap Done to close the case',
      habitSub: 'Tap Done when it’s done',
      clear: 'No open cases. Add one or take five.',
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
      pickTitle: 'Which file?',
      save: 'Open case',
      skip: 'Skip · {box}',
      saved: 'Filed under {box}',
      savedNote: '{box} is full · kept on the tip line',
      full: '{box} is full. Pick another file.',
    },
    time: { title: 'Time on cases', total: '{t} on cases', none: 'No timers yet. Start one from a case or the panel.' },
    widgets: {
      yourDay: 'Your night',
      thisWeek: 'This week',
      todayOf: 'Tonight: {n} of 4',
      weekNote: 'Filled: all four. Outline: three, run kept.',
      upNextLabel: 'Next case',
      upNextOf: 'Next case, {i} of {n}',
      later: 'Later',
      reading: 'Reading',
      playing: 'Games',
      tapToLog: 'Tap to log pages or time',
      stepsToGo: '{n} steps to go',
      stepsDone: 'Patrol walked',
      ofTarget: 'of {n}',
      dumpLine: 'Got a tip? Drop it, sort it later.',
      focusLeft: '{t} left',
      focusRun: 'On the case',
      idle: 'No timer running',
      stop: 'Stop',
      xpToNext: '{n} XP to rank {next}',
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
      timeSpent: '{t} on the case',
      whatsNext: 'Next up: {x}',
      quietTitle: 'Off duty',
      quietSub: 'Reminders are paused until {t}. The city can wait.',
      welcomeTitle: 'Back on the beat',
      welcomeBonus: 'Close one round today and Back on the beat pays {n} tokens.',
      letsGo: 'Let’s roll',
      habitDone: '{x} done!',
      taskCleared: 'Case closed',
      ofFour: 'that’s {n} of 4 rounds today',
    },
  },
  frontier: {
    themeName: 'Frontier',
    nav: { today: 'Journal', books: 'Library', games: 'Saloon', tasks: 'Ledger', shop: 'Store', more: 'More' },
    titles: {
      today: 'Journal',
      tasks: 'Ledger',
      books: 'Library',
      games: 'Saloon',
      shop: 'General store',
      achievements: 'Honours',
      settings: 'Camp',
      more: 'More',
    },
    habits: 'Chores',
    habitNames: { walk: 'Walk {n} steps', pushups: 'Push-ups', plank: '1-min plank', read: 'Read {n} pages' },
    ruleLine: '3 keep the trail · 4 = bonus',
    newTask: 'New entry',
    points: 'dollars',
    pointsLong: 'dollars',
    pointsAmount: '${n}',
    chapter: 'Chapter {n}',
    sectionEyebrow: 'Chapter /',
    nowFrom: 'Now, from {box}',
    notYet: 'Not yet',
    streak: 'trail',
    freeze: 'rest day',
    freezes: 'Rest days',
    repair: 'trail repair',
    done: 'DONE',
    doneState: 'Done',
    brainDump: 'Notebook',
    level: 'Honour',
    boxes: ['Today’s job', 'Long ride', 'Odd job', 'Saddlebag'],
    stat: { streak: 'Trail', points: 'Dollars', freezes: 'Rest days' },
    cancel: 'Cancel',
    saveTask: 'Add to {box}',
    breakItUp: 'Break it up',
    stepsLabel: 'Steps',
    stepWord: 'step',
    addStep: 'Add a step',
    nextStepPlaceholder: 'Write the next step',
    stepsHelp: 'You write the steps. Keep step 1 tiny. Drag to reorder, swipe to remove. Each step done is +5 XP.',
    nextStep: 'Next step',
    taskTitleLabel: 'What needs doing?',
    streakDays: 'days on the trail',
    characterName: 'Your partner',
    ringsTitle: 'Chores',
    ringRule: 'Three keeps the trail going. All four adds ${n}.',
    habitShort: { walk: 'Steps', pushups: 'Push-ups', plank: 'Plank', read: 'Read' },
    tapWhenDone: 'Tap when done',
    doneAction: '{x} done',
    remindLater: 'Remind me in 10',
    boxCaption: 'Top row matters more. Right side is due sooner.',
    roomFor: 'Room for {n} more',
    books: {
      nowReading: 'Now reading',
      upNext: 'On the shelf',
      year: '{n} of {goal} this year',
      habitLeft: '{n} more ticks the chore.',
      habitDone: 'Chore done. Extra pages still earn.',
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
      logged: '{h} h ridden',
      toBeat: 'About {h} h to the end',
      noHours: 'Length not set',
      pays: 'finish pays {pts}',
      startSession: 'Start session',
      stopSession: 'Stop session',
      bedtime: 'Riding past midnight? A nudge comes at 11:30 pm so tomorrow’s chores stay on track.',
      empty: 'Nothing on the trail. Add the game you are playing and log your time here.',
    },
    special: { jobs: 'entries', job: 'entry' },
    boxFull: '{box} is full',
    park: 'Put in the saddlebag',
    parked: 'In the saddlebag',
    startFocus: 'Start focus',
    shopEyebrow: 'Spend your dollars',
    rewardsTitle: 'Real rewards',
    claim: 'Buy',
    powerUps: 'Supplies',
    milestones: 'Trail milestones',
    badgesTitle: 'Honours',
    hiddenBadge: 'Unwritten · ???',
    hiddenBadgeHint: 'Hidden until earned',
    unlocked: 'Honour earned',
    freezeUsed: 'Rest day used — trail safe.',
    fullDay: 'Full day bonus',
    badges: {
      comeback: { name: 'Back in the saddle', desc: 'Came back the day after a miss' },
      first_book: { name: 'First chapter', desc: 'Finish your first book' },
      bookworm: { name: 'Well read', desc: 'Finish 10 books' },
      million_steps: { name: 'The long trail', desc: '1,000,000 lifetime steps' },
      game_finisher: { name: 'Tall tales', desc: 'Finish 5 games' },
      clean_desk_20: { name: 'Clean ledger ×20', desc: 'Days with every work task cleared' },
      do_first_100: { name: 'Hard worker', desc: 'Finish 100 of today’s jobs' },
      early_bird: { name: 'Up with the sun', desc: 'All 4 chores before noon, 10 times' },
      night_owl_reformed: { name: 'Early to bed', desc: '7 nights in a row with no gaming after midnight' },
      full_week: { name: 'Perfect week', desc: '7 full days in a row' },
    },
    panel: {
      header: 'Drag to move',
      nowLabel: 'Now · {box}',
      upNext: 'Up next',
      upNextMore: 'Up next · {n} more today',
      plus10: '+10 min',
      capture: 'Notebook… (Ctrl+Shift+Space)',
      captured: 'Written in the notebook',
      workLeft: 'Work day · {t} left',
      workBefore: 'Work starts at {t}',
      workAfter: 'Work day done',
      breakIn: 'Break in {t}',
      breakNow: 'Rest the horses',
      stepOf: 'Step {i} of {n} · {s}',
      allStepsDone: 'All steps done · tap Done to finish',
      habitSub: 'Tap Done when it’s done',
      clear: 'Ledger’s clear. Add an entry or rest a while.',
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
      pickTitle: 'Which page?',
      save: 'Write entry',
      skip: 'Skip · {box}',
      saved: 'Written under {box}',
      savedNote: '{box} is full · kept in the notebook',
      full: '{box} is full. Pick another page.',
    },
    time: { title: 'Hours on the ledger', total: '{t} on the ledger', none: 'No timers yet. Start one from an entry or the panel.' },
    widgets: {
      yourDay: 'Your day',
      thisWeek: 'This week',
      todayOf: 'Today: {n} of 4',
      weekNote: 'Filled: all four. Outline: three, trail kept.',
      upNextLabel: 'Next chore',
      upNextOf: 'Next chore, {i} of {n}',
      later: 'Later',
      reading: 'Reading',
      playing: 'Playing',
      tapToLog: 'Tap to log pages or time',
      stepsToGo: '{n} steps to go',
      stepsDone: 'Walk done',
      ofTarget: 'of {n}',
      dumpLine: 'Got a thought? Jot it down, sort it later.',
      focusLeft: '{t} left',
      focusRun: 'On the job',
      idle: 'No timer running',
      stop: 'Stop',
      xpToNext: '{n} XP to Honour {next}',
      openSome: '{n} of {total} open, next: {title}',
      allClear: 'All clear',
      logPages: 'Log pages',
    },
    moments: {
      nice: 'Much obliged',
      undo: 'Undo',
      collect: 'Collect',
      startBreak: 'Rest 5 min',
      skipOnce: 'Skip once',
      timeSpent: '{t} of honest work',
      whatsNext: 'Next: {x}',
      quietTitle: 'Camp is quiet',
      quietSub: 'Reminders are paused until {t}. Rest easy.',
      welcomeTitle: 'Back in the saddle',
      welcomeBonus: 'Do one chore today and Back in the saddle pays ${n}.',
      letsGo: 'Ride on',
      habitDone: '{x} done!',
      taskCleared: 'Entry settled',
      ofFour: 'that’s {n} of 4 chores today',
    },
  },
};

/** Fill {key} placeholders in a vocabulary string. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
