import { describe, expect, it } from 'vitest';
import { ASK, because, dur, finishAs, gapTask, holdTimes, lead, MENTOR, nextAsk, pastOf, pick, quicks, real, room, settle, theEvent, toAsk, weigh, type MDay, type MTask, type Past } from './mentor';
import { say12 } from './clock12';

const DAY: MDay = {
  start: 660,
  end: 1380,
  share: 0.7,
  lunch: 810,
  events: [
    { title: 'Team call', from: 720, to: 750 },
    { title: 'Client review', from: 960, to: 1020 },
    { title: 'Dinner', from: 1230, to: 1335, leave: 1190, after: 10 },
  ],
};
const PAST: Past = { writing: { x: 1.4, n: 9 }, call: { x: 1, n: 12 }, short: { x: 3, n: 2 } };
let n = 0;
const task = (o: Partial<MTask> = {}): MTask => ({ id: `t${++n}`, title: 'A thing', est: 60, kind: 'work', due: null, wait: null, carried: 0, order: n, ...o });

describe('how long things really take', () => {
  it('his own past counts from three finished ones on, between once and twice the guess', () => {
    expect(real({ est: 75, kind: 'writing' }, PAST)).toBe(105);
    expect(real({ est: 60, kind: 'short' }, PAST)).toBe(75);
    expect(real({ est: 60, kind: 'x' }, { x: { x: 9, n: 5 } })).toBe(120);
    expect(real({ est: 60, kind: 'x' }, { x: { x: 0.4, n: 5 } })).toBe(60);
    expect(real({ est: 2, kind: 'x' }, {})).toBe(2);
  });
  it('comes from finished tasks with a guess and a time', () => {
    expect(pastOf([{ kind: 'work', est: 30, took: 60 }, { kind: 'work', est: 30, took: 30 }, { kind: 'work', est: null, took: 30 }, { kind: 'personal', est: 10, took: null }])).toEqual({ work: { x: 1.5, n: 2 } });
  });
  it('says it plainly', () => expect([dur(45), dur(60), dur(410), dur(65), say12(1500)]).toEqual(['45\u00a0min', '1\u00a0h', '6\u00a0h\u00a050', '1\u00a0h\u00a005', '1:00 am']));
});

describe('what a day can hold', () => {
  it('his hours minus events, the ten minutes after them, and lunch; 70% gets planned', () => {
    const r = room(DAY, DAY.start);
    expect(r.gaps).toEqual([[660, 720], [760, 810], [855, 960], [1030, 1190], [1345, 1380]]);
    expect(r).toMatchObject({ free: 410, plan: 285 });
    expect(room({ ...DAY, lunch: null, events: [], share: 0.5 }, 660)).toMatchObject({ free: 720, plan: 360 });
    expect(room(DAY, 1400)).toEqual({ gaps: [], free: 0, plan: 0 });
  });
  it('late in the day, only what is left counts', () => expect(room(DAY, 1100).gaps).toEqual([[1100, 1190], [1345, 1380]]));
});

describe('what comes first', () => {
  it('has the weights of the plan', () => {
    const p = (o: Partial<MTask>) => weigh(task(o)).points;
    expect([p({ due: 0 }), p({ due: -3 }), p({ wait: 'stuck' }), p({ due: 1 }), p({ wait: 'costs' }), p({ wait: 'matters' }), p({ due: 5 }), p({ due: 6 }), p({ carried: 1 }), p({ carried: 9 }), p({ wait: 'nothing', carried: 3 })]).toEqual([40, 40, 30, 25, 20, 15, 10, 0, 5, 15, 0]);
  });
  it('says why, the two strongest reasons', () => {
    expect(because(task({ due: 0, wait: 'stuck', who: 'Meera', carried: 4 }))).toBe('it is due today, and Meera is waiting');
    expect(because(task({ due: 3, dueOn: 'Thursday', wait: 'costs' }))).toBe('waiting costs you, and it is due Thursday');
    expect(because(task({ wait: 'stuck', who: ' ' }))).toBe('someone is waiting');
    expect(because(task({ carried: 1 }))).toBe('it has moved once already');
    expect(because(task({ mine: true }))).toBe('you put it on today');
    expect(because(task())).toBe('nothing breaks if it waits');
  });
  it('three big things and one sitting of small ones', () => {
    const big = [1, 2, 3, 4].map(() => task({ due: 0, est: 60, kind: 'call' }));
    const small = [1, 2, 3, 4, 5].map(() => task({ due: 0, est: 15, kind: 'call' }));
    const p = pick([...big, ...small], 600, PAST);
    expect([p.big.length, p.small.length, p.not.length]).toEqual([3, 4, 2]);
    expect(pick(big, 600, PAST, 2).big.length).toBe(2);
    // The first one stays even if it is longer than the day has room for.
    expect(pick(big, 30, PAST).big.length).toBe(1);
  });
  it('something he cares about gets a place before the third one that can wait', () => {
    const [a, b, c] = [task({ due: 0 }), task({ due: 0 }), task({ due: 1 })];
    const m = task({ wait: 'matters' });
    expect(pick([a, b, c, m], 600, {}).big).toEqual([a, b, m]);
    expect(pick([a, b, { ...c, wait: 'stuck' }, m], 600, {}).big.length).toBe(3);
  });
  it('one suggestion; another one is always there, and then it begins again', () => {
    const [a, b] = [task({ due: 0 }), task({ due: 1 })];
    expect(lead([b, a], 600, {}).one).toBe(a);
    expect(lead([b, a], 600, {}, [a.id]).one).toBe(b);
    expect(lead([b, a], 600, {}, [a.id, b.id]).one).toBe(a);
    expect(lead([task({ held: true, due: 0 }), task({ est: 2, due: 0 }), task()], 600, {}).one).toBeNull();
  });
  it('two minutes come first, what moved most often before the others', () => {
    const [a, b, c] = [task({ est: 2 }), task({ est: 2, carried: 4 }), task({ est: 5 })];
    expect(quicks([a, b, c, task({ est: 1, held: true })])).toEqual([b, a]);
  });
  it('asks about two things at most, his own first', () => {
    const [a, b, c] = [task({ due: 3 }), task({ mine: true }), task({ due: 2 })];
    expect(toAsk([a, b, c, task({ due: 0 }), task({ wait: 'nothing' }), task({ est: 2 })])).toEqual([b, c]);
  });
  it('something small for a gap', () => {
    const [a, b] = [task({ est: 10, carried: 3 }), task({ est: 10 })];
    expect(gapTask(20, [b, a, task({ due: 0 })], {})).toBe(a);
    expect(gapTask(5, [a, b], {})).toBeNull();
  });
});

describe('when something comes back', () => {
  it('real moments of this day', () => {
expect(holdTimes(727, DAY).map((h) => `${h.label} ${say12(h.at)}`)).toEqual(['In 30 minutes 12:40 pm', 'After the client review 5:10 pm', 'Before I stop 10:30 pm', 'Tomorrow 11:00 am']);
  });
  it('late in the evening only tomorrow is left', () => expect(holdTimes(1375, DAY).map((h) => h.key)).toEqual(['tomorrow']));
  it('speaks of an event as he would', () => expect(['Client review', 'Lunch', 'Anil 1:1', 'Dinner with Ar', 'NGO call'].map(theEvent)).toEqual(['the client review', 'the lunch', 'Anil 1:1', 'Dinner with Ar', 'the NGO call']));
});

describe('when it asks', () => {
  it('at the end of a clock, also when he was asked often', () => expect(nextAsk({ now: 700, day: DAY, roundEnd: 720, asked: 9 })).toEqual({ at: 720, why: 'round' }));
  it('when something held is due, but after the meeting', () => expect(nextAsk({ now: 700, day: DAY, active: 700, held: [{ id: 'x', at: 730 }] })).toEqual({ at: 760, why: 'held', id: 'x' }));
  it('after a quiet hour, 45 minutes apart, six times', () => {
    expect(nextAsk({ now: 900, day: DAY, active: 870 })).toEqual({ at: 930, why: 'quiet' });
    expect(nextAsk({ now: 900, day: DAY, active: 800, last: 890 })).toEqual({ at: 935, why: 'quiet' });
    expect(nextAsk({ now: 900, day: DAY, active: 800, asked: ASK.most })).toBeNull();
    expect(nextAsk({ now: 900, day: DAY, active: 800, asked: 3, most: 3 })).toBeNull();
  });
  it('when his ten minutes off are over, once, also after six times', () => {
    expect(nextAsk({ now: 900, day: DAY, active: 895, last: 895, asked: 6, also: [905] })).toEqual({ at: 905, why: 'quiet' });
    expect(nextAsk({ now: 910, day: DAY, active: 895, last: 906, asked: 6, also: [905] })).toBeNull();
    expect(nextAsk({ now: 900, day: DAY, active: 895, last: 895, asked: 6, also: [905], roundEnd: 915 })).toEqual({ at: 915, why: 'round' });
  });
  it('never outside his hours, before his time, or when it is off', () => {
    expect(nextAsk({ now: 400, day: DAY })).toEqual({ at: 760, why: 'quiet' });
    expect(nextAsk({ now: 1381, day: DAY })).toBeNull();
    expect(nextAsk({ now: 700, day: DAY, off: true, roundEnd: 710 })).toBeNull();
    expect(nextAsk({ now: 700, day: { ...DAY, events: [] }, held: [{ id: 'x', at: 700 }], from: 900 })?.at).toBe(900);
    expect(nextAsk({ now: 700, day: DAY, active: 700, held: [{ id: 'x', at: 730 }], inMeetings: true })?.at).toBe(730);
  });
});

it('is right on four thousand made-up days', () => {
  for (let s = 0; s < 4000; s++) {
    const rnd = (k: number) => Math.floor(((((Math.sin(s * 97 + k * 31.7) * 43758.5453) % 1) + 1) % 1) * 1000);
    const count = 1 + (rnd(1) % 14);
    const all = Array.from({ length: count }, (_, i): MTask => ({
      id: String(i), title: `t${i}`, order: i,
      est: [2, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180][rnd(i * 5 + 2) % 11],
      kind: ['writing', 'call', 'x'][rnd(i * 5 + 3) % 3],
      due: [null, 0, 1, 2, 3][rnd(i * 5 + 4) % 5],
      wait: ([null, 'stuck', 'costs', 'nothing', 'matters'] as const)[rnd(i * 5 + 5) % 5],
      carried: rnd(i * 5 + 7) % 5,
    }));
    const now = 600 + (rnd(99) % 780);
    const cap = room(DAY, 660).plan;
    const l = lead(all, cap, PAST);
    const real_ = all.filter((t) => t.est > MENTOR.quick && weigh(t).points > 0);
    if (real_.length && !l.one) throw new Error('nothing suggested');
    if (l.one && (l.one.est <= MENTOR.quick || l.rest.includes(l.one) || l.not.includes(l.one))) throw new Error('suggested twice');
    const skip: string[] = [];
    for (let i = 0; i <= count; i++) {
      const q = lead(all, cap, PAST, skip);
      if (!q.one || skip.includes(q.one.id)) break;
      skip.push(q.one.id);
    }
    if (skip.length < real_.length) throw new Error('some are never offered');
    const h = holdTimes(now, DAY);
    if (h.at(-1)?.key !== 'tomorrow') throw new Error('no tomorrow');
    for (const x of h.slice(0, -1)) if (x.at <= now || x.at > DAY.end || DAY.events.some((e) => x.at >= e.from && x.at < e.to)) throw new Error('comes back at a bad moment');
    if (new Set(h.map((x) => x.at + x.key)).size !== h.length) throw new Error('the same moment twice');
    const i = { now, day: DAY, active: rnd(50) % 2 ? now - (rnd(51) % 200) : null, last: rnd(52) % 2 ? now - (rnd(53) % 120) : null, asked: rnd(54) % 8, held: rnd(55) % 2 ? [{ id: 'h', at: now + (rnd(56) % 200) }] : [], roundEnd: rnd(57) % 3 ? null : now + 20 };
    const a = nextAsk(i);
    if (a) {
      if (a.at < now) throw new Error('asks in the past');
      if (a.why !== 'round' && DAY.events.some((e) => a.at >= e.from && a.at < e.to)) throw new Error('asks in a meeting');
      if (a.why === 'quiet' && (i.asked >= ASK.most || (i.last !== null && a.at - i.last < ASK.apart))) throw new Error('asks too often');
    }
    if (nextAsk({ ...i, off: true })) throw new Error('asks although it is off');
  }
});

describe('a plan for the morning', () => {
  it('what has no room goes to tomorrow, but never what is due or has a time he chose', () => {
    const [a, b, c, d, e] = [task(), task(), task({ due: 0 }), task(), task()];
    const own = (id: string) => ({ today: id !== e.id, time: id === d.id });
    const l = settle({ one: a, rest: [], not: [b, c, d, e] }, own);
    expect(l.today).toEqual([a]);
    expect(l.later).toEqual([b]);
  });
});
describe('"It’s done"', () => {
  const i = { enough: null, openSteps: 0, work: true };
  it('a last look first when it goes out: due today, someone waits, or ready to send', () => {
    expect(finishAs(task({ due: 0 }), i)).toBe('last');
    expect(finishAs(task({ wait: 'stuck' }), i)).toBe('last');
    expect(finishAs(task(), { ...i, enough: 'send', work: false })).toBe('last');
    expect(finishAs(task({ due: 0, est: 2 }), i)).toBe('all');
    // Watering the plants goes out to nobody.
    expect(finishAs(task({ due: 0 }), { ...i, work: false })).toBe('all');
    expect(finishAs(task({ due: 0 }), { ...i, work: false, openSteps: 2 })).toBe('last');
    expect(finishAs(task({ due: 0 }), { ...i, openSteps: 4 })).toBe('all');
  });
  it('a rough version or one part: the rest is for tomorrow', () => {
    expect(finishAs(task(), { ...i, enough: 'rough' })).toBe('part');
    expect(finishAs(task({ due: 3 }), { ...i, enough: 'part' })).toBe('part');
    expect(finishAs(task(), i)).toBe('all');
  });
});
