import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { useNotes } from '../data/hooks';
import { deleteNote } from '../data/tasksRepo';
import { CapturePicker } from '../components/CapturePicker';
import { cleanCapture } from '../rules/capture';
import { useVocab } from '../theme/themeStore';
import s from './tasks.module.css';

/**
 * Capture, then pick a box (Phase 4b): type a line, then the 2×2 box picker and Work/Personal
 * save it as a task (skipping parks it). Older unsorted notes are listed below to sort.
 */
export function BrainDumpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const v = useVocab();
  const notes = useNotes();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [picking, setPicking] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  return (
    <Sheet open={open} title={v.brainDump} onClose={onClose}>
      {picking ? (
        <CapturePicker
          key={picking}
          text={picking}
          onSaved={(msg) => {
            setPicking(null);
            setText('');
            setFlash(msg);
          }}
        />
      ) : (
      <form
        className={ui.stack}
        onSubmit={(e) => {
          e.preventDefault();
          const t = cleanCapture(text);
          if (t) {
            setFlash(null);
            setPicking(t);
          }
        }}
      >
        <textarea
          className={`${ui.input} ${s.textarea}`}
          autoFocus
          placeholder="What’s on your mind? Get it out, sort it later."
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={v.brainDump}
        />
        <button type="submit" className={`${ui.btn} ${ui.primary}`} disabled={!text.trim()}>
          Next · pick a box
        </button>
        {flash && (
          <p className={ui.faint} role="status">
            {flash}
          </p>
        )}
      </form>
      )}
      {notes.length > 0 && <span className={ui.label}>Sort · {notes.length} unsorted</span>}
      <ul className={s.notes}>
        {notes.map((n) => (
          <li key={n.id} className={ui.listRow}>
            <span className={s.noteText}>{n.text}</span>
            <span className={ui.row}>
              <button type="button" className={ui.chip} onClick={() => navigate(`/tasks/new?note=${n.id}`)}>
                Make task
              </button>
              <button type="button" className={s.iconBtn} aria-label="Delete note" onClick={() => deleteNote(n.id)}>
                <Trash2 size={16} aria-hidden />
              </button>
            </span>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
