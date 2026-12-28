import { describe, expect, it } from 'vitest';
import type { CalEvent } from './calendar';
import counts from './count.fixture.json';
import { countWords, eventKey, forMe, isMeeting, meetingAward, met, notMe, repeats, seriesOf, wasThere } from './meetings';
import { ownHour } from './ownHour';

const e = (id: string, title: string, day = '2026-12-22', p: Partial<CalEvent> = {}): CalEvent => ({ id, calendar: 'c1', calendar_name: 'Work', colour: null, title, starts_at: `${day}T05:30:00Z`, ends_at: `${day}T06:00:00Z`, all_day: false, place: null, link: `l-${id}`, ...p });

describe('meetings', () => {
  const sync = [e('a', 'Morning sync'), e('b', 'Morning  Sync', '2026-12-23'), e('c', 'Morning sync', '2026-12-22', { calendar: 'c2' })];
  it('an event with a time counts, all day and his own hour don’t', () => {
    expect(isMeeting(sync[0])).toBe(true);
    expect(isMeeting(e('d', 'Holiday', '2026-12-25', { all_day: true }))).toBe(false);
    expect(isMeeting(ownHour('2026-12-22', '18:00').cal)).toBe(false);
  });
  it('one of a series is called the same in the same calendar on another day', () => {
    expect(seriesOf(sync[0])).toBe(seriesOf(sync[1]));
    expect([repeats(sync[0], sync), repeats(sync[2], sync)]).toEqual([true, false]);
  });
  it('not for him: only today, or every time', () => {
    expect(forMe(sync, new Set([notMe('l-a')]), {}).map((x) => x.id)).toEqual(['b', 'c']);
    expect(forMe(sync, new Set(), { [seriesOf(sync[0])]: 'Morning sync' }).map((x) => x.id)).toEqual(['c']);
  });
  it('he was there', () => {
    expect(wasThere(sync[0], new Set([met(eventKey(sync[0]))]))).toBe(true);
    expect(wasThere(sync[1], new Set([met(eventKey(sync[0]))]))).toBe(false);
    expect(meetingAward('l-a', '2026-12-22')).toMatchObject({ kind: 'meeting', pts: 15, refId: 'l-a' });
  });
  it.each(counts)('$todo and $meetings: $words', (c) => expect(countWords(c, c.had)).toBe(c.words));
});
