// Answers from a reminder, a widget or the watch while the phone's app was closed (docs/FEATURE-ROUND-3.md
// § 12). They wait on the phone and, sent by the phone itself, in his account; the first app that is open
// does them. Each has an id and counts once, on all devices together.
import { db } from './db';
import { noteSeen } from './remoteActions';
import { getSupabase } from './sync/supabase';
import { isWidgetAction, type WidgetAction } from './widgetActions';

const APP = 'app:id';
/** This installation. Not the phone's own name in `devices`: every app has one. */
export async function appId(): Promise<string> {
  const known = (await db.meta.get(APP))?.value as string | undefined;
  if (known) return known;
  const id = crypto.randomUUID();
  await db.meta.put({ key: APP, value: id });
  return id;
}

/** Everything that waits in his account, now for this app. `mine`: what the phone holds and has sent, or tried to. */
export async function takeAnswers(mine: readonly WidgetAction[] = []): Promise<WidgetAction[] | 'offline' | 'signed-out'> {
  const sb = getSupabase();
  if (!sb) return 'signed-out';
  try {
    const { data, error: out } = await sb.auth.getSession();
    if (!data.session) return out ? 'offline' : 'signed-out';
    const { data: rows, error } = await sb.rpc('lt_take_answers', { app: await appId(), mine: mine.map(({ id, type, target, day, ts }) => ({ id, act: { type, target, day }, ts: Math.round(ts) })) });
    if (error) return 'offline';
    return ((rows ?? []) as { id: string; act: object; at: string }[]).map((r) => ({ ...r.act, id: r.id, ts: Date.parse(r.at) })).filter(isWidgetAction);
  } catch {
    return 'offline';
  }
}

/**
 * The phone's own queue: what this app may do now, and which ones another app has done already. What was
 * sent waits until his account can be asked: done twice, an hour would be two.
 */
export async function mayDo(queue: readonly unknown[]): Promise<{ now: unknown[]; elsewhere: string[] }> {
  const sent = queue.filter((a): a is WidgetAction => isWidgetAction(a) && a.sent === true);
  const rest = queue.filter((a) => !sent.includes(a as WidgetAction));
  const got = sent.length ? await takeAnswers(sent) : [];
  if (got === 'signed-out') return { now: [...queue], elsewhere: [] };
  if (got === 'offline') return { now: rest, elsewhere: [] };
  const elsewhere = sent.filter((a) => !got.some((x) => x.id === a.id));
  await noteSeen(elsewhere.map((a) => a.target));
  return { now: [...rest, ...got], elsewhere: elsewhere.map((a) => a.id) };
}
