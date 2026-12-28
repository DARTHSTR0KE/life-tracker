import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, cx } from '../../components/kit';
import { CardPage } from '../../components/Page';
import ui from '../../components/ui.module.css';
import { exportData, saveBackup } from '../../data/backup';
import type { FileSaved } from '../../platform/saveFile';
import { startFresh } from '../../data/freshRepo';
import { useSettings } from '../../data/hooks';
import { useHidden } from '../../data/onlyMine';
import type { FreshAlso } from '../../data/sync/fresh';
import { signedIn, syncNow, useSync } from '../../data/sync/syncStore';
import { partnerName } from '../../rules/partner';
import { useFeedback } from '../feedback';
import { ButtonRow, Row, SwitchRow } from './parts';
import css from './settings.module.css';

const WORD = 'FRESH';

/** Start fresh asks twice: first what goes and what stays, then what else, a copy, and a typed word. */
export function FreshPage() {
  const navigate = useNavigate();
  const [sure, setSure] = useState(false);
  const hidden = useHidden();
  const back = () => navigate('/me/settings');
  if (sure) return <Second onBack={() => setSure(false)} />;
  return (
    <CardPage picture="chai" back={back} say="Start fresh?" sub="Your books, games and special days stay.">
      <div className={css.fresh}>
        <Row label="Goes" hint="Tasks, plans, points, badges, old days" />
        <Row label="Stays" hint={hidden ? 'Books, games, special days' : 'Books, games, special days, things about Ar'} />
        <Row label="A copy first" hint="A file you keep, to go back with" />
      </div>
      <Btn block size="lg" className={css.yes} onClick={() => setSure(true)}>
        Yes, start fresh
      </Btn>
      <Btn ghost block className={css.link} onClick={back}>
        Keep everything
      </Btn>
    </CardPage>
  );
}

function Second({ onBack }: { onBack: () => void }) {
  const navigate = useNavigate();
  const say = useFeedback((s) => s.say);
  const st = useSettings();
  const hidden = useHidden();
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
    <p className={css.quiet} role="status">
      {problem}
    </p>
  );

  return (
    <CardPage picture="chai" back={onBack} say="One more look" sub={`${email ? 'It clears everything you did, on all your devices and online.' : 'It clears everything you did on this device. You are not signed in, so nothing online changes.'} You begin again from today.`}>
      <p className={css.smallHead}>This goes</p>
      <p className={css.freshText}>Tasks, steps, notes and plans. What got in the way, and what each day was like. Points, XP, streaks, badges and secrets. Treats you bought, focus and game time, habits and reading. Your step count starts again from today’s number.</p>
      <p className={css.smallHead}>Clear these too?</p>
      <div>
        <SwitchRow label="Settings and my hours" {...clear('settings')} />
        <SwitchRow label="Special days" {...clear('special')} />
        {!hidden && <SwitchRow label={`Notes about ${partnerName(st.partnerName)}`} {...clear('notes')} />}
        <SwitchRow label="Books, games and comics" hint={also.includes('shelf') ? undefined : 'They stay on the shelf'} {...clear('shelf')} />
        {!also.includes('shelf') && <SwitchRow label="Keep my hours and pages" hint={also.includes('progress') ? 'The play log and the reading log still go' : 'Off: they start again. Comics keep their chapter'} {...clear('progress')} />}
        <SwitchRow label="My own treats" {...clear('treats')} />
      </div>
      <p className={css.freshText}>Google Calendar is never touched. Plans that are already there stay there.</p>
      <p className={css.smallHead}>First, a copy</p>
      <div>
        <ButtonRow label="A file with everything" hint="The only way back: “Import” in Back up reads it" action={saved ? 'Saved' : 'Save the file'} disabled={busy} onClick={() => void save()} />
        {file === 'asked' && <SwitchRow label="I see the file in my downloads" on={seen} onChange={setSeen} />}
      </div>
      {!saved && note}
      <p className={css.smallHead}>Then type FRESH</p>
      <input className={cx(ui.input, css.freshWord)} aria-label="Type FRESH" value={word} disabled={!saved || busy} autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={(e) => setWord(e.target.value)} />
      <Btn block size="lg" className={css.yes} disabled={!ready} onClick={() => void go()}>
        Start fresh
      </Btn>
      {saved && note}
    </CardPage>
  );
}
