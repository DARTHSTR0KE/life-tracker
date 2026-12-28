import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Every native plugin here behaves like Capacitor's own: a Proxy that turns any name into a
 * method, `then` included (see createPluginMethodWrapper in @capacitor/core). Awaiting one, or
 * returning one from an async function, calls that `then`, which never answers. Steps and
 * reminders hung for good that way, so every wrapper must finish with such a plugin.
 */
const calls = vi.hoisted(() => ({ list: [] as string[] }));
const plugin = vi.hoisted(() => (name: string, answers: Record<string, unknown>) =>
  new Proxy({} as Record<string, unknown>, {
    get(_, prop) {
      if (prop === '$$typeof') return undefined;
      if (prop === 'toJSON') return () => ({});
      return (...args: unknown[]) => {
        calls.list.push(`${name}.${String(prop)}`);
        if (prop === 'addListener') return Promise.resolve({ remove: async () => {} });
        if (typeof prop === 'string' && prop in answers) {
          const a = answers[prop];
          return Promise.resolve(typeof a === 'function' ? (a as (...x: unknown[]) => unknown)(...args) : a);
        }
        return new Promise(() => {}); // e.g. then(): nothing on the phone ever answers it
      };
    },
  }),
);

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'android' },
  registerPlugin: (name: string) =>
    plugin(name, {
      status: { background: true, available: true },
      requestBackground: { background: true },
      schedule: undefined,
      lastReading: { steps: 10, startMs: 1, readAt: 2 },
      readNow: { steps: 10, noRecords: false, error: null },
      sources: { sources: [], error: null },
      saveSnapshot: undefined,
      pendingActions: { actions: [{ id: 'a' }] },
      clearActions: undefined,
      insert: { opened: true },
      access: { read: true, write: true, denied: false },
      ask: { read: true, write: false, denied: false },
      calendars: { calendars: [{ id: '1' }] },
      events: { events: [{ id: '7' }] },
      own: { events: [] },
      save: { id: '8' },
      remove: { removed: true },
      open: { opened: true },
      setPlan: undefined,
      send: { sent: true },
      setUp: { id: 'd', hash: 'h', token: null },
      unsent: undefined,
      forget: undefined,
      background: { free: true, blocked: false },
      openBackground: undefined,
      reach: { notes: true, exact: true, free: true, samsung: true, live: true },
      openReach: undefined,
      last: { list: [{ at: 1, name: 'Call the bank', why: null, phone: false }] },
      test: { why: 'charging' },
    }),
}));
vi.mock('@capgo/capacitor-health', () => ({
  Health: plugin('Health', {
    isAvailable: { available: true },
    checkAuthorization: { readAuthorized: ['steps', 'sleep'] },
    requestAuthorization: { readAuthorized: ['steps', 'sleep'] },
    readSamples: { samples: [{ startDate: '2026-12-21T20:00:00Z', endDate: '2026-12-22T03:00:00Z' }] },
    queryAggregated: { samples: [{ values: { sum: 4321 } }] },
    openHealthConnectSettings: undefined,
  }),
}));
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: plugin('LocalNotifications', {
    checkPermissions: { display: 'granted' },
    requestPermissions: { display: 'granted' },
    createChannel: undefined,
    getPending: { notifications: [{ id: 1 }] },
    cancel: undefined,
    schedule: { notifications: [] },
  }),
}));
vi.mock('@capacitor/app', () => ({ App: plugin('App', { minimizeApp: undefined }) }));
vi.mock('@capacitor-mlkit/barcode-scanning', () => ({
  BarcodeFormat: { Ean13: 'EAN_13', UpcA: 'UPC_A' },
  BarcodeScanner: plugin('BarcodeScanner', {
    isGoogleBarcodeScannerModuleAvailable: { available: true },
    scan: { barcodes: [{ rawValue: '9780306406157' }] },
  }),
}));

const health = await import('./health');
const notifications = await import('./notifications');
const { leaveApp } = await import('./native');
const { scanIsbn } = await import('./barcode');
const widgets = await import('./widgets');
const { addToCalendar } = await import('./calendar');
const { sendIconPlan } = await import('./appIcon');

const NOW = new Date('2026-12-22T10:00:00+05:30');
const DAY = '2026-12-22';
const STUCK = 'stuck';
const finishes = <T>(p: Promise<T>) => Promise.race([p, new Promise<typeof STUCK>((r) => setTimeout(() => r(STUCK), 500))]);

describe('native plugins that answer to every name, like Capacitor’s', () => {
  beforeEach(() => {
    calls.list = [];
  });

  it('reads the steps', async () => {
    expect(await finishes(health.healthStatus())).toEqual({ kind: 'granted', background: true });
    expect(await finishes(health.requestHealthAccess())).toEqual({ kind: 'granted', background: true });
    expect(await finishes(health.readTodaySteps(DAY, NOW))).toMatchObject({ steps: 4321, error: null });
    expect(await finishes(health.openHealthConnectSettings())).toBeUndefined();
    expect(calls.list).toContain('Health.openHealthConnectSettings');
  });

  it('asks for and reads the sleep', async () => {
    expect(await finishes(health.requestSleepAccess())).toBe(true);
    expect(await finishes(health.sleepSessions(NOW, NOW))).toEqual([{ start: Date.parse('2026-12-21T20:00:00Z'), end: Date.parse('2026-12-22T03:00:00Z') }]);
  });

  it('asks for and schedules reminders', async () => {
    expect(await finishes(notifications.notificationPermission())).toBe('granted');
    expect(await finishes(notifications.requestNotificationPermission())).toBe('granted');
    expect(await finishes(notifications.dropOldNotifications())).toBeUndefined();
    expect(calls.list).toContain('LocalNotifications.cancel');
  });

  it('listens for an answer given on a notification or the watch', async () => {
    const off = widgets.onWidgetAction(() => {});
    await vi.waitFor(() => expect(calls.list).toContain('WidgetBridge.addListener'), 500);
    off();
  });

  it('every other plugin finishes too', async () => {
    expect(await finishes(health.readTodayStepsDirect(DAY, NOW))).toMatchObject({ steps: 10 });
    expect(await finishes(health.stepSources(DAY, NOW))).toEqual({ sources: [], error: null });
    expect(await finishes(health.backgroundState())).toMatchObject({ steps: 10 });
    expect(await finishes(health.scheduleBackgroundSteps(0, 15))).toBeUndefined();
    expect(await finishes(leaveApp())).toBe(true);
    expect(await finishes(scanIsbn())).toEqual({ isbn: '9780306406157' });
    expect(await finishes(widgets.pendingWidgetActions())).toEqual([{ id: 'a' }]);
    expect(await finishes(widgets.clearWidgetActions(['a']))).toBeUndefined();
    expect(await finishes(widgets.saveWidgetSnapshot({} as Parameters<typeof widgets.saveWidgetSnapshot>[0]))).toBeUndefined();
    expect(await finishes(sendIconPlan([]))).toBeUndefined();
    expect(await finishes(addToCalendar({ title: 'Trip', start_date: DAY, end_date: null, start_time: null, end_time: null, place: '' } as unknown as Parameters<typeof addToCalendar>[0]))).toBe('opened');
  });

  it('nothing ever asks a plugin for then()', async () => {
    await finishes(health.healthStatus());
    await finishes(notifications.notificationPermission());
    await finishes(leaveApp());
    await finishes(scanIsbn());
    expect(calls.list.filter((c) => c.endsWith('.then'))).toEqual([]);
  });
});

it('the watch answers', async () => {
  const w = await import('./watch');
  expect(await finishes(w.watchStatus())).toMatchObject({ available: true });
  expect(await finishes(w.sendToWatch())).toBe(true);
  expect(await finishes(w.testWatch())).toBe('charging');
  expect(await finishes(w.lastBuzzes())).toHaveLength(1);
  expect(calls.list.filter((n) => n.endsWith('.then'))).toEqual([]);
});

it('the phone says what it lets the app do in the background, and hears the laptop', async () => {
  const phone = await import('./phone');
  const live = await import('./live');
  expect(await finishes(phone.backgroundState())).toEqual({ free: true, blocked: false });
  expect(await finishes(phone.phoneReach())).toEqual({ notes: true, exact: true, free: true, samsung: true, live: true });
  await finishes(phone.openReach('samsung'));
  expect(await finishes(phone.openBackground())).toBeUndefined();
  expect(await finishes(live.setUpLive('https://made-up.example', 'k'))).toEqual({ id: 'd', hash: 'h', token: null });
  expect(await finishes(live.liveStatus())).toMatchObject({ available: true });
  expect(await finishes(live.liveUnsent(true))).toBeUndefined();
  expect(await finishes(live.forgetLive())).toBeUndefined();
  expect(calls.list.filter((n) => n.endsWith('.then'))).toEqual([]);
});

describe('the calendar', () => {
  it('every question to it comes back', async () => {
    const c = await import('./calendar');
    const f = { plan: 'p', title: 'Goa', place: '', begin: 1, end: 2, allDay: false, weekly: false };
    const e = { event_id: '7', starts_at: '2026-12-22T10:00:00Z', ends_at: '2026-12-22T11:00:00Z' };
    const all = Promise.all([c.calendarAccess(), c.askCalendar(), c.phoneCalendars(), c.phoneEvents(['1'], 0, 1), c.ownEvents(), c.saveEvent({ ...f, calendar: '1' }), c.removeEvent('8', 'p'), c.openEvent(e, '2026-12-22')]);
    const stuck = new Promise((r) => setTimeout(r, 500, 'stuck'));
    expect(await Promise.race([all, stuck])).toEqual([{ read: true, write: true, denied: false }, { read: true, write: false, denied: false }, [{ id: '1' }], [{ id: '7' }], [], '8', true, true]);
    c.onCalendarChanged(() => {})();
    await new Promise((r) => setTimeout(r));
    expect(calls.list.filter((n) => n.endsWith('.then'))).toEqual([]);
  });
});
