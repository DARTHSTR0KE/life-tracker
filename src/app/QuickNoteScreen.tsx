// [36] A quick note: one line, and where it goes. Opens straight from the home screen, the side button
// or the assistant gesture (lifetracker://quick-note), so it has no bar and closes the app again.
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, TextLink } from '../components/kit';
import { CardPage } from '../components/Page';
import { Ask, Chips } from '../components/rows';
import ui from '../components/ui.module.css';
import { ensureSeeded } from '../data/base';
import { addPartnerNote } from '../data/partnerRepo';
import { useHidden } from '../data/onlyMine';
import { addNote } from '../data/tasksRepo';
import { leaveApp } from '../platform/native';
import { cleanCapture } from '../rules/capture';
import { PARTNER_GROUP_LABELS, PARTNER_GROUPS, type PartnerGroup } from '../rules/partner';
import css from './tasks/tasks.module.css';

type Place = 'sort' | 'task' | 'about';
const PLACES = [
  { value: 'sort', label: 'Sort it later' },
  { value: 'task', label: 'A task' },
  { value: 'about', label: 'About Ar' },
] as const satisfies readonly { value: Place; label: string }[];

export function QuickNoteScreen() {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const hidden = useHidden();
  const [place, setPlace] = useState<Place>('sort');
  const [group, setGroup] = useState<PartnerGroup>('likes');
  const [kept, setKept] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => void ensureSeeded(), []);
  useEffect(() => {
    if (!kept) field.current?.focus();
  }, [kept]);
  // Next time the app opens normally it shows Today, not this.
  const close = async () => {
    navigate('/', { replace: true });
    await leaveApp();
  };
  const line = cleanCapture(text);
  const keep = async () => {
    if (!line) return field.current?.focus();
    if (place === 'task') return navigate(`/tasks/new?text=${encodeURIComponent(line)}`, { replace: true });
    if (place === 'about') await addPartnerNote(group, line);
    else await addNote(line);
    setKept(place === 'about' ? `Kept under ${PARTNER_GROUP_LABELS[group]}.` : 'It waits under Tasks until you sort it.');
    setText('');
  };
  if (kept)
    return (
      <CardPage picture="coffee" back={() => void close()} say="Kept" sub={kept}>
        <Btn block size="lg" className={css.save} onClick={() => void close()}>
          Close
        </Btn>
        <div className={css.links}>
          <TextLink onClick={() => setKept(null)}>Another one</TextLink>
        </div>
      </CardPage>
    );
  return (
    <CardPage picture="coffee" back={() => void close()} say="Jot it down" label="Quick note">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void keep();
        }}
      >
        <input ref={field} className={`${ui.input} ${css.jot}`} autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Anything" aria-label="Quick note" enterKeyHint="done" autoComplete="off" />
        <Ask>Where does it go?</Ask>
        <Chips label="Where does it go?" value={place} options={hidden ? PLACES.filter((p) => p.value !== 'about') : PLACES} onChange={setPlace} />
        {place === 'about' && (
          <>
            <Ask>What about Ar?</Ask>
            <Chips label="What about Ar?" value={group} options={PARTNER_GROUPS.map((g) => ({ value: g, label: PARTNER_GROUP_LABELS[g] }))} onChange={setGroup} />
          </>
        )}
        <Btn type="submit" block size="lg" className={css.save} disabled={!line}>
          Keep it
        </Btn>
      </form>
    </CardPage>
  );
}
