import { nameCalendars, toEvents } from '../rules/calendar';
import { addBook, readPages } from './booksRepo';
import { now, today, updateSettings } from './base';
import { CALENDARS } from './calendarState';
import { db } from './db';
import { addGame, finishGame } from './gamesRepo';
import { addSampleHistory, updateToday } from './habitsRepo';
import { addPartnerNote } from './partnerRepo';
import { saveMyDay } from './myDayRepo';
import { addPlan, addToBag, tickBag } from './plansRepo';
import { findSecret } from './secretsRepo';
import { addSeries } from './seriesRepo';
import { addStop, addSpecialDay } from './specialDaysRepo';
import { addNote, addTask, completeTask, startFocus, toggleStep } from './tasksRepo';
import { addDays } from '../rules/day';
import { weekdayNo } from '../rules/comics';
import { PARTNER } from '../rules/planKinds';
import { MY_DAY } from '../rules/myDay';
import { useThemeStore } from '../theme/themeStore';

const BIRTHDAYS = [
  ['Meher', '01-10'], ['Omi', '01-24'], ['Tarini', '01-27'], ['Kabir', '02-14'], ['Leela', '03-08'], ['Farhan', '03-30'], ['Ishika', '04-19'], ['Joel', '06-02'], ['', '06-21'],
  ['Zoya', '07-11'], ['Bram', '08-14'], ['Anouk', '08-28'], ['Yusuf', '09-05'], ['Lotte', '09-23'], ['Wen', '10-12'], ['Hana', '11-02'], ['Theo', '11-19'], ['Pia', '12-06'],
] as const;

/**
 * Dev-only demo data for screenshot checks and trying the look in a browser: the day in the
 * pages in design/new-look. Goes through the normal repositories (and so the rules), never
 * writes balances directly.
 */
export async function seedDemo({ timer = false } = {}): Promise<void> {
  const day = await today();
  const task = { list: 'personal' as const, due_date: null, steps: [], estimate_min: null };
  await saveMyDay(MY_DAY);
  await addSampleHistory();
  await updateSettings({ partnerName: 'Coony', theme: useThemeStore.getState().theme });
  await updateToday({ pushups_done: true, steps: 6200 });
  // Made-up birthdays: nobody he knows stands in a screenshot.
  await db.special_days.clear();
  for (const [name, on] of BIRTHDAYS) await addSpecialDay({ kind: 'birthday', group: name ? 'friend' : 'partner', title: `${name || '{partner}'}’s birthday`, date: `2000-${on}`, repeat_yearly: true });

  for (const [title, quadrant] of [['Morning walk', 4], ['Website copy', 1]] as const) await completeTask((await addTask({ ...task, title, quadrant, estimate_min: 30 })).id);
  // Done at 08:00 and 09:30, unless it is earlier than that now.
  for (const [i, t] of (await db.tasks.where('status').equals('done').toArray()).sort((a, b) => a.title.localeCompare(b.title)).entries()) {
    const at = new Date(`${day}T${['08:00', '09:30'][i]}:00+05:30`);
    if (at < now()) await db.tasks.update(t.id, { completed_at: at.toISOString() });
  }
  const reel = await addTask({
    ...task,
    title: 'Edit the event reel',
    list: 'work',
    quadrant: 1,
    estimate_min: 60,
    plan_day: day,
    plan_time: '10:15',
    steps: [{ title: 'Pick the best shots', est_min: 10 }, { title: 'Trim to 40 seconds', est_min: 10 }, { title: 'Add the captions', est_min: 20 }, { title: 'Export and send', est_min: 10 }],
  });
  const steps = (await db.task_steps.where('task_id').equals(reel.id).toArray()).sort((a, b) => a.sort_order - b.sort_order);
  await toggleStep(steps[0].id);
  await toggleStep(steps[1].id);
  if (timer) {
    const run = await startFocus(reel.id, 45);
    await db.focus_sessions.update(run, { started_at: new Date(now().getTime() - 28 * 60_000 + 4_000).toISOString() });
  }
  await addTask({ ...task, title: 'Lunch, away from the desk', quadrant: 1, plan_day: day, plan_time: '13:00' });
  await addTask({ ...task, title: 'Call the bank', quadrant: 1, estimate_min: 15, plan_day: day, plan_time: '16:00' });
  await addTask({ ...task, title: 'Reply to Meher', quadrant: 3, estimate_min: 5 });
  await addTask({ ...task, title: 'Water the plants', quadrant: 3, estimate_min: 5 });
  await addTask({ ...task, title: 'Pack for Alibaug', quadrant: 2, estimate_min: 120, steps: ['Clothes', 'Chargers', 'Snacks', 'Ferry tickets'] });
  await addTask({ ...task, title: 'Order the present', quadrant: 2, due_date: addDays(day, 3) });
  await addTask({ ...task, title: 'Pay the electricity bill', quadrant: 2, due_date: addDays(day, 4) });
  await addTask({ ...task, title: 'Clean up the photo folder', quadrant: 2, estimate_min: 60, list: 'work' });
  await addTask({ ...task, title: 'Learn three songs on the uke', quadrant: 4 });
  await addTask({ ...task, title: 'Sort the cable drawer', quadrant: 4, estimate_min: 20 });
  for (const n of ['Fix the desk lamp', 'New running shoes', 'Ask about the Alibaug ferry']) await addNote(n);

  // Made-up books and games (covers come from the look-ups on a real device).
  const book = await addBook({ title: 'The Long Tide', author: 'A. Rao', pages_total: 320 });
  await db.books.update(book.id, { current_page: 143 }); // pages read on earlier days
  await readPages(book.id, 5); // today, a while ago
  for (const l of await db.reading_logs.toArray()) await db.reading_logs.update(l.id, { updated_at: new Date(now().getTime() - 90 * 60_000).toISOString() });
  await addBook({ title: 'Glass Garden', author: 'M. Iyer', pages_total: 290 });
  await addBook({ title: 'Salt Roads', author: 'K. Menon', pages_total: 410 });
  const done = await addGame({ title: 'Paper Comets', est_hours: 30 });
  await finishGame(done.id);
  const moons = await addGame({ title: 'Paper Moons', hltb_main_hours: 24 });
  await db.games.update(moons.id, { hours_logged: 11, status: 'playing' });
  const orbit = await addGame({ title: 'Low Orbit', hltb_main_hours: 40 });
  await db.games.update(orbit.id, { hours_logged: 3, status: 'playing' });

  const road = await addGame({ title: 'Lantern Road', est_hours: 12 });
  await db.games.update(road.id, { status: 'backlog' });
  for (const [title, hours] of [['Night Drive', 60], ['Quiet Signal', 30]] as const) {
    const g = await addGame({ title, est_hours: hours });
    await db.games.update(g.id, { status: 'backlog' });
  }
  await addBook({ title: 'Salt & Smoke', pages_total: 350 });
  // Made-up series: one with a new chapter, one with three, one up to date.
  const back = (weekday: number) => addDays(day, -((weekdayNo(day) - weekday + 7) % 7));
  const ferry = await addSeries({ title: 'The Last Ferryman', kind: 'manhwa', chapter: 213, out: 214, weekday: 2 });
  await db.series.update(ferry.id, { out_day: back(2) });
  const kites = await addSeries({ title: 'Kite School', kind: 'manga', chapter: 86, out: 89, weekday: 7 });
  await db.series.update(kites.id, { out_day: back(7), link: 'https://example.org/kite-school' });
  const monsoon = await addSeries({ title: 'Captain Monsoon', kind: 'comic', chapter: 12, out: 12, weekday: 3 });
  await db.series.update(monsoon.id, { out_day: back(3) });
  await addSpecialDay({ kind: 'anniversary', title: 'Anniversary: made it official', date: '2026-05-17', repeat_yearly: true, since_year: 2026 });
  const date = await addSpecialDay({ kind: 'date_day', title: 'Day out', date: addDays(day, 4), time: '11:00', travel_min: 30, plan: [] });
  await addStop(date.id, { time: '11:00', title: 'Ferry', place: '', tickets: true });
  await addStop(date.id, { time: '13:00', title: 'Lunch by the water', place: '', tickets: null });
  await addStop(date.id, { time: '16:00', title: 'The beach', place: '', tickets: null });
  await addStop(date.id, { time: '20:15', title: 'Ferry back', place: '', tickets: null });
  await addSpecialDay({ kind: 'movie_night', title: 'Movie night', date: addDays(day, 2), time: '21:30', apart: true });
  await addSpecialDay({ kind: 'movie_night', title: 'Movie night', date: addDays(day, -8), time: '21:00' });
  await addSpecialDay({ kind: 'date_day', title: 'Beach walk', date: addDays(day, -16), time: '17:00' });
  await addSpecialDay({ kind: 'movie_night', title: 'Movie night', date: addDays(day, -23), time: '21:30', apart: true });
  await addSpecialDay({ kind: 'date_day', title: 'Dinner out', date: addDays(day, -37), time: '20:00' });
  await addPlan({ title: 'Alibaug', start_date: addDays(day, 25), end_date: addDays(day, 27), time: null, kind: 'trip', going_by: 'ferry', with_name: PARTNER });
  for (const idea of ['Museum', 'Long drive', 'Arcade', 'Old bookshop', 'Cook something new', 'Sunrise walk', 'Pottery class']) await addPartnerNote('ideas', idea);
  for (const [group, text] of [['gifts', 'Left headphone keeps cutting out'], ['likes', 'Hates coriander'], ['likes', 'Wants to see the new museum wing'], ['likes', 'Filter coffee, no sugar']] as const) await addPartnerNote(group, text);
  await findSecret('painted_egg');
}

/** The plans the pages are drawn with: packing, the travel day, or only what is coming. */
export async function seedPlans(show: 'eve' | 'day' | 'coming' = 'coming'): Promise<void> {
  const day = await today();
  const D = (n: number) => addDays(day, n);
  if (show === 'eve') {
    const p = await addPlan({ title: 'Ferry to Alibaug', start_date: D(1), time: '08:15', end_date: D(3), kind: 'trip', going_by: 'ferry', bag: [] });
    for (const t of ['Charger and power bank', 'Swimwear', 'Tickets', 'Water the plants']) await addToBag(p.id, t);
    for (const b of (await db.plans.get(p.id))!.bag!.slice(0, 2)) await tickBag(p.id, b.id);
  }
  if (show === 'day') {
    await addPlan({ title: 'Flight to Goa', start_date: day, time: '14:35', end_date: D(3), end_time: '18:20', leave_at: '11:30', kind: 'trip', going_by: 'flight', with_name: PARTNER, bag: [] });
    await addPlan({ title: 'Check in, Anjuna', start_date: day, time: '18:00', kind: 'other' });
  }
  await addPlan({ title: 'Cinema', start_date: D(2), time: '21:30', place: 'PVR Juhu', kind: 'movie', with_name: PARTNER });
  await addPlan({ title: 'Train to Pune', start_date: D(4), time: '07:10', kind: 'trip', going_by: 'train', with_name: PARTNER });
  await addPlan({ title: 'Goa', start_date: D(45), end_date: D(48), time: '14:35', kind: 'trip', going_by: 'flight' });
}

/** Personal, Work, holidays and birthdays with a few events, as the phone would have sent them. */
export async function seedCalendar(): Promise<void> {
  const day = await today();
  const calendars = nameCalendars([
    { id: '1', name: 'home@gmail.com', owner: 'home@gmail.com', account: 'home@gmail.com', type: 'com.google', colour: '#4c8dff', primary: true, canWrite: true, visible: true },
    { id: '2', name: 'desk@studio.example', owner: 'desk@studio.example', account: 'desk@studio.example', type: 'com.google', colour: '#5be3b4', primary: true, canWrite: true, visible: true },
    { id: '3', name: 'Holidays in India', owner: 'en.indian#holiday@group.v.calendar.google.com', account: 'home@gmail.com', type: 'com.google', colour: '#ffb14e', primary: false, canWrite: false, visible: true },
    { id: '5', name: 'Holidays in India', owner: 'en-gb.indian#holiday@group.v.calendar.google.com', account: 'desk@studio.example', type: 'com.google', colour: '#ffb14e', primary: false, canWrite: false, visible: true },
    { id: '6', name: 'Family', owner: 'family123@group.calendar.google.com', account: 'home@gmail.com', type: 'com.google', colour: '#ff7bac', primary: false, canWrite: true, visible: true },
    { id: '7', name: 'My calendar', owner: 'My calendar', account: 'My calendar', type: 'LOCAL', colour: '#8a8f98', primary: false, canWrite: true, visible: true },
    { id: '8', name: 'Samsung Calendar', owner: 'home@gmail.com', account: 'home@gmail.com', type: 'com.osp.app.signin', colour: '#8a8f98', primary: false, canWrite: true, visible: true },
    { id: '4', name: 'Birthdays', owner: 'addressbook#contacts@group.v.calendar.google.com', account: 'home@gmail.com', type: 'com.google', colour: '#b9a6ff', primary: false, canWrite: false, visible: true },
  ]);
  const at = (n: number, hm: string) => Date.parse(`${addDays(day, n)}T${hm}:00+05:30`);
  const e = (id: string, calendar: string, title: string, n: number, from: string, to: string, place = '') => ({ id, calendar, title, begin: at(n, from), end: at(n, to), allDay: false, place });
  const events = toEvents(
    [
      e('1', '2', 'Edit review call', 0, '11:30', '12:15'),
      e('2', '1', 'Game night with Kabir', 0, '21:00', '23:30', 'Kabir’s place'),
      e('3', '2', 'Client review', 1, '15:00', '16:00'),
      e('4', '1', 'Kabir’s birthday lunch', 3, '13:30', '15:00'),
      { id: '5', calendar: '3', title: 'Christmas', begin: Date.parse(`${day.slice(0, 4)}-12-25T00:00:00Z`), end: Date.parse(`${day.slice(0, 4)}-12-26T00:00:00Z`), allDay: true, place: '' },
      e('6', '2', 'Flight to Delhi', 16, '10:10', '12:25'),
    ],
    calendars,
    new Set(),
  );
  await db.calendar_events.bulkPut(events);
  await db.meta.put({ key: CALENDARS, value: { calendars: calendars.map(({ phoneIds: _, ...c }) => c), at: now().toISOString() } });
}
