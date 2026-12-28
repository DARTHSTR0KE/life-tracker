// A number he sets with less and more, or types: saved once he stops, and when he leaves.
import { useEffect, useRef, useState } from 'react';

const WAIT_MS = 1400;

export function useDraft(i: { now: number; read: (text: string) => number | null; clean: (text: string) => string; save: (n: number) => Promise<unknown> }) {
  const [draft, setDraft] = useState<string | null>(null);
  const at = draft === null ? i.now : (i.read(draft) ?? 0);
  const latest = useRef({ draft, at, i });
  latest.current = { draft, at, i };
  const save = async () => {
    const l = latest.current;
    if (l.draft === null) return;
    latest.current = { ...l, draft: null };
    if (l.draft.trim() && l.i.read(l.draft) !== null && l.at !== l.i.now) await l.i.save(l.at);
    setDraft(null);
  };
  useEffect(() => {
    if (draft === null) return;
    const id = setTimeout(() => void save(), WAIT_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);
  useEffect(() => () => void save(), []);
  return {
    at,
    set: (n: number) => setDraft(String(Math.max(0, n))),
    save,
    field: {
      value: draft ?? String(i.now),
      onFocus: (e: React.FocusEvent<HTMLInputElement>) => e.target.select(),
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDraft(i.clean(e.target.value)),
      onBlur: () => void save(),
      onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      },
    },
  };
}
