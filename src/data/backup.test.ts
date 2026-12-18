import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { BadBackupError, exportData, importData, parseBackup } from './backup';
import { ensureSeeded, pointsBalance, setClock } from './base';
import { db, LifeDb } from './db';
import { updateToday } from './habitsRepo';
import { addTask } from './tasksRepo';

setClock(() => new Date('2026-12-17T04:30:00Z'));
let n = 0;

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});

describe('export and import', () => {
  it('round-trips into a fresh device with the same points', async () => {
    await updateToday({ pushups_done: true, plank_done: true });
    await addTask({ title: 'Pay rent', list: 'personal', quadrant: 1, estimate_min: 5, due_date: null, steps: ['Open the bank app'] });
    const json = JSON.stringify(await exportData());
    expect(json).not.toContain('_dirty');
    const fresh = new LifeDb(`import-${++n}`);
    await importData(parseBackup(json), fresh);
    expect(await fresh.tasks.count()).toBe(1);
    expect(await fresh.task_steps.count()).toBe(1);
    let pts = 0;
    await fresh.ledger.each((r) => {
      pts += r.pts_delta;
    });
    expect(pts).toBe(await pointsBalance());
    expect((await fresh.tasks.toArray())[0]._dirty).toBe(1);
  });

  it('importing the same file twice never doubles points', async () => {
    await updateToday({ pushups_done: true });
    const backup = await exportData();
    await importData(backup);
    await importData(backup);
    expect(await pointsBalance()).toBe(30);
    expect(await db.rewards.count()).toBe(2);
  });

  it('rejects files that are not an export', () => {
    expect(() => parseBackup('nope')).toThrow(BadBackupError);
    expect(() => parseBackup('{"app":"other","tables":{}}')).toThrow(BadBackupError);
  });
});
