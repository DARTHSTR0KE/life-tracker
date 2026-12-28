// "gym at 7 tomorrow", "call mum friday 18:00", "~15 min": plain rules on the device, no AI.
// What was understood is always shown as chips that can be changed before saving.
import type { Quadrant } from './config';
import { addDays, dayFrom, dayKey, istClock, minuteOfDay, type DayRule } from './day';

export interface QuickAdd {
  title: string;
  day: string | null;
  /** 'HH:MM' */
  time: string | null;
  minutes: number | null;
  /** "by friday": the day it has to be done by, not the day you pick it up. */
  by?: boolean;
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH_RE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const pad = (n: number) => String(n).padStart(2, '0');

function realDate(y: number, m: number, d: number): string | null {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null;
}
/** A day and month: this year, or next year when it has passed. */
function dayMonth(d: number, m: number, today: string): string | null {
  const y = Number(today.slice(0, 4));
  const key = realDate(y, m, d);
  return key && key < today ? realDate(y + 1, m, d) : key;
}

/** "Chapter 10", "room 20": the number belongs to the word. */
const NUMBERED = /^(chapters?|ch|part|page|pages|pp?|no|nr|number|#|vol|volume|issue|level|section|room|step|day|week|round|gate|platform|bus|flight|episode|ep|season|version|v|route|at|by|to|and|of|than|or|x|₹|rs)$/i;

export function parseQuickAdd(text: string, now: Date | number, rolloverMin?: DayRule): QuickAdd {
  const today = dayKey(now, rolloverMin);
  const { hour, minute } = istClock(now);
  let rest = ` ${text.replace(/\s+/g, ' ').trim()} `;
  let day: string | null = null;
  let time: string | null = null;
  let minutes: number | null = null;
  let tonight = false;
  let by = false;
  /** Takes the first match out of the text when `use` accepts it. */
  const take = (re: RegExp, use: (m: RegExpExecArray) => boolean) => {
    const m = re.exec(rest);
    if (m && use(m)) {
      if (day && !by && /^ by /i.test(m[0])) by = !time;
      rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`;
    }
  };

  // How long: "~15 min", "for 1 h 30 m", "45m", "2 hours".
  take(/ (?:~ ?|for |about )?(\d{1,2}(?:\.5)?) ?(?:h|hr|hrs|hours?)(?: ?(\d{1,2}) ?(?:m|min|mins|minutes?))?(?= |,|\.)/i, (m) => {
    minutes = Math.round(Number(m[1]) * 60) + Number(m[2] ?? 0);
    return minutes > 0;
  });
  if (minutes === null)
    take(/ (?:~ ?|for |about )?(\d{1,3}) ?(?:m|min|mins|minutes?)(?= |,|\.)/i, (m) => {
      minutes = Number(m[1]) || null;
      return minutes !== null;
    });

  // "Call Asha for 30".
  if (minutes === null) take(/ (?:~ ?|for )(\d{1,3}) $/i, (m) => !!(minutes = Number(m[1]) || null));

  // Which day.
  take(/ (?:on |by )?(day after tomorrow|tomorrow|tmrw|tmr|today|tonight)(?= |,|\.)/i, (m) => {
    const w = m[1].toLowerCase();
    tonight = w === 'tonight';
    day = w === 'today' || w === 'tonight' ? today : addDays(today, w.startsWith('day') ? 2 : 1);
    return true;
  });
  if (!day)
    take(new RegExp(` (?:on |by )?(\\d{1,2})(?:st|nd|rd|th)? (?:of )?${MONTH_RE}(?= |,|\\.)`, 'i'), (m) => {
      day = dayMonth(Number(m[1]), MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, today);
      return !!day;
    });
  if (!day)
    take(/ (?:on |by )?(\d{1,2})\/(\d{1,2})(?= |,)/, (m) => {
      day = dayMonth(Number(m[1]), Number(m[2]), today);
      return !!day;
    });
  if (!day)
    take(/ (?:on |by |this )?(next )?(sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?(?= |,|\.)/i, (m) => {
      const full = /day$/i.test(m[0].trim());
      // "sat", "sun" and "wed" are words too: a short one counts only after on/by/this/next, or at the end.
      if (!full && !/^ (on|by|this|next) /i.test(m[0]) && rest.slice(m.index + m[0].length).trim()) return false;
      const want = WEEKDAYS.findIndex((d) => d.startsWith(m[2].toLowerCase().slice(0, 3)));
      const cur = new Date(`${today}T00:00:00Z`).getUTCDay();
      day = addDays(today, ((want - cur + 7) % 7 || 7) + (m[1] && (want - cur + 7) % 7 !== 0 ? 7 : 0));
      return true;
    });

  // What time.
  take(/ (?:at |@ ?|by )?([01]?\d|2[0-3])[:.]([0-5]\d) ?(am|pm)?(?= |,|\.)/i, (m) => {
    time = clock(Number(m[1]), Number(m[2]), m[3]);
    return !!time;
  });
  if (!time)
    take(/ (?:at |@ ?|by )?(1[0-2]|0?[1-9]) ?(am|pm)(?= |,|\.)/i, (m) => {
      time = clock(Number(m[1]), 0, m[2]);
      return true;
    });
  if (!time)
    take(/ (?:at |@ ?)(2[0-3]|1?\d)(?= |,|\.)/i, (m) => {
      const h = Number(m[1]);
      // A bare hour: 1 to 6 is the afternoon; 7 to 11 is the morning unless that has gone today.
      const gone = (!day || day === today) && h * 60 <= hour * 60 + minute;
      time = h >= 1 && (h <= 6 || (h < 12 && gone)) ? `${pad(h + 12)}:00` : `${pad(h)}:00`;
      return true;
    });
  if (!time) take(/ (?:at |by )?(noon)(?= |,|\.)/i, () => !!(time = '12:00'));

  // "Call Asha 15": a bare number at the end is how long, when nothing else says it.
  if (minutes === null && !time)
    take(/ (\S+) +(\d{1,3}) +$/, (m) => {
      const n = Number(m[2]);
      if (NUMBERED.test(m[1]) || !(n === 2 || (n >= 5 && n <= 480 && n % 5 === 0))) return false;
      minutes = n;
      // Only the number goes.
      rest = `${rest.slice(0, m.index)} ${m[1]} `;
      return false;
    });

  // A time with no day: today, or tomorrow when it has gone.
  const from = dayFrom(today, rolloverMin);
  if (time && !day) day = minuteOfDay(time, from) <= minuteOfDay(hour * 60 + minute, from) ? addDays(today, 1) : today;

  // "tonight at 00:30", said in the evening, is after midnight: the next date.
  if (time && tonight && minuteOfDay(time, from) < 6 * 60 && minuteOfDay(time, from) <= minuteOfDay(hour * 60 + minute, from)) day = addDays(today, 1);

  const title = rest.replace(/\s+/g, ' ').replace(/\s+([,.])/g, '$1').replace(/^[\s,.~-]+|[\s,~-]+$/g, '');
  return title ? { title: title[0].toUpperCase() + title.slice(1), day, time, minutes, ...(by && !time ? { by } : {}) } : { title: text.trim(), day: null, time: null, minutes: null };
}
function clock(h: number, m: number, half?: string): string | null {
  if (half && h > 12) return null;
  const hh = !half ? h : half.toLowerCase() === 'pm' ? (h % 12) + 12 : h % 12;
  return `${pad(hh)}:${pad(m)}`;
}

/** The box to offer first, from what was understood and the tab you are on. Always changeable. The star is his alone. */
export function quickAddBox(q: QuickAdd, today: string, tab: 'today' | 'week' | 'someday' = 'today'): Quadrant {
  if (q.day && q.day > today) return 2;
  if (!q.day && tab === 'week') return 2;
  if (!q.day && tab === 'someday') return 4;
  return 3;
}
