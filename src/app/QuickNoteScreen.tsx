import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CapturePicker } from '../components/CapturePicker';
import ui from '../components/ui.module.css';
import { ensureSeeded } from '../data/base';
import { useSettings } from '../data/hooks';
import { addPartnerNote } from '../data/partnerRepo';
import { cleanCapture } from '../rules/capture';
import { PARTNER_GROUP_LABELS, PARTNER_GROUPS, partnerName, type PartnerGroup } from '../rules/partner';
import { leaveApp } from '../platform/native';
import { useVocab } from '../theme/themeStore';
import s from './quickNote.module.css';

type Step = { kind: 'type' } | { kind: 'task'; text: string } | { kind: 'partner'; text: string } | { kind: 'done'; message: string };

/**
 * Quick note (Phase 4b): one line, then "Add to my tasks" (box picker) or "Add to {partner}
 * notes" (pick the group). Opens straight from the Android "Quick note" launcher entry, the
 * home-screen shortcut, Samsung's side button / lock-screen shortcut, or the digital-assistant
 * gesture (lifetracker://quick-note). Full screen, no navigation bar, so it's one thumb away.
 */
export function QuickNoteScreen() {
  const v = useVocab();
  const navigate = useNavigate();
  const settings = useSettings();
  const name = partnerName(settings.partnerName);
  const [text, setText] = useState('');
  const [step, setStep] = useState<Step>({ kind: 'type' });
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => void ensureSeeded(), []);
  useEffect(() => {
    if (step.kind === 'type') inputRef.current?.focus();
  }, [step.kind]);

  const close = async () => {
    setText('');
    setStep({ kind: 'type' });
    // Next time the app opens normally it shows Today, not this screen.
    navigate('/', { replace: true });
    await leaveApp();
  };
  const again = () => {
    setText('');
    setStep({ kind: 'type' });
  };
  const line = cleanCapture(text);

  return (
    <main className={s.screen} aria-label="Quick note">
      <header className={s.head}>
        <h1 className={s.title}>Quick note</h1>
        <button type="button" className={ui.btn} onClick={() => void close()}>
          Close
        </button>
      </header>

      {step.kind === 'type' && (
        <form className={ui.stack} onSubmit={(e) => e.preventDefault()}>
          <input
            ref={inputRef}
            className={`${ui.input} ${s.input}`}
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What’s on your mind?"
            aria-label="Quick note"
            enterKeyHint="done"
          />
          <button type="button" className={`${ui.btn} ${ui.primary} ${s.big}`} disabled={!line} onClick={() => line && setStep({ kind: 'task', text: line })}>
            Add to my tasks
          </button>
          <button type="button" className={`${ui.btn} ${s.big}`} disabled={!line} onClick={() => line && setStep({ kind: 'partner', text: line })}>
            Add to {name} notes
          </button>
        </form>
      )}

      {step.kind === 'task' && (
        <>
          <CapturePicker text={step.text} onSaved={(message) => setStep({ kind: 'done', message })} />
          <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => setStep({ kind: 'type' })}>
            {v.panel.back}
          </button>
        </>
      )}

      {step.kind === 'partner' && (
        <div className={ui.stack}>
          <p className={s.text}>{step.text}</p>
          <span className={ui.label}>Which group?</span>
          <div className={s.groups} role="group" aria-label={`${name} notes group`}>
            {PARTNER_GROUPS.map((g: PartnerGroup) => (
              <button
                key={g}
                type="button"
                className={`${ui.btn} ${s.groupBtn}`}
                onClick={async () => {
                  await addPartnerNote(g, step.text);
                  setStep({ kind: 'done', message: `Saved to ${name} notes · ${PARTNER_GROUP_LABELS[g]}` });
                }}
              >
                {PARTNER_GROUP_LABELS[g]}
              </button>
            ))}
          </div>
          <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => setStep({ kind: 'type' })}>
            {v.panel.back}
          </button>
        </div>
      )}

      {step.kind === 'done' && (
        <div className={ui.stack}>
          <p className={s.done} role="status">
            {step.message}
          </p>
          <button type="button" className={`${ui.btn} ${ui.primary} ${s.big}`} onClick={() => void close()}>
            Done
          </button>
          <button type="button" className={`${ui.btn} ${s.big}`} onClick={again}>
            Another note
          </button>
        </div>
      )}
    </main>
  );
}
