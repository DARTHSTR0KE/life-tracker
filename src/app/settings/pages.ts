// Every page of Settings, and every setting by its name, for the menu, "Add or find anything" and old links.
import type { IconName } from '../../components/Icon';

export type PageId = 'account' | 'look' | 'day' | 'habits' | 'reminders' | 'calendar' | 'device' | 'watch' | 'reach' | 'backup' | 'problem' | 'about' | 'fresh';
export const pageTo = (id: PageId) => `/me/settings/${id}`;

/** The rows of the front page, in order. */
export const MENU: { id: PageId; icon: IconName; title: string }[] = [
  { id: 'look', icon: 'brush', title: 'How it looks' },
  { id: 'day', icon: 'clock', title: 'My day' },
  { id: 'habits', icon: 'steps', title: 'Every day' },
  { id: 'reminders', icon: 'bell', title: 'Reminders and focus' },
  { id: 'calendar', icon: 'cal', title: 'Calendars' },
  { id: 'device', icon: 'phone', title: 'This phone' },
  { id: 'watch', icon: 'watch', title: 'Watch' },
];
/** Pages behind "More" on This phone. */
export const BEHIND: { id: PageId; title: string }[] = [
  { id: 'reach', title: 'Make sure it reaches me' },
  { id: 'account', title: 'Account and sync' },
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
  people: pageTo('account'),
  account: pageTo('account'),
  desktop: pageTo('device'),
  testing: pageTo('about'),
};

/** What you can look for: the setting's name now, where it is, and other words for it (its old name too). */
export const FIND: { title: string; to: string; also: string; note?: string; on?: 'phone' | 'laptop'; /** About the two of them: not there while only his own things show. */ two?: true }[] = [
  { title: 'World', to: pageTo('look'), also: 'theme how it looks look colours vice nights skyline first light' },
  { title: 'Day and night', to: pageTo('look'), also: 'dark mode light follows the sun always' },
  { title: 'Pictures move', to: pageTo('look'), also: 'reduce motion less motion animation film still' },
  { title: 'Less motion', to: pageTo('look'), also: 'reduce motion and sparkle animation' },
  { title: 'Little secrets', to: pageTo('look'), also: 'cute moments hidden pictures' },
  { title: 'Sounds', to: pageTo('look'), also: 'mute noise' },
  { title: 'Bigger words', to: pageTo('look'), also: 'large text size letters font' },
  { title: 'My day', to: pageTo('day'), also: 'quiet hours work hours wake sleep work days weekends' },
  { title: 'Lunch', to: pageTo('day'), also: 'break time food' },
  { title: 'Plan at most', to: pageTo('day'), also: 'how much of the day per cent free time' },
  { title: 'Ask me to close the day', to: pageTo('day'), also: 'evening good night when a new day starts day rolls over midnight' },
  { title: 'Steps', to: pageTo('habits'), also: 'steps target every day habits walk samsung health' },
  { title: 'Push-ups and plank', to: pageTo('habits'), also: 'habits how many seconds' },
  { title: 'Pages to read', to: pageTo('habits'), also: 'pages target habits reading books read' },
  { title: 'Rest day', to: pageTo('habits'), also: 'day off streak sunday' },
  { title: 'Start small again', to: pageTo('habits'), also: 'half after days off break' },
  { title: 'Steps check', to: pageTo('habits'), also: 'what is wrong health connect settings permission samsung health', on: 'phone' },
  { title: 'Streak rule', to: pageTo('habits'), also: 'push-ups plank three of four' },
  { title: 'How’s it going?', to: pageTo('reminders'), also: 'how often to nudge nudge style gentle normal often persistent notifications reminders at most a day never before meetings' },
  { title: 'Where I ask', to: pageTo('reminders'), also: 'pop-up watch buzz phone' },
  { title: 'Clock', to: pageTo('reminders'), also: 'focus timer and breaks minutes break reminder pause' },
  { title: 'Show the running clock', to: pageTo('reminders'), also: 'notification card time left progress timer', on: 'phone' },
  { title: 'Quiet while I sleep', to: pageTo('reminders'), also: 'quiet hours do not disturb' },
  { title: 'Bedtime', to: pageTo('reminders'), also: 'bedtime reminder sleep notification' },
  { title: 'Reminders for birthdays and plans', to: pageTo('reminders'), also: 'special days trips date day movie night' },
  { title: 'Calendars', to: pageTo('calendar'), also: 'google calendar show events personal work holidays birthdays' },
  { title: 'Where new plans go', to: pageTo('calendar'), also: 'google calendar add plans' },
  { title: 'Hide titles on the lock screen', to: pageTo('calendar'), also: 'calendar widgets private event' },
  { title: 'Notifications', to: pageTo('device'), also: 'phone notifications permission allow turn on', on: 'phone' },
  { title: 'Let it run in the background', to: pageTo('device'), also: 'battery unrestricted optimise closed hears the laptop', on: 'phone' },
  { title: 'Make sure it reaches me', to: pageTo('reach'), also: 'reminders silent not ringing late alarm battery never sleeping apps now bar live updates test send me a test fix', on: 'phone' },
  { title: 'Meetings, 5 minutes before', to: pageTo('reminders'), also: 'buzz before a meeting calendar call' },
  { title: 'When the watch can’t', to: pageTo('reminders'), also: 'phone rings instead charging bedtime do not disturb silent' },
  { title: 'The last five', to: pageTo('watch'), also: 'did it buzz log history rang silent', on: 'phone' },
  { title: 'App icon', to: pageTo('device'), also: 'follows my world festivals birthdays', on: 'phone' },
  { title: 'Widgets', to: pageTo('device'), also: 'home screen add', on: 'phone' },
  { title: 'Quick note', to: pageTo('device'), also: 'side button lock screen capture' },
  { title: 'Watch', to: pageTo('watch'), also: 'watch face round trip galaxy send to my watch plans buzz' },
  { title: 'Buzz my watch now', to: pageTo('watch'), also: 'test vibrate silent does not buzz ring', on: 'phone' },
  { title: 'The pop-up starts with Windows', to: pageTo('device'), also: 'start with windows desktop laptop autostart', on: 'laptop' },
  { title: 'The pop-up', to: pageTo('device'), also: 'floating panel desktop laptop show strip tiny small open see-through share my screen meeting hide keys shortcut ctrl shift', on: 'laptop' },
  { title: 'Sign out', to: pageTo('device'), also: 'sign in account' },
  { title: 'Account and sync', to: pageTo('account'), also: 'sign in out email sync between devices sync now' },
  { title: 'Save a copy', to: pageTo('backup'), also: 'back up export all data import restore file' },
  { title: 'Report a problem', to: pageTo('problem'), also: 'error bug wrong help' },
  { title: 'About', to: pageTo('about'), also: 'version testing sample days' },
  { title: 'Start fresh', to: pageTo('fresh'), also: 'reset local data delete everything clear begin again' },
  { title: 'Partner’s name', to: pageTo('account'), also: 'people girlfriend wife birthday', two: true },
];
