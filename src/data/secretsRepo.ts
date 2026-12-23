import { newRow, now } from './base';
import { db } from './db';
import { ids } from './sync/ids';

/** Keep a secret you found. Once per account, no points. Returns true the first time. */
export async function findSecret(code: string): Promise<boolean> {
  return db.transaction('rw', db.secrets, async () => {
    if (await db.secrets.where('code').equals(code).first()) return false;
    await db.secrets.add({ ...newRow(), id: ids.secret(code), code, found_at: now().toISOString() });
    return true;
  });
}
