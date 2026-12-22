import { describe, expect, it } from 'vitest';
import { fieldsOf, reconcile, timePatch, type LinkedPlan, type Links, type OwnEvent, type Step } from './calendarLink';

const RULE = 180;
const ist = (s: string) => Date.parse(`${s}:00+05:30`);
const NOW = ist('2026-12-22T10:00');
const plan = (o: Partial<LinkedPlan> = {}): LinkedPlan => ({ id: 'p', title: 'Movie', start_date: '2026-12-24', end_date: null, time: '21:30', place: 'PVR Juhu', kind: 'movie', calendar: 'home', calendar_event: null, ...o });
const resolve = (k: string) => (k === 'default' ? 'home' : ['home', 'work'].includes(k) ? k : null);

/** A phone with a calendar: runs what reconcile says, like src/data/calendarSync.ts. */
function phone() {
  let own: OwnEvent[] = [];
  let links: Links = {};
  let n = 100;
  const writes: string[] = [];
  const sync = (plans: LinkedPlan[]): { plans: LinkedPlan[]; steps: Step[] } => {
    const steps = reconcile({ plans, own, links, resolve, now: NOW, rule: RULE });
    const byId = new Map(plans.map((p) => [p.id, { ...p }]));
    for (const s of steps) {
      const p = byId.get(s.plan)!;
      if (s.do === 'insert') {
        const id = String(n++);
        const { weekly: _, ...f } = s.fields;
        own.push({ id, plan: s.plan, calendar: s.calendar, ...f });
        Object.assign(p, { calendar: s.calendar, calendar_event: id });
        links = { ...links, [s.plan]: { event: id, calendar: s.calendar, e: s.fields, w: s.fields } };
        writes.push('insert');
      }
      if (s.do === 'update') {
        const { weekly: _, ...f } = s.fields;
        own = own.map((e) => (e.id === s.event ? { ...e, ...f } : e));
        links = { ...links, [s.plan]: s.link };
        writes.push('update');
      }
      if (s.do === 'remove') {
        own = own.filter((e) => e.id !== s.event);
        const { [s.plan]: _, ...rest } = links;
        links = rest;
        p.calendar_event = null;
        writes.push('remove');
      }
      if (s.do === 'follow') {
        Object.assign(p, s.patch, { calendar_event: s.link.event });
        links = { ...links, [s.plan]: s.link };
      }
      if (s.do === 'unlink' || s.do === 'forget') {
        const { [s.plan]: _, ...rest } = links;
        links = rest;
        Object.assign(p, s.do === 'unlink' ? { calendar: null, calendar_event: null } : { calendar_event: null });
      }
    }
    return { plans: [...byId.values()], steps };
  };
  return { sync, own: () => own, edit: (f: (e: OwnEvent) => OwnEvent | null) => (own = own.flatMap((e) => f(e) ?? [])), clearLinks: () => (links = {}), writes };
}

describe('the event a plan becomes', () => {
  it('has the plan’s times, or its usual length', () => {
    expect(fieldsOf(plan(), RULE)).toMatchObject({ title: 'Movie', place: 'PVR Juhu', allDay: false, begin: ist('2026-12-24T21:30'), end: ist('2026-12-25T00:30') });
    expect(fieldsOf(plan({ end_time: '23:00' }), RULE).end).toBe(ist('2026-12-24T23:00'));
    expect(fieldsOf(plan({ kind: 'wedding' }), RULE).end).toBe(ist('2026-12-25T01:30'));
  });
  it('a trip lasts until the way back, or the end of its last day', () => {
    const trip = plan({ kind: 'trip', time: '14:35', end_date: '2026-12-27' });
    expect(fieldsOf(trip, RULE).end).toBe(ist('2026-12-28T00:00'));
    expect(fieldsOf({ ...trip, end_time: '18:20' }, RULE).end).toBe(ist('2026-12-27T18:20'));
  });
  it('without a time it is all day, in UTC, with the last day in it', () => {
    const f = fieldsOf(plan({ kind: 'trip', time: null, end_date: '2026-12-26' }), RULE);
    expect([f.allDay, new Date(f.begin).toISOString(), new Date(f.end).toISOString()]).toEqual([true, '2026-12-24T00:00:00.000Z', '2026-12-27T00:00:00.000Z']);
  });
  it('leaving home early or “On my way” doesn’t move it', () => expect(fieldsOf(plan({ leave_at: '20:00', left_at: '2026-12-24T13:00:00Z' }), RULE).begin).toBe(ist('2026-12-24T21:30')));
  it('a weekly gym repeats', () => expect(fieldsOf(plan({ kind: 'gym', repeat_weekly: true, time: '08:00' }), RULE)).toMatchObject({ weekly: true, end: ist('2026-12-24T09:30') }));
});

describe('a plan and its event', () => {
  it('is added once, and then left alone', () => {
    const ph = phone();
    let { plans } = ph.sync([plan()]);
    expect(plans[0]).toMatchObject({ calendar: 'home', calendar_event: '100' });
    for (let i = 0; i < 3; i++) ({ plans } = ph.sync(plans));
    expect(ph.writes).toEqual(['insert']);
    expect(ph.own()).toHaveLength(1);
  });
  it('from the laptop, which doesn’t know the phone’s calendars, it goes to the usual one', () => expect(phone().sync([plan({ calendar: 'default' })]).plans[0].calendar).toBe('home'));
  it('switch off, made from an event, or a calendar this phone hasn’t got: nothing is written', () => {
    const ph = phone();
    ph.sync([plan({ calendar: null }), plan({ id: 'q', calendar_event: 'from:1' }), plan({ id: 'r', calendar: 'gone' }), plan({ id: 's', deleted_at: 'x' }), plan({ id: 't', start_date: '2026-12-01' })]);
    expect(ph.writes).toEqual([]);
  });
  it('a change here changes the event', () => {
    const ph = phone();
    const { plans } = ph.sync([plan()]);
    const after = ph.sync([{ ...plans[0], time: '18:00', title: 'Movie with Coony' }]);
    expect(ph.own()[0]).toMatchObject({ title: 'Movie with Coony', begin: ist('2026-12-24T18:00'), end: ist('2026-12-24T21:00') });
    ph.sync(after.plans);
    expect(ph.writes).toEqual(['insert', 'update']);
  });
  it('a time changed in the calendar moves the plan, and nothing is written back', () => {
    const ph = phone();
    let { plans } = ph.sync([plan({ leave_at: '20:45' })]);
    ph.edit((e) => ({ ...e, begin: ist('2026-12-25T19:00'), end: ist('2026-12-25T22:00') }));
    ({ plans } = ph.sync(plans));
    expect(plans[0]).toMatchObject({ start_date: '2026-12-25', time: '19:00', end_time: null, leave_at: '18:15' });
    ph.sync(plans);
    expect(ph.writes).toEqual(['insert']);
  });
  it('made longer, shorter or all day there', () => {
    const f = fieldsOf(plan(), RULE);
    expect(timePatch(plan(), { ...f, end: ist('2026-12-25T01:15') }, f)).toMatchObject({ start_date: '2026-12-24', end_date: null, time: '21:30', end_time: '01:15' });
    expect(timePatch(plan(), { ...f, allDay: true, begin: Date.parse('2026-12-26T00:00:00Z'), end: Date.parse('2026-12-28T00:00:00Z') }, f)).toEqual({ start_date: '2026-12-26', end_date: '2026-12-27', time: null, end_time: null });
    const trip = plan({ kind: 'trip', time: '14:35', end_date: '2026-12-27', end_time: '18:20' });
    const t = fieldsOf(trip, RULE);
    expect(timePatch(trip, { ...t, end: ist('2026-12-28T10:00') }, t)).toMatchObject({ start_date: '2026-12-24', end_date: '2026-12-28', end_time: '10:00' });
    // Until midnight is still the day before.
    expect(timePatch(trip, { ...t, end: ist('2026-12-28T00:00') }, t)).toMatchObject({ end_date: '2026-12-27' });
  });
  it('both changed: the time from there, the title from here', () => {
    const ph = phone();
    const { plans } = ph.sync([plan()]);
    ph.edit((e) => ({ ...e, begin: ist('2026-12-24T19:00'), end: ist('2026-12-24T22:00') }));
    const after = ph.sync([{ ...plans[0], title: 'Dune' }]).plans[0];
    expect(after).toMatchObject({ title: 'Dune', time: '19:00' });
    expect(ph.own()[0]).toMatchObject({ title: 'Dune', begin: ist('2026-12-24T19:00') });
  });
  it('the event is deleted there: the plan stays, unlinked, and it isn’t added again', () => {
    const ph = phone();
    let { plans } = ph.sync([plan()]);
    ph.edit(() => null);
    ({ plans } = ph.sync(plans));
    expect(plans[0]).toMatchObject({ title: 'Movie', calendar: null, calendar_event: null });
    ph.sync(plans);
    expect(ph.own()).toEqual([]);
    expect(ph.writes).toEqual(['insert']);
  });
  it('the plan is deleted or the switch turned off: its event goes, and undo brings it back', () => {
    for (const off of [{ deleted_at: '2026-12-22T05:00:00Z' }, { calendar: null }]) {
      const ph = phone();
      let { plans } = ph.sync([plan()]);
      ({ plans } = ph.sync([{ ...plans[0], ...off }]));
      expect(ph.own()).toEqual([]);
      ph.sync([{ ...plans[0], deleted_at: null, calendar: 'home' }]);
      expect(ph.own()).toHaveLength(1);
    }
  });
  it('another calendar: it moves there', () => {
    const ph = phone();
    const { plans } = ph.sync([plan()]);
    ph.sync([{ ...plans[0], calendar: 'work' }]);
    expect(ph.own().map((e) => e.calendar)).toEqual(['work']);
  });
  it('after installing the app again it finds its event instead of adding a second', () => {
    const ph = phone();
    const { plans } = ph.sync([plan()]);
    ph.clearLinks();
    ph.sync(ph.sync(plans).plans);
    expect(ph.writes).toEqual(['insert']);
  });
  it('one that another phone added is left alone', () => {
    const ph = phone();
    const r = ph.sync([plan({ calendar_event: '55' })]);
    expect(r.steps).toEqual([]);
  });
  it('an old plan whose event is long gone stays as it was', () => {
    const ph = phone();
    ph.sync([plan()]);
    ph.edit(() => null);
    expect(ph.sync([plan({ start_date: '2026-12-01', calendar_event: '100' })]).steps).toEqual([]);
  });
  it('a second event for the same plan goes', () => {
    const ph = phone();
    const { plans } = ph.sync([plan()]);
    ph.edit((e) => e);
    ph.own().push({ ...ph.own()[0], id: '900' });
    ph.sync(plans);
    expect(ph.own().map((e) => e.id)).toEqual(['100']);
  });
});
