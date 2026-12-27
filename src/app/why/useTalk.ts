// "Sunday, five minutes" (docs/FEATURE-WHY-THINGS-SLIP.md § 2): whether the talk is waiting, for the
// card on Today, the pop-up and the phone's note.
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { weekShort } from '../../content/mentor';
import { factOf } from '../../data/factsRepo';
import { useSlips, useSpecialDays, useTries } from '../../data/hooks';
import { forTwo, nextTalkDay, readSaid, talkDayName, talkOf, type Talk } from '../../rules/slipWeeks';
import { saidOf } from '../../rules/tries';
import type { Day } from '../useDay';

export interface TalkAhead extends Talk {
  day: string;
  /** It is time, and he hasn't said good night: the card is there. */
  on: boolean;
}

/** The next talk, today's or one of the coming days', with what is known by now. */
export function useTalk(d: Day): TalkAhead | null {
  const { talkDay } = d.settings;
  const slips = useSlips();
  const tries = useTries();
  const special = useSpecialDays();
  const day = nextTalkDay(d.day, talkDay);
  // Until this is read nothing shows: the card doesn't come and go again.
  const over = useLiveQuery(async () => (day ? !!readSaid(await factOf(day, 'talk')).over : true), [day], true);
  return useMemo(() => {
    if (!day) return null;
    const now = d.now.getTime();
    const talk = talkOf({ day, talk: talkDay, slips, tries, both: forTwo(day, d.plans, special, d.partner), over });
    return talk && { ...talk, day, on: day === d.day && now >= talk.at && d.settings.goodnightDay !== d.evening };
  }, [day, d.day, d.evening, d.now, d.plans, d.partner, d.settings.goodnightDay, talkDay, slips, tries, special, over]);
}

/** Its two lines: what slipped, or whether what he tried did help. */
export const talkWords = (t: Pick<TalkAhead, 'n' | 'judge' | 'day'>): { title: string; sub: string } => ({
  title: t.judge ? `Did ${saidOf(t.judge)} help?` : weekShort(t.n),
  sub: `${talkDayName(new Date(`${t.day}T12:00:00Z`).getUTCDay())}, five minutes`,
});
