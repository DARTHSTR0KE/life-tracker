// [38] Quick notes, one at a time: today, this week, someday, something about Ar, or away.
import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Heading, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { Ask, Option, Options } from '../../components/rows';
import type { BrainDumpNote } from '../../data/db';
import { useHelps, useNotes, useTodayKey } from '../../data/hooks';
import { NOTHING } from '../../data/outcome';
import { useHidden } from '../../data/onlyMine';
import { addPartnerNote, deletePartnerNote } from '../../data/partnerRepo';
import { deleteNote, restoreNote } from '../../data/tasksRepo';
import { addDays, dayKey, istClock } from '../../rules/day';
import { PARTNER_GROUP_LABELS, PARTNER_GROUPS, type PartnerGroup } from '../../rules/partner';
import type { TaskList } from '../../rules/tasks';
import { useFeedback } from '../feedback';
import { useTaskActions } from '../useTaskActions';
import { AddTask } from './AddTask';
import { lastList, rememberList } from './lastList';
import { ListPicker } from './OneTask';
import css from './tasks.module.css';

/** "noted today", "noted last night". */
export function noted(at: string, today: string): string {
  const day = dayKey(at);
  if (day === today) return 'noted today';
  if (day !== addDays(today, -1)) return 'noted earlier';
  return istClock(new Date(at)).hour >= 18 ? 'noted last night' : 'noted yesterday';
}

export function SortScreen() {
  const notes = [...useNotes()].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const today = useTodayKey();
  const navigate = useNavigate();
  const act = useTaskActions();
  const hidden = useHidden();
  const report = useFeedback((s) => s.report);
  const [list, setList] = useState<TaskList>(lastList);
  const [step, setStep] = useState<'where' | 'today' | 'week' | 'about'>('where');
  const [total, setTotal] = useState(notes.length);
  useEffect(() => setTotal((t) => Math.max(t, notes.length)), [notes.length]);
  const note = notes[0];
  const { firstStep } = useHelps();
  const back = () => navigate('/tasks');
  // Loading for a moment, or a link to an empty list.
  if (!note) return total > 0 ? <Navigate to="/tasks" replace /> : <CardPage picture="mentor" back={back} say="All sorted" sub="Anything you jot down waits here until you say where it goes." />;
  if (step === 'today' || step === 'week') return <AddTask key={note.id} start={{ noteId: note.id, title: note.text, list, span: step }} onClose={() => setStep('where')} />;

  const put = async (place: 'week' | 'someday') => {
    rememberList(list);
    await act.sort(note, place, list, true);
  };
  const about = async (n: BrainDumpNote, group: PartnerGroup) => {
    const added = await addPartnerNote(group, n.text);
    await deleteNote(n.id);
    setStep('where');
    report(NOTHING, { text: `Kept under ${PARTNER_GROUP_LABELS[group]}`, undo: async () => void (added && (await deletePartnerNote(added.id)), await restoreNote(n.id)) });
  };
  const which = (
    <>
      <Heading as="h3" size="title" className={css.note}>
        {note.text}
      </Heading>
      <p className={css.noted}>
        {total > 1 ? `${total - notes.length + 1} of ${total}, ` : ''}
        {total > 1 ? noted(note.created_at, today) : noted(note.created_at, today).replace(/^n/, 'N')}
      </p>
    </>
  );
  if (step === 'about')
    return (
      <CardPage picture="mentor" back={() => setStep('where')} say="What about Ar?">
        {which}
        <Options>
          {PARTNER_GROUPS.map((g) => (
            <Option key={g} onClick={() => void about(note, g)}>
              {PARTNER_GROUP_LABELS[g]}
            </Option>
          ))}
        </Options>
      </CardPage>
    );
  return (
    <CardPage key={note.id} picture="mentor" back={back} say="Where does this go?">
      {which}
      <Options>
        <Option icon="today" onClick={() => setStep('today')}>
          Today
        </Option>
        <Option icon="cal" onClick={() => (firstStep ? setStep('week') : void put('week'))}>
          This week
        </Option>
        <Option icon="cloud" onClick={() => void put('someday')}>
          Someday
        </Option>
        {!hidden && (
          <Option icon="us" onClick={() => setStep('about')}>
            Something about Ar
          </Option>
        )}
      </Options>
      <div className={css.links}>
        <TextLink
          onClick={async () => {
            await deleteNote(note.id);
            report(NOTHING, { undo: () => restoreNote(note.id) });
          }}
        >
          Throw it away
        </TextLink>
      </div>
      <details className={css.fold}>
        <summary>{list === 'work' ? 'It goes to Work' : 'It goes to Personal'}</summary>
        <Ask>Work or personal?</Ask>
        <ListPicker value={list} onChange={setList} />
      </details>
    </CardPage>
  );
}
