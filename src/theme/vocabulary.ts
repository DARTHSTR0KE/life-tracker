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
  firstStepHint: string;
  addStep: string;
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
    firstStepHint: 'First step only is fine',
    addStep: 'Add step',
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
    cancel: 'Abort',
    saveTask: 'File as {box}',
    breakItUp: 'Phases',
    firstStepHint: 'First move is enough',
    addStep: 'Add phase',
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
  },
};

/** Fill {key} placeholders in a vocabulary string. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
