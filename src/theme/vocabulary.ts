export type ThemeId = 'vice' | 'firstlight';

export const THEMES: readonly ThemeId[] = ['vice', 'firstlight'];

/** Every user-facing word that differs between themes. Screens must read from here. */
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
  newTask: string;
  points: string;
  pointsLong: string;
  streak: string;
  freeze: string;
  repair: string;
  done: string;
  brainDump: string;
  level: string;
  boxes: readonly [string, string, string, string];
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
    newTask: 'New job',
    points: 'pts',
    pointsLong: 'cash',
    streak: 'streak',
    freeze: 'streak freeze',
    repair: 'streak repair',
    done: 'DONE',
    brainDump: 'Brain dump',
    level: 'Level',
    boxes: ['Do first', 'Plan it', 'Quick hit', 'Park it'],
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
    newTask: 'New operation',
    points: 'CR',
    pointsLong: 'credits',
    streak: 'cover',
    freeze: 'cover kit',
    repair: 'extraction',
    done: 'CONFIRM',
    brainDump: 'Field notes',
    level: 'Clearance',
    boxes: ['Priority', 'Strategy', 'Delegate', 'Cold storage'],
  },
};
