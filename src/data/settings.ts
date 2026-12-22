import { DEFAULT_APP_ICON, withIconDefaults, type AppIconSettings } from '../rules/appIcon';
import { RULES } from '../rules/config';
import type { NowPin } from '../rules/panel';
import { DEFAULT_PARTNER_NAME } from '../rules/partner';
import type { ThemeId } from '../theme/vocabulary';

export type NudgeStyle = 'gentle' | 'normal' | 'persistent';

export interface Settings {
  theme: ThemeId;
  targets: { steps: number; pages: number };
  nudgeStyle: NudgeStyle;
  quietHours: { start: string; end: string };
  focusMin: number;
  breakMin: number;
  workHours: { start: string; end: string };
  rolloverMin: number;
  reduceMotion: boolean;
  sounds: boolean;
  /** Random cute moments with the couple on Today (FEATURE-CHARACTERS-V2 "The couple"). */
  cuteMoments: boolean;
  treatFactor: number;
  yearBookGoal: number;
  /** The task you chose as NOW (panel and Today). Lives here so it syncs with the profile. */
  nowPin: NowPin | null;
  /** Partner's name, used for notes, special days and notifications (blank → Coony). */
  partnerName: string;
  /** App icon: follow the theme, keep one, or surprise me daily; occasion icons (FEATURE-APP-ICONS). */
  appIcon: AppIconSettings;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'vice',
  targets: { ...RULES.defaultTargets },
  nudgeStyle: 'gentle',
  quietHours: { start: '22:30', end: '07:30' },
  focusMin: 25,
  breakMin: 50,
  workHours: { start: '10:00', end: '19:00' },
  rolloverMin: RULES.defaultRolloverMin,
  reduceMotion: false,
  sounds: true,
  cuteMoments: true,
  treatFactor: RULES.treatFactor,
  yearBookGoal: 12,
  nowPin: null,
  partnerName: DEFAULT_PARTNER_NAME,
  appIcon: DEFAULT_APP_ICON,
};

export function withDefaults(s: Partial<Settings> | undefined): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    targets: { ...DEFAULT_SETTINGS.targets, ...s?.targets },
    quietHours: { ...DEFAULT_SETTINGS.quietHours, ...s?.quietHours },
    workHours: { ...DEFAULT_SETTINGS.workHours, ...s?.workHours },
    appIcon: withIconDefaults(s?.appIcon),
  };
}
