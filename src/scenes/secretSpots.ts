// Where each little secret is in each picture (docs/DESIGN.md "The little secrets"). Some are part of the
// drawing already: there only the tap counts. The others are laid on where the picture has room.
// In the drawing's own units: 390 wide on the phone, 1440 wide on the laptop.
import type { Picture } from '../rules/scene';
import type { Device } from './pictures';

export interface Spot {
  /** The middle, and what it stands on (`drawn`: its middle too). */
  x: number;
  y: number;
  /** Its width; the size of the tap where it is drawn already. */
  w: number;
  /** The file in art/ui, without "secret-". */
  img: string | null;
  /** It hangs from the top, on a thread. */
  thread?: boolean;
}
type At = readonly [x: number, y: number, w: number];
type Win = readonly [x: number, y: number, w: number, h: number];
type Per<T> = Partial<Record<Picture, T>>;

/** The clearest window of each room. */
const WINDOW: Record<Device, Per<Win>> = {
  phone: { work: [25, 130, 105, 125], call: [25, 130, 105, 125], read: [22, 130, 93, 110], home: [205, 122, 145, 150], sleep: [225, 122, 130, 128], eat: [253, 130, 110, 122], pushups: [250, 130, 112, 125], pack: [262, 122, 103, 122] },
  laptop: { work: [1030, 115, 205, 190], call: [1030, 115, 205, 190], read: [232, 115, 222, 190], game: [205, 118, 200, 185], home: [750, 110, 175, 190], sleep: [1030, 118, 205, 190], eat: [1030, 115, 205, 190], pushups: [205, 112, 200, 190], pack: [1030, 115, 205, 190], plan: [1030, 115, 205, 190], gym: [55, 112, 170, 160] },
};
/** In a window: x and y as parts of it, the width as a part of its width. */
const IN: Partial<Record<string, At>> = {
  painted_egg: [0.82, 0.67, 0.13],
  two_am_visitor: [0.74, 0.5, 0.3],
  jet_ski_dog: [0.72, 0.84, 0.36],
  alligator_hat: [0.3, 0.98, 0.46],
  ledge_pizza: [0.3, 1.03, 0.42],
  two_of_them: [0.42, 0.62, 0.26],
  getaway_car: [0.3, 0.97, 0.5],
};

/** Laid on, outside of a window. */
const LAID: Record<Device, Partial<Record<string, Per<At>>>> = {
  phone: {
    painted_egg: { steps: [226, 262, 22], game: [352, 233, 20] },
    two_am_visitor: { walk: [60, 210, 46], coffee: [290, 230, 46], steps: [320, 236, 46], date: [212, 120, 40], game: [246, 226, 48] },
    jet_ski_dog: { game: [80, 192, 34], work: [82, 236, 36], read: [60, 217, 34], home: [274, 246, 46], walk: [58, 330, 56], coffee: [292, 330, 56], steps: [226, 292, 46], rest: [318, 350, 52], date: [350, 340, 50] },
    alligator_hat: { read: [48, 237, 36], home: [318, 271, 54], rest: [44, 346, 54], game: [60, 256, 62], mentor: [262, 188, 66], chai: [262, 150, 50], plan: [288, 130, 66], walk: [318, 434, 62], coffee: [62, 434, 62], steps: [52, 434, 58], date: [48, 434, 58] },
    thread_spider: { work: [300, 150, 32], call: [225, 122, 30], game: [262, 214, 32], eat: [212, 150, 32], mentor: [40, 196, 32], chai: [60, 190, 32], plan: [100, 170, 32], walk: [62, 190, 32], coffee: [62, 180, 32], steps: [212, 176, 32], rest: [60, 170, 32], date: [212, 170, 32] },
    upside_down: { work: [316, 212, 74], call: [68, 300, 74], read: [262, 236, 74], game: [252, 238, 74], home: [52, 300, 74], eat: [66, 250, 74], sleep: [78, 240, 74], pushups: [160, 246, 74], pack: [48, 320, 74], plan: [70, 262, 74], mentor: [36, 280, 66], chai: [56, 280, 74], walk: [58, 270, 74], coffee: [292, 260, 74], steps: [300, 250, 74], rest: [52, 270, 74], date: [212, 140, 60], gym: [330, 240, 70] },
    photo_of_the_day: { call: [66, 332, 46], read: [270, 246, 46], home: [66, 262, 48], game: [212, 208, 42], sleep: [84, 226, 46], eat: [52, 232, 46], pushups: [150, 232, 46], plan: [62, 232, 48] },
    ledge_pizza: { read: [48, 243, 36], home: [326, 281, 44], walk: [318, 279, 44], coffee: [62, 279, 44], steps: [232, 279, 44], date: [350, 279, 40], plan: [330, 130, 44], mentor: [340, 298, 34], game: [60, 255, 44] },
    two_of_them: { walk: [262, 142, 44], coffee: [262, 130, 44], steps: [212, 172, 44], rest: [70, 160, 44], date: [212, 128, 42], mentor: [40, 190, 40], chai: [60, 180, 40], game: [81, 184, 30] },
    getaway_car: { read: [48, 237, 44], home: [316, 270, 62], walk: [276, 303, 62], coffee: [282, 303, 62], steps: [236, 303, 56], rest: [340, 352, 56], date: [336, 303, 56], game: [346, 298, 46], plan: [270, 130, 48] },
  },
  laptop: {
    painted_egg: { steps: [1180, 290, 34], coffee: [1160, 290, 34], date: [1010, 290, 34] },
    two_am_visitor: { walk: [1240, 250, 84], coffee: [860, 270, 84], steps: [1000, 270, 84], date: [1290, 250, 84] },
    jet_ski_dog: { walk: [1160, 400, 96], coffee: [900, 400, 96], steps: [1000, 400, 96], rest: [1130, 430, 96] },
    alligator_hat: { game: [1130, 150, 104], mentor: [1172, 146, 104], chai: [1172, 146, 104], walk: [900, 500, 110], coffee: [860, 500, 110], steps: [1080, 500, 110], date: [1000, 500, 110] },
    thread_spider: { work: [1290, 150, 40], call: [450, 200, 40], eat: [500, 210, 40], mentor: [470, 220, 40], chai: [1200, 210, 40], plan: [480, 210, 40], walk: [500, 190, 40], coffee: [560, 200, 40], steps: [450, 200, 40], rest: [450, 200, 40], date: [480, 200, 40], gym: [960, 200, 40] },
    upside_down: { work: [446, 330, 110], call: [440, 330, 110], read: [520, 330, 100], game: [470, 330, 100], home: [1010, 330, 110], eat: [470, 330, 110], sleep: [430, 330, 110], pushups: [560, 330, 110], pack: [430, 330, 110], plan: [500, 330, 110], mentor: [460, 330, 110], chai: [460, 330, 110], walk: [500, 330, 110], coffee: [560, 330, 110], steps: [400, 330, 110], rest: [440, 330, 110], date: [460, 330, 110], gym: [1000, 330, 110] },
    photo_of_the_day: { call: [440, 260, 74], read: [1000, 290, 70], home: [1010, 230, 74], game: [760, 250, 60], sleep: [450, 240, 74], eat: [470, 240, 74], pushups: [560, 250, 74], pack: [440, 250, 70], plan: [500, 250, 74] },
    ledge_pizza: { walk: [900, 305, 74], coffee: [1200, 305, 74], steps: [1300, 305, 74], date: [420, 305, 74], rest: [955, 480, 66], game: [330, 306, 60] },
    two_of_them: { walk: [1000, 200, 84], coffee: [560, 200, 84], steps: [1000, 200, 84], rest: [420, 200, 84], date: [1000, 200, 84], mentor: [420, 200, 84], chai: [1100, 200, 84] },
    getaway_car: { walk: [1180, 338, 120], coffee: [1060, 338, 120], steps: [1160, 338, 120], rest: [1100, 412, 110], date: [1160, 338, 120] },
  },
};

/** Part of the picture already: where to tap. */
const DRAWN: Record<Device, Partial<Record<string, Per<At>>>> = {
  phone: {
    painted_egg: { walk: [118, 180, 48], coffee: [118, 200, 48], rest: [118, 200, 48], gym: [330, 180, 48] },
    two_am_visitor: { sleep: [323, 160, 52], rest: [337, 146, 56] },
    photo_of_the_day: { work: [218, 164, 56] },
    ledge_pizza: { eat: [346, 282, 50], rest: [345, 402, 50] },
    thread_spider: { read: [195, 146, 44], home: [103, 150, 44], sleep: [150, 192, 44], pushups: [195, 160, 44], pack: [200, 154, 44] },
    dressed_up: { work: [150, 225, 66], call: [175, 210, 70], read: [125, 225, 66], game: [140, 232, 66], home: [170, 200, 70], eat: [145, 226, 66], sleep: [85, 310, 60], pushups: [90, 310, 70], pack: [155, 205, 66], plan: [155, 205, 66], walk: [172, 205, 70], coffee: [172, 205, 66], steps: [105, 205, 70], rest: [130, 275, 66], date: [130, 205, 66], gym: [175, 220, 66] },
  },
  laptop: {
    painted_egg: { walk: [630, 180, 60], coffee: [630, 180, 60], rest: [632, 210, 60], gym: [905, 190, 60] },
    two_am_visitor: { sleep: [885, 164, 70], rest: [905, 146, 80] },
    jet_ski_dog: { date: [400, 395, 90] },
    alligator_hat: { work: [310, 128, 110], home: [905, 508, 90], read: [530, 504, 90], sleep: [858, 506, 90], rest: [540, 494, 80] },
    photo_of_the_day: { work: [758, 164, 80] },
    ledge_pizza: { eat: [942, 316, 70], rest: [955, 480, 80] },
    thread_spider: { read: [730, 142, 56], game: [168, 202, 56], home: [610, 146, 56], sleep: [672, 200, 56], pushups: [730, 160, 56], pack: [735, 152, 56] },
    briefcase: { read: [525, 490, 90], home: [825, 490, 90], sleep: [862, 500, 70], mentor: [920, 486, 90], chai: [925, 486, 90], rest: [930, 488, 90], date: [408, 492, 80] },
    dressed_up: { work: [670, 235, 100], call: [700, 240, 100], read: [670, 260, 100], game: [680, 260, 100], home: [700, 240, 100], eat: [690, 270, 100], sleep: [600, 350, 90], pushups: [600, 370, 110], pack: [680, 240, 100], plan: [690, 230, 100], walk: [700, 230, 100], coffee: [700, 230, 100], steps: [620, 220, 100], rest: [650, 350, 100], date: [660, 230, 100], gym: [710, 250, 100] },
  },
};

/** The briefcase stands somewhere else each week. */
const CASE: Record<Device, Per<readonly At[]>> = {
  phone: {
    work: [[70, 257, 34], [354, 206, 26]],
    call: [[70, 262, 34]],
    read: [[52, 243, 32], [294, 180, 22]],
    home: [[326, 281, 38], [100, 170, 26]],
    game: [[40, 254, 38], [348, 181, 20]],
    eat: [[308, 257, 34], [354, 293, 30]],
    sleep: [[288, 253, 36], [30, 252, 34]],
    pushups: [[306, 257, 36]],
    pack: [[318, 249, 34]],
    plan: [[240, 129, 34], [340, 129, 34]],
    mentor: [[300, 181, 32], [220, 181, 32]],
    chai: [[96, 238, 20], [56, 132, 32]],
    walk: [[282, 303, 36], [80, 303, 36]],
    coffee: [[262, 303, 36], [60, 303, 36]],
    steps: [[226, 303, 36], [40, 303, 34]],
    rest: [[60, 348, 36], [340, 348, 36]],
    date: [[352, 303, 36], [36, 303, 34]],
  },
  laptop: {
    work: [[1130, 306, 60], [1020, 500, 70], [270, 146, 60], [850, 500, 70]],
    call: [[1130, 306, 60], [860, 500, 70], [270, 146, 60], [430, 500, 70]],
    game: [[300, 306, 60], [1120, 146, 60], [430, 500, 70], [980, 500, 70]],
    eat: [[1130, 306, 60], [880, 500, 70], [280, 146, 60], [1000, 500, 70]],
    pushups: [[300, 306, 60], [1130, 146, 60], [450, 510, 70], [980, 510, 70]],
    pack: [[1130, 306, 60], [240, 146, 60], [450, 500, 70], [1100, 500, 70]],
    plan: [[1130, 306, 60], [280, 146, 60], [830, 500, 70], [470, 500, 70]],
    walk: [[1180, 338, 60], [560, 338, 60], [860, 500, 70], [440, 500, 70]],
    coffee: [[1060, 338, 60], [480, 338, 60], [860, 500, 70], [500, 500, 70]],
    steps: [[1180, 338, 60], [380, 338, 60], [1060, 500, 70], [430, 500, 70]],
    gym: [[140, 274, 56], [1160, 274, 56], [470, 500, 70], [1010, 500, 70]],
  },
};

/** The drawing of each. */
const IMG: Record<string, string> = { painted_egg: 'tower', two_am_visitor: 'ufo', jet_ski_dog: 'jet', upside_down: 'hang', photo_of_the_day: 'polas', ledge_pizza: 'pizza', two_of_them: 'two', briefcase: 'case', getaway_car: 'coupe' };
const THREAD = new Set(['thread_spider', 'upside_down']);

/** Where a secret is in this picture, or null: it is not in this one. `hat` and `spot`: rules/secrets.ts. */
export function spotOf(code: string, picture: Picture, device: Device, hat: number, spot: number): Spot | null {
  const drawn = DRAWN[device][code]?.[picture];
  if (drawn) return { x: drawn[0], y: drawn[1], w: drawn[2], img: null };
  const img = code === 'alligator_hat' ? `gator-${hat}` : code === 'thread_spider' ? 'spider' : IMG[code];
  if (!img) return null;
  const place = (a: At): Spot => ({ x: a[0], y: a[1], w: a[2], img, ...(THREAD.has(code) && { thread: true }) });
  if (code === 'briefcase') {
    const all = CASE[device][picture];
    return all ? place(all[spot % all.length]) : null;
  }
  const laid = LAID[device][code]?.[picture];
  if (laid) return place(laid);
  const win = WINDOW[device][picture];
  const at = IN[code];
  return win && at ? place([win[0] + at[0] * win[2], win[1] + at[1] * win[3], at[2] * win[2]]) : null;
}
