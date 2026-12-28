import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { exportData } from '../backup';
import { appendLedger, ensureSeeded, newRow, setClock } from '../base';
import { setFact } from '../factsRepo';
import { db, ME } from '../db';
import { seedDemo } from '../demo';
import { claimReward } from '../shopRepo';
import { addNote, finishFocus, startFocus, completeTask, planTask } from '../tasksRepo';
import { finishBook } from '../booksRepo';
import { addPartnerNote } from '../partnerRepo';
import { addSpecialDay, seedSpecialDays, startLive } from '../specialDaysRepo';
import { addPlan } from '../plansRepo';
import { findSecret } from '../secretsRepo';
import { ids } from './ids';
import { toRemote } from './engine';
import { SYNCED_TABLES } from './tables';
import { addSeries, readChapter } from '../seriesRepo';

/**
 * Columns of the Supabase tables (supabase/migrations), as listed by information_schema.
 * If a local field is added, add the column in a new migration and here, or every push fails.
 */
const REMOTE_COLUMNS: Record<string, string> = {
  achievements: 'code,created_at,deleted_at,id,server_at,unlocked_at,updated_at,user_id',
  books: 'author,cover_url,created_at,current_page,deleted_at,finished_at,id,isbn,mood,ol_key,pace,pages_total,server_at,started_at,status,title,updated_at,user_id',
  brain_dump: 'created_at,deleted_at,id,server_at,sorted_at,text,updated_at,user_id',
  focus_sessions: 'actual_min,completed,created_at,deleted_at,id,planned_min,server_at,started_at,task_id,updated_at,user_id',
  game_sessions: 'created_at,deleted_at,ended_at,game_id,id,minutes,server_at,started_at,updated_at,user_id',
  games: 'aim,all_hours,cover_url,created_at,deleted_at,est_hours,finished_at,hltb_main_hours,hours_logged,id,igdb_id,mood,pace,platform,plus_hours,server_at,status,title,updated_at,user_id',
  habit_days: 'created_at,day,deleted_at,field_at,id,pages_read,plank_done,pushups_done,server_at,status,steps,steps_source,steps_synced_at,updated_at,user_id',
  inventory: 'created_at,deleted_at,double_xp_until,freeze_slots,freezes_held,id,server_at,updated_at,user_id',
  partner_notes: 'category,created_at,deleted_at,id,server_at,text,updated_at,user_id',
  secrets: 'code,created_at,deleted_at,found_at,id,server_at,updated_at,user_id',
  day_facts: 'created_at,day,deleted_at,id,kind,server_at,updated_at,user_id,value',
  slips: 'created_at,day,deleted_at,easier,est_min,had_steps,id,list,moved_to,nth,plan_time,reason,server_at,task_id,title,updated_at,user_id',
  tries: 'after,before,created_at,deleted_at,ends_on,id,idea,own_words,reason,server_at,started_on,updated_at,user_id,verdict',
  special_days: 'all_day,apart,created_at,date,day,deleted_at,film,group,id,kind,month,plan,plan_final,reminders,repeat_yearly,server_at,since_year,started_at,time,title,travel_min,updated_at,user_id,who,with_name',
  plans: 'bag,calendar,calendar_event,created_at,deleted_at,end_date,end_time,going_by,id,kind,leave_at,left_at,place,repeat_weekly,server_at,start_date,stops,tickets,time,title,travel_min,updated_at,user_id,who,with_name',
  ledger: 'created_at,day,deleted_at,id,kind,note,pts_delta,ref_id,ref_type,server_at,ts,updated_at,user_id,xp_delta',
  profiles: 'created_at,deleted_at,id,server_at,settings,updated_at,user_id',
  reading_logs: 'book_id,created_at,day,deleted_at,id,pages,server_at,updated_at,user_id',
  series: 'author,chapter,chapters_out,checked_at,cover_url,created_at,deleted_at,ended,finished_at,id,kind,link,out_day,server_at,source,source_id,source_out,status,tell,title,updated_at,user_id,weekday',
  series_logs: 'chapters,created_at,day,deleted_at,id,pages,series_id,server_at,updated_at,user_id',
  redemptions: 'claimed_at,cost,created_at,deleted_at,id,reward_id,server_at,updated_at,user_id',
  rewards: 'active,cost,created_at,deleted_at,id,name,server_at,sort_order,updated_at,user_id',
  task_steps: 'created_at,deleted_at,done,est_min,id,server_at,sort_order,task_id,title,updated_at,user_id',
  tasks: 'actual_min,calendar_event,calendar_event_at,completed_at,created_at,deleted_at,due_date,enough,estimate_min,hold_at,hold_line,id,list,plan_day,plan_time,quadrant,remind_again,server_at,sort_order,status,title,updated_at,user_id,wait,wait_who',
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('rows sent to Supabase match its tables', () => {
  it('every field the app writes has a column, and every id is a uuid', async () => {
    setClock(() => new Date('2026-12-17T04:30:00Z'));
    await Promise.all(db.tables.map((t) => t.clear()));
    await ensureSeeded();
    await seedDemo();
    await appendLedger([{ ts: '2026-12-17T04:30:00.000Z', kind: 'grant', xp_delta: 0, pts_delta: 5000, ref_type: 'test', ref_id: 'x', day: '2026-12-17', note: null }]);
    await claimReward(ids.reward('Good food order'));
    await addNote('Call the plumber');
    await addPartnerNote('gifts', 'Polaroid camera');
    await seedSpecialDays();
    await addSpecialDay({ kind: 'date_day', title: 'Date day', date: '2026-12-27' });
    await startLive((await addSpecialDay({ kind: 'movie_night', title: 'Movie', date: '2026-12-29', film: 'Film' })).id);
    await addPlan({ title: 'Goa trip', start_date: '2027-03-22', end_date: '2027-03-24', time: null, place: 'Goa' });
    await findSecret('painted_egg');
    const task = (await db.tasks.toArray())[0];
    await finishFocus(await startFocus(task.id, 25), true);
    await completeTask(task.id);
    await finishBook((await db.books.toArray())[0].id);
    const ts = '2026-12-17T04:30:00.000Z';
    await db.games.add({ id: crypto.randomUUID(), user_id: null, created_at: ts, updated_at: ts, deleted_at: null, igdb_id: null, title: 'G', cover_url: null, platform: 'PS5', hltb_main_hours: null, est_hours: 20, status: 'playing', hours_logged: 1, finished_at: null, plus_hours: null, all_hours: null, aim: null, mood: null, pace: null });
    await db.game_sessions.add({ id: crypto.randomUUID(), user_id: null, created_at: ts, updated_at: ts, deleted_at: null, game_id: crypto.randomUUID(), started_at: ts, ended_at: null, minutes: null });

    await setFact('2026-12-17', 'heart', '1');
    await planTask((await db.tasks.filter((t) => t.status === 'open' && t.quadrant === 1).first())!.id, '2026-12-19', null);
    await db.tries.add({ ...newRow(), idea: 'Two minutes', reason: 'no_start', own_words: null, started_on: '2026-12-17', ends_on: '2026-12-31', verdict: null, before: null, after: null });

    await readChapter((await addSeries({ title: 'Kite School', kind: 'manga', chapter: 86.5, weekday: 7 })).id);

    const backup = await exportData();
    const user = '11111111-1111-4111-8111-111111111111';
    for (const name of SYNCED_TABLES) {
      const rows = backup.tables[name] ?? [];
      expect(rows.length, `${name} has rows in this test`).toBeGreaterThan(0);
      const allowed = new Set(REMOTE_COLUMNS[name].split(','));
      for (const r of rows) {
        const remote = toRemote(name, r as never, user);
        for (const k of Object.keys(remote)) expect(allowed.has(k), `${name}.${k}`).toBe(true);
        expect(remote.id, `${name}.id`).toMatch(UUID);
        for (const k of ['task_id', 'reward_id', 'book_id', 'game_id', 'series_id'])
          if (remote[k] != null) expect(remote[k], `${name}.${k}`).toMatch(UUID);
      }
    }
    expect(await db.inventory.get(ME)).toBeTruthy();
  });
});
