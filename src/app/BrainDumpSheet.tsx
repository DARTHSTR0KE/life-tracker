import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { useNotes } from '../data/hooks';
import { addNote, deleteNote } from '../data/tasksRepo';
import { useVocab } from '../theme/themeStore';
import s from './tasks.module.css';

/** Capture instantly, sort later: a note becomes a task (via New task) or is deleted. Never blocked by the cap. */
export function BrainDumpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const v = useVocab();
  const notes = useNotes();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  return (
    <Sheet open={open} title={v.brainDump} onClose={onClose}>
      <form
        className={ui.stack}
        onSubmit={async (e) => {
          e.preventDefault();
          await addNote(text);
          setText('');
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
          Save note
        </button>
      </form>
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
