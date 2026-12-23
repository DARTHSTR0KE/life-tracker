// The phone's calendars: the phone reads the ones he picked, keeps his plans and their events the
// same, and sends the events to his account. The laptop only reads them. Nothing here earns
// anything, and nothing is ever written to an event the app didn't make.
import { calendarAccess, ownEvents, phoneCalendars, phoneEvents, removeEvent, saveEvent } from '../platform/calendar';
import { isAndroid } from '../platform/native';
import { EVENTS_AHEAD, EVENTS_BACK, isShown, nameCalendars, planCalendar, toEvents, type CalendarInfo, type CalEvent } from '../rules/calendar';
import { reconcile, type Link, type Links, type OwnEvent } from '../rules/calendarLink';
import { getSettings, now, updateSettings } from './base';
import { CALENDARS, type CalendarState } from './calendarState';
import { db } from './db';
import { linkPlan, updatePlan } from './plansRepo';
import { ruleOf } from './settings';
import { followEvents } from './tasksRepo';
import { getSupabase } from './sync/supabase';
import { signedIn } from './sync/syncStore';

const LINKS = 'calendar:links';
const SENT = 'calendar:sent';
const DAY = 86_400_000;
/** The laptop says when the phone last sent: at least this often while the app is open. */
const SAY_AGAIN_MS = 15 * 60_000;
const BATCH = 200;

const meta = async <T>(key: string): Promise<T | undefined> => (await db.meta.get(key))?.value as T | undefined;

async function keepEvents(events: readonly CalEvent[]): Promise<void> {
  const old = await db.calendar_events.orderBy('starts_at').toArray();
  const key = (l: readonly CalEvent[]) => JSON.stringify([...l].sort((a, b) => a.id.localeCompare(b.id)));
  // Unchanged: no screen draws itself again.
  if (key(old) === key(events)) return;
  await db.transaction('rw', db.calendar_events, async () => {
    await db.calendar_events.clear();
    await db.calendar_events.bulkPut([...events]);
  });
}

let running: Promise<void> | null = null;
let again = false;
/** Reads the phone's calendars and brings plans, events and the account up to date. One at a time. */
export function refreshCalendar(): Promise<void> {
  if (!isAndroid()) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  running = refresh()
    .catch(() => undefined) // Android didn't answer: what is known stays, the next round tries again.
    .finally(() => {
      running = null;
      if (again) {
        again = false;
        void refreshCalendar();
      }
    });
  return running;
}

async function refresh(): Promise<void> {
  const access = await calendarAccess();
  if (!access.read) {
    // Never allowed: nothing to do. Taken away again: what was read goes, here and online.
    if (!(await meta<CalendarState>(CALENDARS))) return;
    await keepEvents([]);
    if (await send([], [])) await db.meta.bulkDelete([CALENDARS, SENT]);
    return;
  }
  const calendars = nameCalendars(await phoneCalendars());
  const settings = await getSettings();
  const own = (await ownEvents()).map((e) => ({ ...e, calendar: calendars.find((c) => c.phoneIds.includes(e.calendar))?.key ?? '' }));
  if (access.write) await keepPlans(own, calendars, settings.calendar.newPlans, ruleOf(settings));
  // Read again: this round may have added or removed some.
  // An event whose plan is gone (he started fresh) stays in his calendar and shows like any other.
  const plans = new Set((await db.plans.toArray()).map((p) => p.id));
  const ownIds = new Set((await ownEvents()).filter((e) => plans.has(e.plan)).map((e) => e.id));
  const shown = calendars.filter((c) => isShown(c, settings.calendar.show));
  const t = now().getTime();
  const read = shown.length ? await phoneEvents(shown.flatMap((c) => c.phoneIds), t - EVENTS_BACK * DAY, t + EVENTS_AHEAD * DAY) : await phoneEvents([], t, t);
  const events = toEvents(read, shown, ownIds);
  await keepEvents(events);
  await followEvents(events);
  const known: CalendarInfo[] = calendars.map(({ phoneIds: _, ...c }) => c);
  await db.meta.put({ key: CALENDARS, value: { calendars: known, at: now().toISOString() } satisfies CalendarState });
  await send(events, known);
}

/** One event for every plan with the switch on (rules/calendarLink.ts decides, this does it). */
async function keepPlans(own: readonly OwnEvent[], calendars: ReturnType<typeof nameCalendars>, newPlans: string | null, rule: ReturnType<typeof ruleOf>): Promise<void> {
  const links: Links = { ...(await meta<Links>(LINKS)) };
  const phoneId = (key: string) => calendars.find((c) => c.key === key)?.phoneIds[0];
  const usual = planCalendar(calendars, newPlans)?.key ?? null;
  const resolve = (key: string) => (key === DEFAULT_CALENDAR ? usual : calendars.some((c) => c.key === key && c.write) ? key : null);
  const plans = await db.plans.toArray();
  const keep = async (id: string, link: Link | null) => {
    if (link) links[id] = link;
    else delete links[id];
    await db.meta.put({ key: LINKS, value: { ...links } });
  };
  for (const s of reconcile({ plans, own, links, resolve, now: now().getTime(), rule })) {
    if (s.do === 'insert') {
      const event = await saveEvent({ ...s.fields, plan: s.plan, calendar: phoneId(s.calendar)! });
      if (!event) continue;
      await keep(s.plan, { event, calendar: s.calendar, e: s.fields, w: s.fields });
      await linkPlan(s.plan, { calendar: s.calendar, calendar_event: event });
    } else if (s.do === 'update') {
      if (await saveEvent({ ...s.fields, plan: s.plan, event: s.event })) await keep(s.plan, s.link);
    } else if (s.do === 'remove') {
      if (!(await removeEvent(s.event, s.plan))) continue;
      const plan = await db.plans.get(s.plan);
      if (plan?.calendar_event !== s.event) continue;
      await keep(s.plan, null);
      await linkPlan(s.plan, { calendar_event: null });
    } else if (s.do === 'follow') {
      if (Object.keys(s.patch).length) await updatePlan(s.plan, s.patch);
      await keep(s.plan, s.link);
      if ((await db.plans.get(s.plan))?.calendar_event !== s.link.event) await linkPlan(s.plan, { calendar_event: s.link.event });
    } else {
      await keep(s.plan, null);
      await linkPlan(s.plan, s.do === 'unlink' ? { calendar: null, calendar_event: null } : { calendar_event: null });
    }
  }
}
/** A plan from a device that doesn't know the calendars: the phone picks the usual one. */
export const DEFAULT_CALENDAR = 'default';

interface Sent {
  user: string;
  rows: Record<string, string>;
  at: string;
  calendars: string;
}
/** Sends what changed to his account; what is gone is really deleted there. False: not now. */
async function send(events: readonly CalEvent[], calendars: readonly CalendarInfo[]): Promise<boolean> {
  const sb = getSupabase();
  const user = signedIn();
  if (!sb || !user) return false;
  const before = await meta<Sent>(SENT);
  let known = before?.user === user ? before : null;
  if (known) {
    // Someone else took rows away (a calendar switched off on the laptop): send everything again.
    const { count, error } = await sb.from('calendar_events').select('id', { count: 'exact', head: true });
    if (error) return false;
    if (count !== Object.keys(known.rows).length) known = null;
  }
  const rows = events.map(({ event_id: _, ...e }) => ({ ...e, user_id: user }));
  const next = Object.fromEntries(rows.map((r) => [r.id, JSON.stringify(r)]));
  const changed = rows.filter((r) => known?.rows[r.id] !== next[r.id]);
  const list = JSON.stringify(calendars);
  const gone = Object.keys(known?.rows ?? {}).filter((id) => !(id in next));
  const at = now().toISOString();
  if (known && !changed.length && !gone.length && known.calendars === list && Date.parse(at) - Date.parse(known.at) < SAY_AGAIN_MS) return true;
  // The first time from this phone: what an earlier install sent goes.
  if (!known) {
    const { error } = await sb.from('calendar_events').delete().eq('user_id', user);
    if (error) return false;
  }
  for (let i = 0; i < gone.length; i += BATCH) {
    const { error } = await sb.from('calendar_events').delete().eq('user_id', user).in('id', gone.slice(i, i + BATCH));
    if (error) return false;
  }
  for (let i = 0; i < changed.length; i += BATCH) {
    const { error } = await sb.from('calendar_events').upsert(changed.slice(i, i + BATCH), { onConflict: 'user_id,id' });
    if (error) return false;
  }
  const { error } = await sb.from('calendar_state').upsert({ user_id: user, sent_at: at, calendars }, { onConflict: 'user_id' });
  if (error) return false;
  await db.meta.put({ key: SENT, value: { user, rows: next, at, calendars: list } satisfies Sent });
  return true;
}

const COLUMNS = 'id,calendar,calendar_name,colour,title,starts_at,ends_at,all_day,place,link';
/** The laptop (and the browser): what the phone last sent. */
export const receiveCalendar = (): Promise<void> => receive().catch(() => undefined); // The next look tries again.
async function receive(): Promise<void> {
  const sb = getSupabase();
  if (!sb || isAndroid() || !signedIn()) return;
  const state = await sb.from('calendar_state').select('sent_at,calendars').maybeSingle();
  if (state.error) return;
  if (!state.data) {
    await keepEvents([]);
    await db.meta.delete(CALENDARS);
    return;
  }
  const at = new Date(state.data.sent_at as string).toISOString();
  if ((await meta<CalendarState>(CALENDARS))?.at === at) return;
  const events: CalEvent[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('calendar_events').select(COLUMNS).order('id').range(from, from + 999);
    if (error) return;
    events.push(...(data as CalEvent[]).map((e) => ({ ...e, starts_at: new Date(e.starts_at).toISOString(), ends_at: new Date(e.ends_at).toISOString() })));
    if (data.length < 1000) break;
  }
  const calendars = state.data.calendars as CalendarInfo[];
  // Nothing left of it: the phone may not read calendars any more.
  if (!calendars.length) {
    await keepEvents([]);
    await db.meta.delete(CALENDARS);
    return;
  }
  await keepEvents(events);
  await followEvents(events);
  await db.meta.put({ key: CALENDARS, value: { calendars, at } satisfies CalendarState });
}

/** Show a calendar in the app, or not. Switched off, its events leave the account straight away. */
export async function showCalendar(key: string, on: boolean): Promise<void> {
  const { calendar } = await getSettings();
  await updateSettings({ calendar: { ...calendar, show: { ...calendar.show, [key]: on } } });
  if (isAndroid()) return refreshCalendar();
  if (on) return;
  await db.calendar_events.filter((e) => e.calendar === key).delete();
  const user = signedIn();
  if (user) await getSupabase()?.from('calendar_events').delete().eq('user_id', user).eq('calendar', key);
}
