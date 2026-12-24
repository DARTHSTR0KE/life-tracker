import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { HabitDial } from '../../components/HabitDial';
import type { IconName } from '../../components/Icon';
import { Bar } from '../../components/kit';
import { Card, ListPage } from '../../components/Page';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import { computeStats } from '../../data/achievementsRepo';
import { useUnlocked } from '../../data/hooks';
import { BADGES, nextMilestone, STREAK_MILESTONES, type BadgeCode } from '../../rules/achievements';
import { useVocab } from '../../theme/themeStore';
import { useMe } from './useMe';
import css from './me.module.css';

const nf = (n: number) => n.toLocaleString('en-IN');
const ICONS: Record<BadgeCode, IconName> = { comeback: 'again', first_book: 'book', bookworm: 'shelf', million_steps: 'steps', game_finisher: 'pad', clean_desk_20: 'work', do_first_100: 'target', early_bird: 'sun', night_owl_reformed: 'moon', full_week: 'cal_ok' };

interface Item {
  code: string;
  icon: IconName;
  name: string;
  desc: string;
  pts: number;
  got: boolean;
  /** 0 to 1. */
  part: number;
  progress?: string;
}

/** Badges: the ones he has, then how far the others are. */
export function BadgesScreen() {
  const v = useVocab();
  const me = useMe();
  const unlocked = useUnlocked();
  const stats = useLiveQuery(() => computeStats(), [me.pts, me.day]);
  const [open, setOpen] = useState<Item | null>(null);
  const next = nextMilestone(me.streak);
  const items: Item[] = [
    ...STREAK_MILESTONES.map((m): Item => {
      const got = unlocked.has(m.code);
      const at = Math.min(me.streak, m.days);
      return { code: m.code, icon: 'flame', name: `${m.days} days`, desc: `${m.days} good days in a row`, pts: m.pts, got, part: got ? 1 : at / m.days, progress: `${at} of ${m.days} days` };
    }),
    ...BADGES.map((b): Item => {
      const got = unlocked.has(b.code);
      if (b.hidden && !got) return { code: b.code, icon: 'lock', name: 'A secret one', desc: v.hiddenBadgeHint, pts: b.pts, got, part: 0 };
      const value = stats ? Math.min(b.value(stats), b.target) : 0;
      return { code: b.code, icon: ICONS[b.code], name: v.badges[b.code].name, desc: v.badges[b.code].desc, pts: b.pts, got, part: got ? 1 : Math.min(0.97, value / b.target), progress: b.target > 1 ? `${nf(value)} of ${nf(b.target)}` : undefined };
    }),
  ].sort((a, b) => Number(b.got) - Number(a.got) || b.part - a.part);
  return (
    <ListPage title="Badges" sub={`${me.badges.have} of ${me.badges.all}`} back="/me" picture="walk" cols="7fr 5fr">
      <Card label="Badges">
        <ul className={css.badges}>
          {items.map((i) => (
            <li key={i.code}>
              <button type="button" onClick={() => setOpen(i)} aria-label={`${i.name}${i.got ? ', yours' : i.progress ? `, ${i.progress}` : ''}`}>
                <HabitDial icon={i.icon} f={i.part} size={62} />
                <span>{i.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
      <Card title={`Level ${me.level}`} note={`${nf(me.toNext)} XP to level ${me.level + 1}`}>
        <div className={css.next}>
          <Bar value={me.levelPart} label={`Level ${me.level}`} />
          {next && (
            <>
              <p>
                <b>{me.streak ? `Day ${me.streak} of ${next.days}` : `${next.days} days in a row`}</b>
                <span>+{nf(next.pts)} when you get there</span>
              </p>
              <Bar value={me.streak / next.days} label={`${me.streak} of ${next.days} days in a row`} />
            </>
          )}
          <p>
            <b>Best so far</b>
            <span>
              {me.best} {me.best === 1 ? 'day' : 'days'} in a row
            </span>
          </p>
        </div>
      </Card>
      <Sheet open={!!open} title={open?.name ?? ''} onClose={() => setOpen(null)}>
        {open && (
          <>
            <p>{open.desc}</p>
            {!open.got && open.progress && <Bar value={open.part} label={open.name} />}
            <p className={ui.muted}>
              {open.got ? 'Yours' : (open.progress ?? 'Not yet')}, {nf(open.pts)} points
            </p>
          </>
        )}
      </Sheet>
    </ListPage>
  );
}
