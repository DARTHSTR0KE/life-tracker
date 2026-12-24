import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, cx } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { exportData, saveBackup, type FileSaved } from '../../data/backup';
import { startFresh } from '../../data/freshRepo';
import { useSettings } from '../../data/hooks';
import type { FreshAlso } from '../../data/sync/fresh';
import { signedIn, syncNow, useSync } from '../../data/sync/syncStore';
import { partnerName } from '../../rules/partner';
import { useFeedback } from '../feedback';
import { Part, SwitchRow } from './parts';
import css from './settings.module.css';

const WORD = 'FRESH';

/** Settings, About: clears everything he did, after a backup file and a typed word. One page says what goes. */
export function FreshPage() {
  const navigate = useNavigate();
  const say = useFeedback((s) => s.say);
  const st = useSettings();
  const { email } = useSync();
  const [also, setAlso] = useState<readonly FreshAlso[]>(['progress']);
  const [file, setFile] = useState<FileSaved | null>(null);
  const [seen, setSeen] = useState(false);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const saved = file === 'saved' || (file === 'asked' && seen);
  const ready = saved && word.trim().toUpperCase() === WORD && !busy;
  const clear = (a: FreshAlso) => ({ on: also.includes(a), onChange: (on: boolean) => setAlso(on ? [...also, a] : also.filter((x) => x !== a)) });

  const save = async () => {
    setProblem(null);
    setBusy(true);
    try {
      // The file is only the way back if it has everything, also what the other devices sent.
      if (signedIn()) {
        do await syncNow();
        while (useSync.getState().status === 'syncing');
        if (useSync.getState().status !== 'synced') return setProblem('You need to be online for this. Nothing is cleared.');
      }
      const done = await saveBackup(await exportData());
      setSeen(false);
      setFile(done);
      if (done === 'no') setProblem('No file was saved, so nothing is cleared.');
    } catch {
      setFile(null);
      setProblem('The file could not be saved, so nothing is cleared.');
    } finally {
      setBusy(false);
    }
  };
  const go = async () => {
    setProblem(null);
    setBusy(true);
    try {
      await startFresh(also);
      navigate('/');
      say('Fresh start. This is day one.');
    } catch {
      setProblem('That didn’t go through. Check your connection and try again.');
      setBusy(false);
    }
  };

  // Under the button it is about.
  const note = problem && (
    <p className={cx(ui.muted, css.freshText)} role="status">
      {problem}
    </p>
  );

  return (
    <>
      <p className={css.lead}>
        {email ? 'Clears everything you did, on all your devices and online.' : 'Clears everything you did on this device. You are not signed in, so nothing online changes.'} You begin again from today.
      </p>
      <Part title="This goes">
        <p className={css.freshText}>Tasks, steps, notes and plans. What got in the way, and what each day was like. Points, XP, streaks, badges and secrets. Treats you bought, focus and game time, habits and reading.</p>
        <p className={css.freshText}>Your step count starts again from today’s number.</p>
      </Part>
      <Part title="This stays">
        <p className={ui.faint}>Switch one on to clear it too.</p>
        <SwitchRow label="Settings and my hours" {...clear('settings')} />
        <SwitchRow label="Special days" {...clear('special')} />
        <SwitchRow label={`Notes about ${partnerName(st.partnerName)}`} {...clear('notes')} />
        <SwitchRow label="Books and games" hint={also.includes('shelf') ? undefined : 'They stay on the shelf'} {...clear('shelf')} />
        {!also.includes('shelf') && <SwitchRow label="Keep my hours and pages" hint={also.includes('progress') ? 'The play log and the reading log still go' : 'Off: they start from the beginning'} {...clear('progress')} />}
        <SwitchRow label="My own treats" {...clear('treats')} />
        <p className={css.freshText}>Google Calendar is never touched. Plans that are already there stay there.</p>
      </Part>
      <Part title="First, a backup file">
        <p className={ui.faint}>The only way back: “Import” in Back up reads it.</p>
        <Btn className={css.freshBtn} ghost={saved} icon={saved ? 'tick' : undefined} disabled={busy} onClick={() => void save()}>
          {saved ? 'Saved' : 'Save the file'}
        </Btn>
        {file === 'asked' && <SwitchRow label="I see the file in my downloads" on={seen} onChange={setSeen} />}
        {!saved && note}
      </Part>
      <Part title="Then type FRESH">
        <input className={cx(ui.input, css.freshWord)} aria-label="Type FRESH" value={word} disabled={!saved || busy} autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={(e) => setWord(e.target.value)} />
        <Btn className={css.freshBtn} block disabled={!ready} onClick={() => void go()}>
          Start fresh
        </Btn>
        {saved && note}
      </Part>
    </>
  );
}
