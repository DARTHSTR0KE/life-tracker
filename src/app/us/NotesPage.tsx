// [56] Things about Ar, and what to do with them: a day out, something to eat, a present.
import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Btn, cx, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { Chips, GoRow } from '../../components/rows';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import type { PartnerNote } from '../../data/db';
import { usePartnerNotes } from '../../data/hooks';
import { useHidden } from '../../data/onlyMine';
import { NOTHING } from '../../data/outcome';
import { addPartnerNote, deletePartnerNote, restorePartnerNote, updatePartnerNote } from '../../data/partnerRepo';
import { groupFor, noteWord, PARTNER_GROUP_LABELS, PARTNER_GROUPS, type PartnerGroup, type PartnerNoteLike } from '../../rules/partner';
import { count } from '../../rules/words';
import { useFeedback } from '../feedback';
import { useBack } from '../plans/PlanPage';
import css from '../plans/plan.module.css';

const FIRST = 4;

/** Newest first: what is known about her, and which of it is good for a day out, a meal or a present. */
export function ideasFrom<T extends PartnerNoteLike>(notes: readonly T[]) {
  const live = notes.filter((n) => !n.deleted_at).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const word = new Map(live.map((n) => [n.id, noteWord(n)]));
  const about = live.filter((n) => n.category !== 'ideas');
  return {
    about,
    forDays: [...live.filter((n) => n.category === 'ideas'), ...about.filter((n) => word.get(n.id) === 'places')],
    toEat: about.filter((n) => ['food', 'drinks'].includes(word.get(n.id)!) && !/\b(hates?|can[’']?t stand|allergic|no |never|doesn[’']?t)\b/i.test(n.text)),
    presents: about.filter((n) => n.category === 'gifts'),
    word,
  };
}

/** "Wants to see the new museum wing" is planned as "The new museum wing". */
export function planWords(note: string): string {
  const t = note.replace(/^\s*((she|he|they)\s+)?(wants?|would (like|love)|loves?|likes?|enjoys?)\s+(to\s+(see|visit|try|go to|go)\s+)?/i, '').trim() || note.trim();
  return t[0].toUpperCase() + t.slice(1);
}

function Write({ label, onAdd }: { label: string; onAdd: (text: string) => Promise<unknown> }) {
  const [text, setText] = useState('');
  return (
    <form
      className={css.write}
      onSubmit={async (e) => {
        e.preventDefault();
        if (text.trim() && (await onAdd(text))) setText('');
      }}
    >
      <input className={ui.input} value={text} onChange={(e) => setText(e.target.value)} placeholder={label} aria-label={label} enterKeyHint="done" autoComplete="off" maxLength={500} />
      <button type="submit" className={css.round} aria-label="Add it">
        <Icon name="plus" size={22} />
      </button>
    </form>
  );
}

export function NotesPage() {
  const back = useBack('/us');
  const [params] = useSearchParams();
  const hidden = useHidden();
  const { about, word } = ideasFrom(usePartnerNotes());
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const note = about.find((n) => n.id === open);
  if (hidden) return <Navigate to="/us" replace />;
  if (params.get('group') === 'ideas') return <Navigate to="/us/ideas" replace />;
  const shown = all ? about : about.slice(0, FIRST);
  return (
    <CardPage picture="date" back={back} say="Things about Ar">
      <Write label="Something to remember" onAdd={(t) => addPartnerNote(groupFor(t), t)} />
      <div className={css.facts}>
        {shown.map((n) => (
          <GoRow key={n.id} line plain title={n.text} small={word.get(n.id)} onClick={() => setOpen(n.id)} />
        ))}
        {about.length === 0 && <p className={css.none}>How the coffee has to be, what made her laugh, a present seen in a window. It all helps later.</p>}
      </div>
      <Btn block size="lg" className={css.save} to="/us/ideas">
        Ideas from these
      </Btn>
      {about.length > shown.length && (
        <div className={css.links}>
          <TextLink onClick={() => setAll(true)}>{count(about.length - shown.length, 'more', 'more')}</TextLink>
        </div>
      )}
      {note && <NoteSheet note={note} onClose={() => setOpen(null)} />}
    </CardPage>
  );
}

const GROUPS = PARTNER_GROUPS.map((g) => ({ value: g, label: g === 'gifts' ? 'Present ideas' : g === 'notes' ? 'Good to know' : PARTNER_GROUP_LABELS[g] }));

function NoteSheet({ note, onClose }: { note: PartnerNote; onClose: () => void }) {
  const [text, setText] = useState(note.text);
  const [group, setGroup] = useState<PartnerGroup>(note.category);
  const report = useFeedback((s) => s.report);
  return (
    <Sheet open title="About Ar" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await updatePartnerNote(note.id, { text, category: group });
          onClose();
        }}
      >
        <input className={ui.input} value={text} onChange={(e) => setText(e.target.value)} aria-label="The note" maxLength={500} autoComplete="off" />
        <div className={css.chips}>
          <Chips label="What is it?" value={group} options={GROUPS} onChange={setGroup} />
        </div>
        <Btn type="submit" block size="lg" className={css.save} disabled={!text.trim()}>
          Save
        </Btn>
        <div className={css.links}>
          <TextLink
            quiet
            onClick={async () => {
              await deletePartnerNote(note.id);
              report(NOTHING, { undo: () => restorePartnerNote(note.id) });
              onClose();
            }}
          >
            Delete it
          </TextLink>
        </div>
      </form>
    </Sheet>
  );
}

/** What can come of it: tap one and it becomes a plan or a task. */
export function IdeasPage() {
  const back = useBack('/us');
  const navigate = useNavigate();
  const notes = usePartnerNotes();
  const { forDays, toEat, presents } = ideasFrom(notes);
  const [lucky, setLucky] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const hidden = useHidden();
  const note = notes.find((n) => n.id === open);
  if (hidden) return <Navigate to="/us" replace />;
  const roll = () => {
    const rest = forDays.filter((i) => i.id !== lucky);
    setLucky((rest[Math.floor(Math.random() * rest.length)] ?? forDays[0])?.id ?? null);
  };
  const plan = (what: string, text: string) => navigate(`/us/plans/new?what=${what}&text=${encodeURIComponent(planWords(text))}`);
  const group = (title: string, items: PartnerNote[], go: (text: string) => void) =>
    items.length > 0 && (
      <section aria-label={title}>
        <p className={css.group}>{title}</p>
        {items.map((n) => (
          <div key={n.id} className={cx(n.id === lucky && css.lucky)}>
            <GoRow line title={n.text} onClick={() => go(n.text)} />
          </div>
        ))}
      </section>
    );
  const none = forDays.length + toEat.length + presents.length === 0;
  return (
    <CardPage picture="date" back={back} say="Ideas for a day out" sub={none ? 'What you note about Ar turns up here, ready to become a plan.' : 'Tap one and it becomes a plan.'}>
      <Write label="An idea for the two of you" onAdd={(t) => addPartnerNote('ideas', t)} />
      {group('For a day out', forDays, (t) => plan('day_out', t))}
      {group('To eat and drink', toEat, (t) => plan('dinner', t))}
      {group('Presents', presents, (t) => navigate(`/tasks/new?text=${encodeURIComponent(t)}`))}
      {forDays.length > 1 && (
        <Btn block size="lg" icon="dice" className={css.save} onClick={roll}>
          Pick one for us
        </Btn>
      )}
      <div className={css.links}>
        {lucky && <TextLink onClick={() => plan('day_out', notes.find((n) => n.id === lucky)!.text)}>Plan it</TextLink>}
        {lucky && (
          <TextLink quiet onClick={() => setOpen(lucky)}>
            Change it
          </TextLink>
        )}
      </div>
      {note && <NoteSheet note={note} onClose={() => setOpen(null)} />}
    </CardPage>
  );
}
