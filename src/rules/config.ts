/** Every tunable number from docs/RULES.md. Change numbers here only. */
export const RULES = {
  istOffsetMin: 330,
  defaultRolloverMin: 0,
  pointsPerLevel: 1000,

  habits: {
    walk: { pts: 50 },
    pushups: { pts: 30 },
    plank: { pts: 30 },
    read: { pts: 30 },
  },
  defaultTargets: { steps: 10_000, pages: 10 },
  /** The short clock, and when it suggests a pause. */
  clockMin: 20,
  breakAfterMin: 60,
  /** Missed days count for "Start small again" from here on, until he switches it himself (rules/again.ts). */
  smallAgainFrom: '2026-12-25' as string,
  extraPage: { pts: 2, maxPerDay: 50 },
  fullDay: { pts: 50 },

  streak: { doneThreshold: 3, fullThreshold: 4, freezeSlots: 2, freezeSlotsAfter50: 3, /** A freeze is earned with so many good days from Monday to Sunday. */ weekGood: 5, /** A streak comes back after a missed day once in so many days. */ backAgainDays: 14 },

  tasks: {
    byQuadrant: {
      1: 40,
      2: 30,
      /** Also today: up to `shortMin`. */
      3: 15,
      4: 5,
    } as Record<1 | 2 | 3 | 4, number>,
    /** Also today, longer than that. */
    also: { shortMin: 15, longer: 25 },
    step: 5,
    cleanDesk: { pts: 100 },
    clearHome: { pts: 50 },
    /** From before without a touch for so many days: it goes to Someday by itself. */
    tuckAfterDays: 5,
    estimates: [5, 15, 30, 45, 60] as const,
    /** Optional time chips on a step (Break it up). */
    stepTimes: [2, 5, 10, 15, 25] as const,
  },

  /** "I was there", once for each event and day. */
  meeting: { pts: 15 },

  book: { pts: 500 },
  /** Pace used for a book's projected finish date (the reading habit target). */
  booksPagesPerDay: 10,
  game: {
    ptsPerHour: 40,
    roundTo: 50,
    min: 300,
    max: 2500,
    /** A forgotten session timer counts at most this long. */
    sessionCapMin: 6 * 60,
    /** Playing in these hours counts as a late session (Night owl reformed), until My day says when he sleeps. */
    lateHours: { sleep: '00:00', wake: '05:00' },
    /** Games marked Playing at once (each with its own total; one timer runs at a time). */
    maxPlaying: 3,
    /** "Add time" on a day: at most this much in one entry. */
    addTimeMaxMin: 12 * 60,
  },

  /** Manga, manhwa and comics (rules/comics.ts). */
  comic: {
    /** What one counts for in the reading habit. */
    pages: { chapter: 5, issue: 10 },
    /** Finished: for each one read here. */
    finish: { each: 10, min: 50, max: 500 },
    /** More than this many waiting: only the next one is named. */
    few: 9,
    /** New ones are asked for at most this often, and for so many at a time. */
    askHours: 6,
    askMax: 20,
  },

  /** What an hour of double XP cost: one that still ran is paid back (docs/FEATURE-ROUND-4.md § 15). */
  doubleXpPaid: 250,
  defaultRewards: [
    { name: 'Good food order', cost: 600 },
    { name: 'New game', cost: 4000 },
  ],
  treatFactor: 0.5,

  earlyBirdBeforeMin: 12 * 60,

  /** Phone local notifications (Phase 4). Clock times are India time. */
  notifications: {
    bedtime: '23:30',
    /** "Still open today", until he picks another time. */
    evening: '21:30',
    /** Special-day reminders are scheduled this many days ahead (rebuilt on every open). */
    planAheadDays: 14,
    /** "N days before" reminders without their own time. */
    defaultReminderTime: '09:00',
    /** Birthday reminders at this time the evening before may ring in quiet hours (wish at midnight). */
    birthdayEveTime: '23:30',
  },

  /** Health Connect steps (Phase 4). */
  health: {
    /** Read steps this often while the app is open, and in the background where allowed. */
    refreshMin: 15,
  },

  /** Desktop floating panel. */
  panel: {
    /** × hides the panel for this long, then the pill comes back. */
    hideMin: 30,
    /** Focus sessions closer together than this count as one continuous run (break reminder). */
    focusGapMin: 5,
    /** "Pause nudges" from the tray. */
    pauseNudgesMin: 60,
    /** Tasks in the panel's Switch list. */
    switchMax: 8,
    /** Timer chips on NOW when a task has no estimate (min). */
    timerChips: [10, 25, 45],
  },

  /** Time tracking (Phase 4b): focus sessions per task. */
  time: {
    /** A timer left running is counted at most this long past its planned end. */
    overrunMaxMin: 30,
    /** Weeks start on Monday. */
    weekStartsOn: 1,
  },

  /** The yearly wrap (rules/year.ts). */
  wrap: {
    /** Nothing from before this year is ever in one. */
    firstYear: 2027,
    /** It opens by itself from here on 31 December, and for so many days after. */
    opensAt: 18 * 60,
    opensDays: 31,
    /** A picture is left out with less than this. */
    least: { days: 10, tasks: 10, slips: 5, weeks: 4, km: 100, nights: 20, playMin: 60, pages: 100 },
    stepsPerKm: 1400,
    /** So many of the moments he kept are shown with their words. */
    moments: 3,
    /** From Mumbai to Goa along the drawn coast. */
    wayKm: 590,
    /** Hours with at least this share of the most are in colour. */
    barTop: 0.8,
    /** A month needs so many nights before it is called the one with the fewest or the most. */
    monthNights: 10,
    /** So many days without anything, and the next one is coming back. */
    awayDays: 3,
    /** The name of the year: the first that is reached. */
    names: { back: 12, steps: 3_000_000, books: 12, out: 40, tasks: 400, doneDays: 200, sleepShare: 2 / 3, playMin: 200 * 60, ideas: 6 },
  },
} as const;

export type Quadrant = 1 | 2 | 3 | 4;
