import { useEffect, useState } from 'react';

/** Runs `search` 400 ms after the text stops changing; ignores answers to older text. */
export function useSearch<T>(text: string, search: (q: string, signal: AbortSignal) => Promise<T>, minLength = 2) {
  const [state, setState] = useState<{ loading: boolean; data: T | null; failed: boolean }>({ loading: false, data: null, failed: false });
  useEffect(() => {
    const q = text.trim();
    if (q.length < minLength) {
      setState({ loading: false, data: null, failed: false });
      return;
    }
    const ctl = new AbortController();
    setState((s) => ({ ...s, loading: true, failed: false }));
    const timer = setTimeout(() => {
      search(q, ctl.signal)
        .then((data) => !ctl.signal.aborted && setState({ loading: false, data, failed: false }))
        .catch(() => !ctl.signal.aborted && setState({ loading: false, data: null, failed: true }));
    }, 400);
    return () => {
      ctl.abort();
      clearTimeout(timer);
    };
  }, [text, search, minLength]);
  return state;
}
