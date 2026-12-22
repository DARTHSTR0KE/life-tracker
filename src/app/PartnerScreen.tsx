import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { ScreenHeader } from '../components/ScreenHeader';
import { Segmented } from '../components/Segmented';
import ui from '../components/ui.module.css';
import { updateSettings } from '../data/base';
import { usePartnerNotes, useSettings } from '../data/hooks';
import { addPartnerNote, deletePartnerNote, updatePartnerNote } from '../data/partnerRepo';
import type { PartnerNote } from '../data/db';
import { groupPartnerNotes, PARTNER_GROUP_LABELS, PARTNER_GROUPS, partnerName, type PartnerGroup } from '../rules/partner';
import s from './partner.module.css';

const GROUP_OPTIONS = PARTNER_GROUPS.map((g) => ({ value: g, label: g === 'gifts' ? 'Gifts' : PARTNER_GROUP_LABELS[g] }));

/** The name used in notes, special days and reminders. */
function PartnerName() {
  const { partnerName: saved } = useSettings();
  return (
    <label className={s.name}>
      <span className={ui.grow}>Name</span>
      <input
        className={ui.input}
        aria-label="Partner’s name"
        defaultValue={saved}
        key={saved}
        maxLength={40}
        onBlur={(e) => {
          const name = partnerName(e.target.value);
          if (name !== saved) void updateSettings({ partnerName: name });
        }}
      />
    </label>
  );
}

/** Notes about your partner (Phase 4b): Likes, Loves, Enjoys, Gift ideas and free notes. */
export function PartnerScreen() {
  const [params] = useSearchParams();
  const asked = params.get('group') as PartnerGroup;
  const settings = useSettings();
  const name = partnerName(settings.partnerName);
  const groups = groupPartnerNotes(usePartnerNotes());
  const [group, setGroup] = useState<PartnerGroup>(PARTNER_GROUPS.includes(asked) ? asked : 'likes');
  const [text, setText] = useState('');

  return (
    <>
      <ScreenHeader title={`${name} notes`} backTo="/us" />
      <div className={s.page}>
        <PartnerName />
      <form
        className={ui.stack}
        onSubmit={async (e) => {
          e.preventDefault();
          if (await addPartnerNote(group, text)) setText('');
        }}
      >
        <Segmented<PartnerGroup> label="Group" small fill={false} value={group} onChange={setGroup} options={GROUP_OPTIONS} />
        <div className={s.addRow}>
          <input
            className={ui.input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={group === 'gifts' ? 'A gift idea' : group === 'ideas' ? 'An idea for a day' : group === 'notes' ? `A note about ${name}` : `Something ${name} ${group}`}
            aria-label={`New note in ${PARTNER_GROUP_LABELS[group]}`}
            enterKeyHint="done"
          />
          <button type="submit" className={`${ui.btn} ${ui.primary}`} disabled={!text.trim()}>
            Add
          </button>
        </div>
      </form>

      {[group, ...PARTNER_GROUPS.filter((g) => g !== group)].map((g) => (
        <section key={g} className={s.group} aria-label={PARTNER_GROUP_LABELS[g]}>
          <h2 className={s.groupLabel}>
            {PARTNER_GROUP_LABELS[g]} <span className={ui.faint}>{groups[g].length || ''}</span>
          </h2>
          {groups[g].length === 0 ? (
            <p className={ui.faint}>Nothing yet.</p>
          ) : (
            <ul className={s.list}>
              {groups[g].map((n) => (
                <NoteRow key={n.id} note={n} />
              ))}
            </ul>
          )}
        </section>
      ))}
      </div>
    </>
  );
}

function NoteRow({ note }: { note: PartnerNote }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note.text);
  const [group, setGroup] = useState<PartnerGroup>(note.category);
  if (editing) {
    return (
      <li className={s.editRow}>
        <form
          className={ui.stack}
          onSubmit={async (e) => {
            e.preventDefault();
            await updatePartnerNote(note.id, { text, category: group });
            setEditing(false);
          }}
        >
          <input className={ui.input} autoFocus value={text} onChange={(e) => setText(e.target.value)} aria-label="Edit note" />
          <Segmented<PartnerGroup> label="Move to group" fill={false} value={group} onChange={setGroup} options={GROUP_OPTIONS} />
          <div className={ui.row}>
            <button type="submit" className={`${ui.btn} ${ui.primary}`}>
              Save
            </button>
            <button
              type="button"
              className={ui.btn}
              onClick={() => {
                setText(note.text);
                setGroup(note.category);
                setEditing(false);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      </li>
    );
  }
  return (
    <li className={ui.listRow}>
      <span className={s.text}>{note.text}</span>
      <span className={ui.row}>
        <button type="button" className={s.iconBtn} aria-label={`Edit: ${note.text}`} onClick={() => setEditing(true)}>
          <Icon name="edit" size={16} />
        </button>
        <button type="button" className={s.iconBtn} aria-label={`Delete: ${note.text}`} onClick={() => void deletePartnerNote(note.id)}>
          <Icon name="bin" size={16} />
        </button>
      </span>
    </li>
  );
}
