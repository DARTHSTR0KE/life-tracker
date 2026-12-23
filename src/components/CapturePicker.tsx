import { useState } from 'react';
import type { Quadrant } from '../rules/config';
import { captureDefaults, type CaptureResult } from '../rules/capture';
import type { TaskList } from '../rules/tasks';
import { WhenLine } from '../app/WhenPicker';
import { useSettings, useTodayKey } from '../data/hooks';
import { captureTask } from '../data/tasksRepo';
import { useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { BoxPicker } from './BoxPicker';
import { Segmented } from './Segmented';
import ui from './ui.module.css';
import styles from './CapturePicker.module.css';
import { workOf } from '../data/settings';

/**
 * After typing into the brain dump (panel, phone) or Quick note: pick a box and Work/Personal,
 * then save as a task (Phase 4b). Starts on Park it and the list for the time of day, so Save
 * or Skip both land in Park it if you don't pick. `onSaved` gets a short line to show.
 */
export function CapturePicker({
  text,
  onSaved,
  compact = false,
}: {
  text: string;
  onSaved: (message: string, result: CaptureResult) => void;
  compact?: boolean;
}) {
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
  const park = v.boxes[defaults.quadrant - 1];

  const save = async (q: Quadrant | null) => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await captureTask(text, { quadrant: q, list }, defaults, q && forToday && time ? { day: today, time } : undefined);
      if (!r) return;
      if (r.kind === 'full') setMessage(fill(v.capture.full, { box: v.boxes[r.quadrant - 1] }));
      else onSaved(r.kind === 'note' ? fill(v.capture.savedNote, { box: park }) : fill(v.capture.saved, { box: v.boxes[r.quadrant - 1] }), r);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`${styles.picker} ${compact ? styles.compact : ''}`}>
      <p className={styles.text}>{text}</p>
      <span className={styles.label}>{v.capture.pickTitle}</span>
      <BoxPicker value={quadrant ?? defaults.quadrant} onChange={setQuadrant} label={v.capture.pickTitle} />
      {forToday && <WhenLine day={today} minutes={null} time={time} onTime={setTime} />}
      <Segmented
        value={list}
        onChange={setList}
        label="Work or personal"
        small={compact}
        options={[
          { value: 'work', label: 'Work' },
          { value: 'personal', label: 'Personal' },
        ]}
      />
      {message && (
        <p className={styles.message} role="status">
          {message}
        </p>
      )}
      <div className={styles.actions}>
        <button type="button" className={`${ui.btn} ${ui.primary}`} disabled={busy} onClick={() => void save(quadrant)}>
          {v.capture.save}
        </button>
        <button type="button" className={ui.btn} disabled={busy} onClick={() => void save(null)}>
          {fill(v.capture.skip, { box: park })}
        </button>
      </div>
    </div>
  );
}
