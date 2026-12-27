import { useRef, useState } from 'react';
import { Deck } from '../../components/Deck';
import { cx, Heading, TextLink, Tick } from '../../components/kit';
import { WideHead } from '../../components/PageHead';
import ui from '../../components/ui.module.css';
import { useUnderDate, type useTodaySheets } from '../TodayScreen';
import { ForYesterday } from '../ForYesterday';
import { HabitRow } from '../Habits';
import { useDeck, useDeckActions } from '../useDeck';
import { usePicture } from '../../scenes/backdrop';
import { useRoom } from '../../scenes/room';
import { usePictureNow } from '../usePictureNow';
import { useSecretsOut } from '../useSecretsOut';
import { useTaskActions } from '../useTaskActions';
import { shortDay, type Day } from '../useDay';
import { WholeDaySheet } from '../WholeDay';
import { DayLine } from './DayLine';
import css from './wideToday.module.css';

/** This many tasks without a time stand on the card; the rest is behind "See the whole day". */
const LOOSE = 2;
/** From the top of the day line down, as drawn. */
const CARDS = 372;

/** Today on the laptop: the room fills the window, the day is a line, and under it what is on. */
export function WideToday({ d, sheets }: { d: Day; sheets: ReturnType<typeof useTodaySheets> }) {
  const { cards } = useDeck(d);
  const { run, open, pointsOf } = useDeckActions(d, sheets);
  const act = useTaskActions();
  const [whole, setWhole] = useState(false);
  const loose = [...d.route.whenever.filter((s) => s.id !== cards[0].id), ...d.waits.map((t) => ({ id: t.id, title: t.title, task: t, kind: 'task' as const, time: null }))];
  const below = useRef<HTMLDivElement>(null);
  usePicture(usePictureNow(d), { cards: useRoom(below, CARDS), secrets: useSecretsOut(d) });
  return (
    <div className={css.page}>
      <WideHead title={
          <button type="button" className={css.day} onClick={() => setWhole(true)} title="See the whole day">
            {shortDay(d.day)}
          </button>
        } sub={useUnderDate(d)} />
      <div className={css.room} />
      <div ref={below}>
        <DayLine d={d} onOpenTask={sheets.openTask} onOpenStop={sheets.openStop} onWhole={() => setWhole(true)} />
        <div className={css.cols}>
          <Deck big cards={cards} onAct={run} onOpen={open} pointsOf={pointsOf} />
          <section className={cx(ui.glass, css.card)} aria-label="No time yet">
            <div className={css.head}>
              <Heading>No time yet</Heading>
              <TextLink onClick={sheets.add}>Add</TextLink>
            </div>
            {loose.slice(0, loose.length > LOOSE ? LOOSE - 1 : LOOSE).map((s) => (
              <div key={s.id} className={css.row}>
                <button type="button" onClick={() => (s.task ? sheets.openTask(s.task.id) : sheets.openStop(s))}>
                  <span className={ui.cut}>{s.title}</span>
                </button>
                {s.task && <Tick done={false} label={s.title} onChange={() => void act.done(s.task!)} />}
              </div>
            ))}
            {!loose.length && <p className={cx(css.row, ui.muted)}>Nothing left without a time.</p>}
            {(loose.length !== LOOSE || d.before.length > 0) && (
              <div className={css.row}>
                <button type="button" className={css.all} onClick={() => setWhole(true)}>
                  {loose.length > LOOSE ? `See the whole day, ${loose.length - LOOSE + 1} more` : 'See the whole day'}
                </button>
              </div>
            )}
          </section>
          <section className={cx(ui.glass, css.card, css.habits)} aria-label="Every day">
            <div className={css.head}>
              <Heading>Every day</Heading>
              <ForYesterday plain />
            </div>
            <HabitRow size={58} quiet />
          </section>
        </div>
      </div>
      {whole && <WholeDaySheet d={d} sheets={sheets} onClose={() => setWhole(false)} />}
    </div>
  );
}
