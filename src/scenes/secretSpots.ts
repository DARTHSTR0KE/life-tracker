// Where each little secret is in each picture (docs/DESIGN.md "The little secrets"). Some are part of the
// drawing already: there only the tap counts. The others are laid on where the picture has room.
// In the drawing's own units: 390 wide on the phone, 1440 wide on the laptop.
import type { Picture } from '../rules/scene';
import { briefcasePlace, findPlace } from '../rules/secrets';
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
  // Only the free middle, between the two cards of the planner.
  laptop: { work: [518, 118, 112, 166], call: [518, 120, 116, 166], read: [518, 118, 80, 150], home: [765, 112, 130, 178], sleep: [778, 118, 117, 170], eat: [812, 118, 84, 168], pushups: [812, 118, 84, 170], pack: [820, 118, 76, 172], gym: [522, 124, 88, 164] },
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
    painted_egg: { steps: [770, 285, 34], date: [475, 285, 34], game: [588, 200, 16] },
    two_am_visitor: { walk: [545, 230, 84], coffee: [580, 230, 84], steps: [500, 250, 84], rest: [740, 210, 84], date: [475, 220, 70], game: [485, 230, 70] },
    jet_ski_dog: { walk: [540, 420, 96], coffee: [830, 420, 96], steps: [500, 420, 96], rest: [845, 415, 90], date: [485, 420, 84], game: [588, 200, 42] },
    alligator_hat: { game: [545, 296, 80], mentor: [810, 196, 84], chai: [845, 314, 84], plan: [540, 462, 92], walk: [540, 445, 90], coffee: [590, 445, 90], steps: [490, 445, 90], rest: [850, 440, 90], date: [482, 445, 84] },
    thread_spider: { work: [765, 190, 40], call: [470, 210, 40], game: [735, 190, 40], eat: [500, 210, 40], mentor: [470, 220, 40], chai: [590, 220, 40], plan: [480, 210, 40], walk: [500, 190, 40], coffee: [560, 200, 40], steps: [465, 200, 40], rest: [470, 200, 40], date: [480, 200, 40], gym: [575, 200, 40] },
    upside_down: { work: [496, 330, 100], call: [496, 330, 100], read: [496, 330, 100], game: [496, 300, 100], home: [530, 330, 100], eat: [510, 330, 110], sleep: [565, 270, 90], pushups: [560, 330, 110], pack: [496, 330, 100], plan: [510, 330, 110], mentor: [500, 330, 100], chai: [500, 330, 100], walk: [540, 330, 110], coffee: [580, 330, 110], steps: [496, 330, 100], rest: [496, 330, 100], date: [496, 330, 100], gym: [548, 330, 100] },
    photo_of_the_day: { call: [480, 260, 70], read: [800, 256, 60], home: [500, 330, 74], game: [760, 250, 60], sleep: [480, 250, 70], eat: [500, 250, 74], pushups: [560, 250, 74], pack: [478, 250, 66], plan: [500, 250, 74] },
    ledge_pizza: { walk: [560, 305, 70], coffee: [590, 305, 70], steps: [485, 305, 66], date: [475, 305, 62], rest: [850, 440, 66], game: [545, 296, 60], plan: [550, 462, 70] },
    two_of_them: { walk: [550, 220, 84], coffee: [585, 220, 84], steps: [768, 250, 64], rest: [740, 220, 84], date: [475, 220, 70], mentor: [480, 195, 70], chai: [592, 220, 60], game: [588, 200, 40] },
    getaway_car: { walk: [535, 340, 110], coffee: [585, 340, 110], steps: [495, 340, 100], rest: [840, 440, 100], date: [485, 340, 90], game: [588, 200, 46], plan: [530, 462, 104] },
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
    painted_egg: { walk: [630, 180, 60], coffee: [630, 180, 60], rest: [632, 210, 60] },
    photo_of_the_day: { work: [758, 164, 80] },
    thread_spider: { read: [730, 142, 56], home: [610, 146, 56], sleep: [672, 200, 56], pushups: [730, 160, 56], pack: [735, 152, 56] },
    dressed_up: { work: [670, 235, 100], call: [700, 240, 100], read: [670, 260, 100], game: [680, 260, 100], home: [700, 240, 100], eat: [690, 270, 100], sleep: [600, 350, 90], pushups: [600, 370, 110], pack: [680, 240, 100], plan: [690, 230, 100], walk: [700, 230, 100], coffee: [700, 230, 100], steps: [620, 220, 100], rest: [650, 350, 100], date: [660, 230, 100], gym: [710, 250, 100] },
  },
};

/** The briefcase stands somewhere else each week, and so does the find of the month, in another one of these. */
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
    work: [[545, 285, 56], [505, 462, 64]],
    call: [[548, 288, 56], [618, 462, 56]],
    read: [[552, 268, 52], [505, 462, 60]],
    game: [[545, 296, 60], [470, 462, 50]],
    home: [[868, 290, 52], [470, 462, 60]],
    eat: [[862, 287, 54], [540, 462, 64]],
    sleep: [[845, 290, 54], [825, 336, 60]],
    pushups: [[858, 290, 54], [480, 462, 60]],
    pack: [[862, 292, 54], [555, 462, 64]],
    plan: [[500, 462, 64], [850, 462, 64]],
    mentor: [[810, 196, 60], [860, 462, 56]],
    chai: [[845, 314, 56], [592, 462, 60]],
    walk: [[545, 340, 60], [858, 340, 60], [585, 462, 64]],
    coffee: [[565, 340, 60], [850, 340, 60], [605, 462, 60]],
    steps: [[495, 340, 60], [768, 340, 54], [480, 462, 60]],
    rest: [[850, 440, 60], [472, 462, 56]],
    date: [[475, 340, 60], [488, 462, 60]],
    gym: [[562, 290, 54], [848, 290, 54]],
  },
};

/** The drawing of each. */
const IMG: Record<string, string> = { painted_egg: 'tower', two_am_visitor: 'ufo', jet_ski_dog: 'jet', upside_down: 'hang', photo_of_the_day: 'polas', ledge_pizza: 'pizza', two_of_them: 'two', briefcase: 'case', getaway_car: 'coupe' };
const THREAD = new Set(['thread_spider', 'upside_down']);

/** Do these two lie on each other? They stand on `y`; a drawn one has its middle there. */
export function overlap(a: Spot, b: Spot): boolean {
  const mid = (s: Spot) => (s.img ? s.y - s.w / 2 : s.y);
  const reach = (a.w + b.w) * 0.42;
  return Math.abs(a.x - b.x) < reach && Math.abs(mid(a) - mid(b)) < reach;
}

/** Where a secret is in this picture, or null: it is not in this one. `hat` and `week` (its Monday): rules/secrets.ts. */
export function spotOf(code: string, picture: Picture, device: Device, hat: number, week: string): Spot | null {
  const drawn = DRAWN[device][code]?.[picture];
  if (drawn) return { x: drawn[0], y: drawn[1], w: drawn[2], img: null };
  const places = CASE[device][picture] ?? [];
  if (code.startsWith('find-')) {
    const n = findPlace(week, places.length, picture);
    return n === null ? null : { x: places[n][0], y: places[n][1], w: places[n][2], img: code };
  }
  const img = code === 'alligator_hat' ? `gator-${hat}` : code === 'thread_spider' ? 'spider' : IMG[code];
  if (!img) return null;
  const place = (a: At): Spot => ({ x: a[0], y: a[1], w: a[2], img, ...(THREAD.has(code) && { thread: true }) });
  if (code === 'briefcase') return places.length ? place(places[briefcasePlace(week, places.length, picture)]) : null;
  const laid = LAID[device][code]?.[picture];
  if (laid) return place(laid);
  const win = WINDOW[device][picture];
  const at = IN[code];
  if (!win || !at) return null;
  // The laptop's windows are half behind the cards: drawn as big as in a whole one, and inside of what shows.
  const w = device === 'laptop' ? Math.min(at[2] * 170, win[2]) : at[2] * win[2];
  const x = win[0] + at[0] * win[2];
  return place([device === 'laptop' ? Math.min(Math.max(x, win[0] + w / 2), win[0] + win[2] - w / 2) : x, win[1] + at[1] * win[3], w]);
}
