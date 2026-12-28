import Dexie from 'dexie';
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { create } from 'zustand';
import { receiveCalendar } from '../calendarSync';
import { db } from '../db';
import { removePhone } from '../live';
import { withDefaults, type Settings } from '../settings';
import { showLook } from '../theme';
import { SyncEngine } from './engine';
import type { FreshAlso } from './fresh';
import { getSupabase, SupabaseRemote } from './supabase';
import { SYNCED_TABLES, type SyncedTable } from './tables';
import { setLocalWriteListener } from './track';

export type SyncStatus = 'off' | 'signed-out' | 'syncing' | 'synced' | 'offline' | 'error';

interface SyncState {
  status: SyncStatus;
  email: string | null;
  pending: number;
  lastSyncedAt: string | null;
  error: string | null;
}

export const useSync = create<SyncState>(() => ({
  status: getSupabase() ? 'signed-out' : 'off',
  email: null,
  pending: 0,
  lastSyncedAt: null,
  error: null,
}));

const PUSH_DEBOUNCE_MS = 1500;
const PULL_DEBOUNCE_MS = 300;
const HEARTBEAT_MS = 60_000;

let signedInAs: string | null = null;
/** Who is signed in, for what doesn't go through the sync engine (calendarSync.ts). */
export const signedIn = (): string | null => signedInAs;

let engine: SyncEngine | null = null;
let channel: RealtimeChannel | null = null;
let running: Promise<void> | null = null;
let again = false;
let pushTimer: ReturnType<typeof setTimeout> | undefined;
let pullTimer: ReturnType<typeof setTimeout> | undefined;
const pullTables = new Set<SyncedTable>();

function online(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

async function refreshPending(): Promise<void> {
  if (engine) useSync.setState({ pending: await engine.pendingCount() });
}

/** One push + pull at a time; a request during a run queues one more run. */
export function syncNow(tables?: readonly SyncedTable[]): Promise<void> {
  if (!engine) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  const e = engine;
  running = (async () => {
    if (!online()) {
      useSync.setState({ status: 'offline' });
      await refreshPending();
      return;
    }
    useSync.setState({ status: 'syncing' });
    try {
      await e.syncNow(tables);
      useSync.setState({ status: 'synced', lastSyncedAt: new Date().toISOString(), error: null });
    } catch (err) {
      useSync.setState({ status: online() ? 'error' : 'offline', error: err instanceof Error ? err.message : String(err) });
    }
    await refreshPending();
  })().finally(() => {
    running = null;
    if (again && engine) {
      again = false;
      void syncNow();
    }
  });
  return running;
}

/** Start fresh in his account and here. Waits for a sync that is under way; throws when it didn't happen. */
export async function freshOnline(also: readonly FreshAlso[]): Promise<void> {
  while (running) await running;
  const e = engine;
  if (!e) throw new Error('Not signed in');
  const job = e.startFresh(also);
  running = job
    .catch(() => undefined)
    .finally(() => {
      running = null;
    });
  await job;
  again = false;
  useSync.setState({ status: 'synced', lastSyncedAt: new Date().toISOString(), error: null });
  await refreshPending();
}

const heard = { writes: new Set<() => void>(), answers: new Set<() => void>() };
const listen = (to: Set<() => void>) => (f: () => void) => {
  to.add(f);
  return () => void to.delete(f);
};
/** Something was changed on this device (its pop-up too), not by a sync. Returns how to stop. */
export const onLocalWrites = listen(heard.writes);
/** The phone sent an answer while its app was closed (answers.ts). */
export const onAnswers = listen(heard.answers);

function schedulePush(): void {
  heard.writes.forEach((f) => f());
  if (!engine) return;
  // Called from inside the write's own transaction, which may be over before the count starts.
  void Dexie.ignoreTransaction(refreshPending).catch(() => undefined);
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => void syncNow([]), PUSH_DEBOUNCE_MS);
}

function schedulePull(table: SyncedTable): void {
  pullTables.add(table);
  clearTimeout(pullTimer);
  pullTimer = setTimeout(() => {
    const tables = [...pullTables];
    pullTables.clear();
    void syncNow(tables);
  }, PULL_DEBOUNCE_MS);
}

function subscribe(sb: SupabaseClient, userId: string): void {
  channel = sb.channel(`lt-sync-${userId}`);
  for (const table of SYNCED_TABLES) {
    channel.on('postgres_changes', { event: '*', schema: 'public', table, filter: `user_id=eq.${userId}` }, () => schedulePull(table));
  }
  // He started fresh on another device.
  channel.on('postgres_changes', { event: '*', schema: 'public', table: 'fresh_starts', filter: `user_id=eq.${userId}` }, () => schedulePull('profiles'));
  // The phone sent its calendar.
  channel.on('postgres_changes', { event: '*', schema: 'public', table: 'calendar_state', filter: `user_id=eq.${userId}` }, () => void receiveCalendar());
  // An answer from the phone or the watch.
  channel.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'answers', filter: `user_id=eq.${userId}` }, () => heard.answers.forEach((f) => f()));
  channel.subscribe((state) => {
    // After a reconnect, catch up on anything Realtime missed.
    if (state === 'SUBSCRIBED') {
      heard.answers.forEach((f) => f());
      void syncNow();
      void receiveCalendar();
    }
  });
}

/** A look chosen on another device (or saved before this install): show it when that profile arrives. */
export function followSyncedTheme(table: SyncedTable, rows: Record<string, unknown>[]): void {
  if (table !== 'profiles') return;
  const raw = rows[rows.length - 1]?.settings as Partial<Settings> | undefined;
  if (raw?.theme) showLook(withDefaults(raw));
}

async function start(sb: SupabaseClient, userId: string, email: string | null): Promise<void> {
  if (engine) return;
  engine = new SyncEngine(db, new SupabaseRemote(sb), userId, followSyncedTheme);
  useSync.setState({ email, status: 'syncing' });
  setLocalWriteListener(schedulePush);
  subscribe(sb, userId);
  signedInAs = userId;
  void receiveCalendar();
  await syncNow();
}

async function stop(): Promise<void> {
  setLocalWriteListener(() => {});
  if (channel) await getSupabase()?.removeChannel(channel);
  channel = null;
  engine = null;
  signedInAs = null;
  useSync.setState({ status: getSupabase() ? 'signed-out' : 'off', email: null, pending: 0, error: null });
}

let booted = false;

/** Same-device windows (the Windows app's floating panel) tell the main window about their writes. */
const RELAY_CHANNEL = 'lt-local-writes';

function relayChannel(): BroadcastChannel | null {
  return typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(RELAY_CHANNEL);
}

/**
 * For the floating panel window: it shares this device's database with the main window but does
 * not run its own sync engine. Its writes are marked dirty as usual and the main window is told
 * to push them now.
 */
export function relayLocalWrites(): void {
  const ch = relayChannel();
  if (ch) setLocalWriteListener(() => ch.postMessage('write'));
}

/** Call once at app start: restores the session, keeps sync running while signed in. */
export function bootSync(): void {
  const sb = getSupabase();
  if (!sb || booted) return;
  booted = true;
  sb.auth.onAuthStateChange((event, session) => {
    // Supabase advises not to await other Supabase calls inside this callback.
    setTimeout(() => {
      if (session?.user) void start(sb, session.user.id, session.user.email ?? null);
      else if (event === 'SIGNED_OUT') void stop();
    }, 0);
  });
  const relay = relayChannel();
  if (relay) relay.onmessage = () => schedulePush();
  window.addEventListener('online', () => void syncNow());
  window.addEventListener('offline', () => useSync.setState({ status: 'offline' }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') {
      // Put away: what he just did goes up now, not in a moment that may not come.
      if (useSync.getState().pending) void syncNow([]);
      return;
    }
    void syncNow();
    void receiveCalendar();
  });
  setInterval(() => void syncNow(), HEARTBEAT_MS);
}

export class AuthError extends Error {}

/** Sign in with email and password (the user is created in the Supabase dashboard). */
export async function signInWithPassword(email: string, password: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) throw new AuthError('Sync is not set up in this build.');
  const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new AuthError(error.message === 'Invalid login credentials' ? 'That email and password don’t match.' : error.message);
}

/** Fallback, step 1: email a one-time code (creates the account on first use). */
export async function sendCode(email: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) throw new AuthError('Sync is not set up in this build.');
  const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
  if (error) throw new AuthError(error.message);
}

/** Step 2: check the code. On success the auth listener starts sync. */
export async function verifyCode(email: string, code: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) throw new AuthError('Sync is not set up in this build.');
  const { error } = await sb.auth.verifyOtp({ email: email.trim(), token: code.replace(/\s/g, ''), type: 'email' });
  if (error) throw new AuthError(error.message);
}

/** Sign out. Data stays on this device; it just stops syncing. */
export async function signOut(): Promise<void> {
  await removePhone().catch(() => undefined);
  await getSupabase()?.auth.signOut();
  await stop();
}
