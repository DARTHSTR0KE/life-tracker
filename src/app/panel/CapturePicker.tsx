// After jotting something down: when it is for, and work or personal. It starts on Someday and the list
// for the time of day, so Save alone is enough. Nothing typed is lost: when Someday is full, it is kept as a note.
import { useState } from 'react';
import { BoxPicker } from '../../components/BoxPicker';
import { Btn, TextLink } from '../../components/kit';
import { Segmented } from '../../components/Segmented';
import { useHelps, useSettings, useTodayKey } from '../../data/hooks';
import { workOf } from '../../data/settings';
import { captureTask } from '../../data/tasksRepo';
import { captureDefaults } from '../../rules/capture';
import type { Quadrant } from '../../rules/config';
import type { TaskList } from '../../rules/tasks';
import { useVocab } from '../../theme/themeStore';
import { fill } from '../../theme/vocabulary';
import { WhenLine } from '../WhenPicker';
import ui from '../../components/ui.module.css';
import s from './panel.module.css';

export function CapturePicker({ text, onSaved, onBack }: { text: string; onSaved: (message: string) => void; onBack: () => void }) {
  const v = useVocab();
  const settings = useSettings();
  const [defaults] = useState(() => captureDefaults(new Date(), workOf(settings)));
  const [quadrant, setQuadrant] = useState<Quadrant | null>(null);
  const [list, setList] = useState<TaskList>(defaults.list);
  const [time, setTime] = useState<string | null>(null);
  const today = useTodayKey();
  const forToday = quadrant === 1 || quadrant === 3;
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { firstStep, needsTime } = useHelps();
  const [first, setFirst] = useState('');

  const save = async () => {
    if (busy) return;
    if (needsTime && quadrant && forToday && !time) return setMessage('What time today?');
    setBusy(true);
    try {
      const r = await captureTask(text, { quadrant, list }, defaults, quadrant && forToday && time ? { day: today, time } : undefined, first);
      if (!r) return;
      if (r.kind === 'full') setMessage(fill(v.capture.full, { box: v.boxes[r.quadrant - 1] }));
      else onSaved(r.kind === 'note' ? fill(v.capture.savedNote, { box: v.boxes[defaults.quadrant - 1] }) : fill(v.capture.saved, { box: v.boxes[r.quadrant - 1] }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={s.picker}>
      <h2 className={s.sheetTitle}>{text}</h2>
      <BoxPicker value={quadrant ?? defaults.quadrant} onChange={(q) => (setQuadrant(q), setMessage(null))} label={v.capture.pickTitle} />
      {forToday && <WhenLine day={today} minutes={null} time={time} onTime={setTime} />}
      {firstStep && <input className={ui.input} value={first} onChange={(e) => setFirst(e.target.value)} placeholder="The first thing I do is…" aria-label="The first thing I do is" maxLength={120} autoComplete="off" />}
      <Segmented
        value={list}
        onChange={setList}
        label="Work or personal"
        options={[
          { value: 'work', label: 'Work' },
          { value: 'personal', label: 'Personal' },
        ]}
      />
      {message && (
        <p className={s.quiet} role="status">
          {message}
        </p>
      )}
      <Btn block disabled={busy} onClick={() => void save()}>
        {v.capture.save}
      </Btn>
      <TextLink quiet onClick={onBack}>
        Change the words
      </TextLink>
    </div>
  );
}
