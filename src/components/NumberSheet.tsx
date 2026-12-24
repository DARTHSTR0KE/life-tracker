import { useEffect, useState, type ReactNode } from 'react';
import { Btn } from './kit';
import { Sheet } from './Sheet';
import ui from './ui.module.css';

/** Type a number, or tap a quick amount. */
export function NumberSheet({ open, title, initial, onClose, onSave, quick, label = 'Save', note, extra }: { open: boolean; title: string; initial: number; onClose: () => void; onSave: (n: number) => void; quick?: { label: string; run: () => void }[]; label?: string; note?: string; /** Under everything. */ extra?: ReactNode }) {
  const [text, setText] = useState('');
  useEffect(() => {
    if (open) setText(String(initial || ''));
  }, [open, initial]);
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <form
        className={ui.stack}
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(text.replace(/[^\d]/g, ''));
          if (Number.isFinite(n)) onSave(n);
          onClose();
        }}
      >
        {quick && (
          <div className={ui.chips}>
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                className={ui.chip}
                onClick={() => {
                  q.run();
                  onClose();
                }}
              >
                {q.label}
              </button>
            ))}
          </div>
        )}
        <input className={ui.input} inputMode="numeric" autoFocus value={text} onChange={(e) => setText(e.target.value)} aria-label={title} />
        <Btn type="submit" block>
          {label}
        </Btn>
        {note && <p className={ui.faint}>{note}</p>}
      </form>
      {extra}
    </Sheet>
  );
}
