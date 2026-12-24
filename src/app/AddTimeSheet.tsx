import { useEffect, useState } from 'react';
import { Segmented } from '../components/Segmented';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import type { GameSession } from '../data/db';
import { addPlayTime, deletePlayTime, editPlayTime } from '../data/gamesRepo';
import { useTodayKey } from '../data/hooks';
import { NOTHING } from '../data/outcome';
import { RULES } from '../rules/config';
import { addDays, dayKey } from '../rules/day';
import { isQuickPlay } from '../rules/media';
import { useFeedback } from './feedback';
import s from './special.module.css';

type DayChoice = 'today' | 'yesterday' | 'pick';

/** The day a stored session counts for (India time). */
export const sessionDay = (x: Pick<GameSession, 'started_at'>) => dayKey(x.started_at, 0);

/**
 * "Add time" for a game: hours, minutes and the day (Today, Yesterday or a day you pick).
 * Saved as a session that can be edited (open it again from the play log) or undone.
 * Play time pays no points, so a past day changes nothing else.
 */
export function AddTimeSheet({
  gameId,
  title,
  editing,
  open,
  onClose,
}: {
  gameId: string;
  title: string;
  /** A session to edit instead of adding a new one. */
  editing?: GameSession | null;
  open: boolean;
  onClose: () => void;
}) {
  const today = useTodayKey();
  const report = useFeedback((st) => st.report);
  const [h, setH] = useState('1');
  const [m, setM] = useState('0');
  const [choice, setChoice] = useState<DayChoice>('today');
  const [picked, setPicked] = useState(today);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      const mins = editing.minutes ?? 0;
      const d = sessionDay(editing);
      setH(String(Math.floor(mins / 60)));
      setM(String(mins % 60));
      setChoice(d === today ? 'today' : d === addDays(today, -1) ? 'yesterday' : 'pick');
      setPicked(d);
    } else {
      setH('1');
      setM('0');
      setChoice('today');
      setPicked(today);
    }
  }, [open, editing, today]);

  const minutes = (Number(h) || 0) * 60 + (Number(m) || 0);
  const day = choice === 'today' ? today : choice === 'yesterday' ? addDays(today, -1) : picked;
  const valid = minutes > 0 && minutes <= RULES.game.addTimeMaxMin && !!day && day <= today;

  const save = async () => {
    if (!valid) return;
    if (editing) {
      const before = { minutes: editing.minutes ?? 0, day: sessionDay(editing) };
      await editPlayTime(editing.id, minutes, day);
      report(NOTHING, { undo: () => editPlayTime(editing.id, before.minutes, before.day) });
    } else {
      const added = await addPlayTime(gameId, minutes, day);
      report(NOTHING, { undo: () => deletePlayTime(added.id) });
    }
    onClose();
  };

  const remove = async () => {
    if (!editing) return;
    const before = { minutes: editing.minutes ?? 0, day: sessionDay(editing) };
    await deletePlayTime(editing.id);
    report(NOTHING, { undo: async () => void (await addPlayTime(gameId, before.minutes, before.day, isQuickPlay(editing.started_at))) });
    onClose();
  };

  return (
    <Sheet open={open} title={editing ? `Edit time, ${title}` : `Add time, ${title}`} onClose={onClose}>
      <div className={ui.stack}>
        <div className={s.pair}>
          <label className={s.field}>
            <span className={ui.label}>Hours</span>
            <input className={ui.input} inputMode="numeric" value={h} maxLength={2} onChange={(e) => setH(e.target.value.replace(/\D/g, ''))} />
          </label>
          <label className={s.field}>
            <span className={ui.label}>Minutes</span>
            <input className={ui.input} inputMode="numeric" value={m} maxLength={2} onChange={(e) => setM(e.target.value.replace(/\D/g, ''))} />
          </label>
        </div>
        <Segmented
          label="Day"
          value={choice}
          onChange={setChoice}
          options={[
            { value: 'today', label: 'Today' },
            { value: 'yesterday', label: 'Yesterday' },
            { value: 'pick', label: 'Pick a day' },
          ]}
        />
        {choice === 'pick' && (
          <label className={s.field}>
            <span className={ui.label}>Day</span>
            <input className={ui.input} type="date" value={picked} max={today} onChange={(e) => setPicked(e.target.value)} />
          </label>
        )}
        <p className={ui.faint}>Play time fills the bar. Only finishing the game pays.</p>
        <button type="button" className={`${ui.btn} ${ui.primary}`} disabled={!valid} onClick={() => void save()}>
          {editing ? 'Save' : 'Add time'}
        </button>
        {editing && (
          <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => void remove()}>
            Delete this session
          </button>
        )}
      </div>
    </Sheet>
  );
}
