import { describe, expect, it } from 'vitest';
import { at12, hour12, read12, say12, span12, time12 } from './clock12';
const NOW = 11 * 60 + 20;
const TO = 26 * 60;
describe('twelve hours', () => {
  it('says them', () => {
    expect([say12(0), say12(720), say12(930), say12(1470), say12(545)]).toEqual(['12:00 am', '12:00 pm', '3:30 pm', '12:30 am', '9:05 am']);
    expect([hour12(660), hour12(1440)]).toEqual(['11 am', '12 am']);
    expect([span12(930, 975), span12(690, 735)]).toEqual(['3:30 to 4:15 pm', '11:30 am to 12:15 pm']);
    expect([time12('15:30'), time12('09:05'), at12(Date.parse('2026-12-22T15:30:00+05:30'))]).toEqual(['3:30 pm', '9:05 am', '3:30 pm']);
  });
  it('reads them: without am or pm the next one that comes', () => {
    const r = (t: string) => read12(t, NOW, TO);
    expect(['330', '3:30', '3.30pm', '3p', '15:30', '12', '1230', '11:30'].map(r)).toEqual([930, 930, 930, 900, 930, 720, 750, 690]);
    expect([r('1 am'), r('12:30am'), r('1')]).toEqual([1500, 1470, 780]);
  });
  it('nothing in the past or after he sleeps, and no nonsense', () => {
    expect([read12('9am', NOW, TO), read12('3 am', NOW, TO), read12('13pm', NOW, TO), read12('soon', NOW, TO), read12('2575', NOW, TO)]).toEqual([null, null, null, null, null]);
  });
});
