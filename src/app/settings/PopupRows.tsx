// The pop-up on this laptop: show it, how it behaves, and its two keys (docs/FEATURE-ROUND-4.md § 7).
import { useEffect, useState } from 'react';
import { SmallBtn } from '../../components/rows';
import { showPanel } from '../../platform/desktop';
import { setPopup, usePopup, usePopupCan } from '../../platform/popupPrefs';
import { keysOf, sayKeys } from '../../rules/popup';
import { ButtonRow, Row, SwitchRow } from './parts';

export function PopupRows() {
  const prefs = usePopup();
  const can = usePopupCan();
  return (
    <>
      <ButtonRow label="The pop-up" hint="It is on top of everything. … on it makes it smaller, bigger, or hides it" action="Show" say="Show the pop-up" onClick={() => (setPopup({ till: null }), void showPanel())} />
      <SwitchRow label="See-through when I don’t use it" on={prefs.fade} onChange={(fade) => setPopup({ fade })} />
      {can.private && <SwitchRow label="Not seen when I share my screen" hint="Not in your own screenshots either" on={prefs.private} onChange={(is) => setPopup({ private: is })} />}
      <KeyRow label="Keys to add something" keys={prefs.add} taken={can.taken} onChange={(add) => setPopup({ add })} />
      <KeyRow label="Keys to show and hide it" keys={prefs.show} taken={can.taken} onChange={(show) => setPopup({ show })} />
    </>
  );
}

/** Two or three keys at once. Changed by pressing them; "Off" takes them away. */
function KeyRow({ label, keys, taken, onChange }: { label: string; keys: string | null; taken: readonly string[]; onChange: (keys: string | null) => void }) {
  const [asks, setAsks] = useState(false);
  useEffect(() => {
    if (!asks) return;
    const press = (e: KeyboardEvent) => {
      // Tab and Enter still reach the two buttons.
      if (!e.ctrlKey && !e.altKey && ['Tab', 'Enter', ' '].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') return setAsks(false);
      const now = keysOf(e);
      if (!now) return;
      onChange(now);
      setAsks(false);
    };
    window.addEventListener('keydown', press, true);
    return () => window.removeEventListener('keydown', press, true);
  }, [asks, onChange]);
  const hint = asks ? 'Press them now, with Ctrl or Alt' : !keys ? 'Off' : taken.includes(keys) ? `${sayKeys(keys)} doesn’t work, another program has it` : sayKeys(keys);
  return (
    <Row label={label} hint={<span role="status">{hint}</span>}>
      {asks && keys && (
        <SmallBtn label={`${label}: off`} onClick={() => (onChange(null), setAsks(false))}>
          Off
        </SmallBtn>
      )}
      <SmallBtn label={`${label}: ${asks ? 'keep them' : 'change'}`} onClick={() => setAsks(!asks)}>
        {asks ? 'Cancel' : 'Change'}
      </SmallBtn>
    </Row>
  );
}
