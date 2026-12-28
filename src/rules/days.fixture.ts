// Special days for the tests, all made up.
import type { SpecialDayData } from './specialDays';

const day = (id: string, kind: SpecialDayData['kind'], group: SpecialDayData['group'], md: string, title: string, since_year: number | null = null) => ({
  id, kind, group, date: null, month: Number(md.slice(0, 2)), day: Number(md.slice(3)), since_year, repeat_yearly: true, title, reminders: null, time: null, started_at: null, plan: [], plan_final: false, // prettier-ignore
});
export const MADE_UP_DAYS = [
  day('partner_birthday', 'birthday', 'partner', '08-21', "{partner}'s birthday"),
  day('official', 'anniversary', 'anniversary', '03-05', 'Anniversary: made it official', 2026),
  day('met', 'anniversary', 'anniversary', '02-11', 'Anniversary: first met', 2025),
  day('asha', 'birthday', 'family', '01-14', "Asha's birthday"),
  day('ravi', 'birthday', 'friend', '10-02', "Ravi's birthday"),
  day('tara', 'birthday', 'friend', '12-04', "Tara's birthday"),
];
