import { describe, expect, it } from 'vitest';
import { liveDay, type LiveDay } from './scene';

const at = (hm: string, day = '2026-12-22') => Date.parse(`${day}T${hm}:00+05:30`);
const iso = (hm: string, day?: string) => new Date(at(hm, day)).toISOString();
const day = (p: Partial<LiveDay>): LiveDay => ({ id: 'd', kind: 'date_day', date: '2026-12-22', started_at: null, ...p });

describe('the date day or film going on', () => {
  it('a date day is live on its day only, a movie night for six hours, and neither once deleted', () => {
    const now = at('15:00');
    expect(liveDay([day({ started_at: iso('11:00') })], now)?.id).toBe('d');
    expect(liveDay([day({ started_at: iso('11:00', '2026-12-21') })], now)).toBeNull();
    expect(liveDay([day({ started_at: iso('11:00'), deleted_at: iso('12:00') })], now)).toBeNull();
    const film = day({ kind: 'movie_night', started_at: iso('22:00', '2026-12-21') });
    expect(liveDay([film], at('00:30'))?.id).toBe('d');
    expect(liveDay([film], at('04:00'))).toBeNull();
  });
});

