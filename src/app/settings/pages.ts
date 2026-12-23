// Every page of Settings, and every setting by its name, for the menu, "Add or find anything" and old links.
import type { IconName } from '../../components/Icon';

export type PageId = 'account' | 'look' | 'day' | 'habits' | 'reminders' | 'calendar' | 'device' | 'watch' | 'backup' | 'problem' | 'about' | 'fresh';
export const pageTo = (id: PageId) => `/me/settings/${id}`;

/** The rows of the front page, in order. */
export const MENU: { id: PageId; icon: IconName; title: string; on?: 'phone' }[] = [
  { id: 'look', icon: 'brush', title: 'Look' },
  { id: 'day', icon: 'sun', title: 'My day' },
  { id: 'habits', icon: 'steps', title: 'Habits and steps' },
  { id: 'reminders', icon: 'bell', title: 'Reminders and focus' },
  { id: 'calendar', icon: 'cal', title: 'Calendar' },
  { id: 'device', icon: 'phone', title: 'This phone' },
  { id: 'watch', icon: 'watch', title: 'Watch', on: 'phone' },
];
/** The three words at the bottom. */
export const BOTTOM: { id: PageId; title: string }[] = [
  { id: 'backup', title: 'Back up' },
  { id: 'problem', title: 'Report a problem' },
  { id: 'about', title: 'About' },
];

/** Links from before Phase 9 (?go=focus) and where their settings are now. */
export const OLD_GROUPS: Record<string, string> = {
  look: pageTo('look'),
  day: pageTo('day'),
  focus: pageTo('reminders'),
  habits: pageTo('habits'),
  people: '/us/notes',
  account: pageTo('account'),
  desktop: pageTo('device'),
  testing: pageTo('about'),
};

/** What you can look for: the setting's name now, where it is, and other words for it (its old name too). */
export const FIND: { title: string; to: string; also: string; note?: string; on?: 'phone' | 'laptop' }[] = [
  { title: 'Theme', to: pageTo('look'), also: 'look colours world vice nights skyline first light' },
  { title: 'Sounds', to: pageTo('look'), also: 'mute noise' },
  { title: 'Cute moments', to: pageTo('look'), also: 'ro ar play today' },
  { title: 'Less motion', to: pageTo('look'), also: 'reduce motion and sparkle animation' },
  { title: 'My day', to: pageTo('day'), also: 'quiet hours work hours wake sleep work days weekends' },
  { title: 'When a new day starts', to: pageTo('day'), also: 'day rolls over at day starts at rollover midnight' },
  { title: 'Steps target', to: pageTo('habits'), also: 'habits walk samsung health' },
  { title: 'Pages target', to: pageTo('habits'), also: 'habits reading books read' },
  { title: 'Steps check', to: pageTo('habits'), also: 'what is wrong health connect settings permission samsung health', on: 'phone' },
  { title: 'Streak rule', to: pageTo('habits'), also: 'push-ups plank three of four' },
  { title: 'How often to nudge', to: pageTo('reminders'), also: 'nudge style gentle normal often persistent notifications reminders' },
  { title: 'Quiet while I sleep', to: pageTo('reminders'), also: 'quiet hours do not disturb' },
  { title: 'Bedtime reminder', to: pageTo('reminders'), also: 'sleep notification' },
  { title: 'Reminders for special days and trips', to: pageTo('reminders'), also: 'birthday date day movie night plans' },
  { title: 'Focus timer and breaks', to: pageTo('reminders'), also: 'minutes break reminder' },
  { title: 'Google Calendar', to: pageTo('calendar'), also: 'calendars show events personal work holidays birthdays' },
  { title: 'Where new plans go', to: pageTo('calendar'), also: 'google calendar add plans' },
  { title: 'Hide event titles on the lock screen', to: pageTo('calendar'), also: 'calendar widgets private' },
  { title: 'Phone notifications', to: pageTo('device'), also: 'permission allow turn on', on: 'phone' },
  { title: 'App icon', to: pageTo('device'), also: 'follows my theme special days', on: 'phone' },
  { title: 'Widgets', to: pageTo('device'), also: 'home screen add', on: 'phone' },
  { title: 'Quick note', to: pageTo('device'), also: 'side button lock screen capture' },
  { title: 'Watch', to: pageTo('watch'), also: 'watch face round trip galaxy send to my watch plans', on: 'phone' },
  { title: 'Start with Windows', to: pageTo('device'), also: 'desktop laptop autostart', on: 'laptop' },
  { title: 'Floating panel', to: pageTo('device'), also: 'desktop laptop show', on: 'laptop' },
  { title: 'Account and sync', to: pageTo('account'), also: 'sign in out email sync between devices sync now' },
  { title: 'Back up', to: pageTo('backup'), also: 'export all data import restore file' },
  { title: 'Report a problem', to: pageTo('problem'), also: 'error bug wrong help' },
  { title: 'About', to: pageTo('about'), also: 'version testing sample days' },
  { title: 'Start fresh', to: pageTo('fresh'), also: 'reset local data delete everything clear begin again', note: 'About' },
  { title: 'Partner’s name', to: '/us/notes', also: 'people', note: 'Us' },
];
