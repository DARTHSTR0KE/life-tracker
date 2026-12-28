// The small round picture on the right of a notification: what it is about (docs/FEATURE-ROUND-3B.md
// § 17). The phone opens art/round/<world>-<pic>.webp from the app's own files (Notes.kt).
import { soloOf } from './onlyMine';
import type { Note } from './notes';
import type { TimedPlan } from './planTime';
import { clockPicture, isCall, lightOf, planPicture, type Picture } from './scene';
import type { Light } from './sun';
import type { Who } from './who';

interface Named {
  id: string;
  title: string;
}
export interface NoteAbout {
  tasks: readonly Named[];
  plans: readonly (Named & TimedPlan & { who?: Who | null })[];
  events: readonly (Named & TimedPlan)[];
  /** Special days with a way to get there. quiet: nothing may say what it is. */
  outings: readonly { id: string; picture: Picture; quiet?: boolean }[];
  partner: string;
  /** "Only my own things" is on. */
  hidden: boolean;
  /** Day or night, as the app shows it at that time. */
  light: (at: number) => Light;
}
type About = Pick<Note, 'kind' | 'key' | 'target' | 'at' | 'habits' | 'buttons'> & { route?: string };

/** Of a habit, for the one offered first. The same in Notes.kt. */
export const habitPicture = (id: string | undefined): Picture => (id === 'read' ? 'read' : id === 'pushups' ? 'pushups' : id === 'walk' ? 'steps' : 'home');
/** "read-night": the mentor's round picture is him with his chai. */
export const roundName = (p: Picture, light: Light): string => `${p === 'mentor' ? 'chai' : p}-${lightOf(p, light)}`;

export function pictureOfNote(n: About, i: NoteAbout): Picture {
  const plan = (id: string | null) => {
    const p = i.plans.find((x) => x.id === id) ?? i.events.find((x) => x.id === id);
    return p ? (planPicture(p, i.partner) ?? (isCall(p.title) ? 'call' : 'plan')) : null;
  };
  const outing = () => {
    const o = i.outings.find((x) => n.key.includes(`:${x.id}:`));
    return o && !o.quiet ? o.picture : 'plan';
  };
  switch (n.kind) {
    case 'task':
    case 'ask':
    case 'held':
    case 'gap': {
      if (n.kind === 'gap' && n.route?.startsWith('/shelf/')) return 'read';
      const t = i.tasks.find((x) => x.id === n.target);
      return t ? clockPicture(t.title) : 'mentor';
    }
    case 'event':
    case 'meeting':
    case 'leave':
    case 'eve':
      return plan(n.target) ?? outing();
    case 'chapters':
      return 'read';
    case 'pack':
      return 'pack';
    case 'steps':
      return 'steps';
    case 'habits':
      return habitPicture(startOf(n));
    case 'bedtime':
      return 'sleep';
    case 'talk':
      return 'mentor';
    default:
      return 'plan';
  }
}
const startOf = (n: About): string | undefined => n.buttons[0]?.route?.split('=')[1]?.split(',')[0];

export const withPictures = (list: readonly Note[], i: NoteAbout): Note[] =>
  list.map((n) => {
    const p = pictureOfNote(n, i);
    return { ...n, pic: roundName(i.hidden ? soloOf(p) : p, i.light(n.at)) };
  });
