import { useEffect, useRef, useState } from 'react';
import { Btn } from '../../components/kit';
import { GoRow } from '../../components/rows';
import { BadBackupError, exportData, importData, parseBackup, saveBackup } from '../../data/backup';
import { addSampleHistory } from '../../data/habitsRepo';
import { useSync } from '../../data/sync/syncStore';
import { isDesktop } from '../../platform/desktop';
import { isAndroid } from '../../platform/native';
import { phoneVersion } from '../../platform/phone';
import { problems } from '../../platform/problems';
import { useStepsCheck } from '../../platform/stepsCheck';
import { useThemeStore } from '../../theme/themeStore';
import { pageTo } from './pages';
import { ButtonRow, Group, Say } from './parts';
import css from './settings.module.css';
import { dayKey } from '../../rules/day';
import { at12 } from '../../rules/clock12';

/** Saves everything as one file, and says how that went. */
export function useSaveCopy() {
  const [note, setNote] = useState<string | null>(null);
  const save = async () => setNote({ saved: 'Saved.', asked: 'Look in your downloads.', no: 'No file was saved.' }[await saveBackup(await exportData())]);
  return { note, setNote, save };
}

/** Export and import: one file with everything. */
export function BackupPage() {
  const { note, setNote, save } = useSaveCopy();
  const file = useRef<HTMLInputElement>(null);
  return (
    <Group label="Back up">
      <ButtonRow label="Export all data" hint="One file with everything" action="Export" onClick={() => void save()} />
      <ButtonRow label="Import" hint="Adds a file to what is here. Points are never counted twice" action="Import" onClick={() => file.current?.click()} />
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        hidden
        aria-label="Choose an export file"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            const n = await importData(parseBackup(await f.text()));
            setNote(n ? `Imported ${n} ${n === 1 ? 'item' : 'items'}.` : 'Nothing new in that file.');
          } catch (err) {
            setNote(err instanceof BadBackupError ? 'That file isn’t a Life Tracker export.' : 'Couldn’t read that file.');
          }
        }}
      />
      {note && (
        <p className={css.quiet} role="status">
          {note}
        </p>
      )}
    </Group>
  );
}

/** Which version this is, in one line. */
function useVersion() {
  const [text, setText] = useState(`${isDesktop() ? 'Windows app' : 'Web app'}, build ${__BUILD__}`);
  useEffect(() => {
    void phoneVersion().then((v) => v && setText(`Phone app ${v.version}, build ${__BUILD__}, Android ${v.android}, ${v.model}`));
  }, []);
  return text;
}

/** Everything someone fixing it needs, to copy. No tasks, notes or names in it. */
export function ProblemPage() {
  const version = useVersion();
  const { status, pending, error } = useSync();
  const steps = useStepsCheck();
  const theme = useThemeStore((s) => s.theme);
  const [copied, setCopied] = useState<boolean | null>(null);
  const list = problems();
  const text = [
    `Life Tracker: ${version}`,
    `Screen ${window.innerWidth} × ${window.innerHeight}, ${theme}`,
    `Sync: ${status}${pending ? `, ${pending} waiting` : ''}${error ? `, ${error}` : ''}`,
    ...(isAndroid() ? [`Steps: ${steps.status ?? 'not read'}${steps.error ? `, ${steps.error}` : ''}`] : []),
    list.length ? 'Lately:' : 'No errors kept.',
    ...list.map((p) => `${dayKey(p.at, 0)} ${at12(p.at)}, ${p.where}: ${p.text}`),
  ]
    .join('\n')
    // An error can quote an e-mail address: it never leaves with a report.
    .replace(/[^\s@,:"'(]+@[^\s@,"')]+/g, '(address)');
  return (
    <Group label="Report a problem">
      <Say>Copy this and paste it where you ask for a fix, with a picture of the screen. It has no tasks, notes or names in it.</Say>
      <pre className={css.report}>{text}</pre>
      <Btn block icon={copied ? 'tick' : undefined} onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false))}>
        {copied ? 'Copied' : 'Copy'}
      </Btn>
      {copied === false && <Say quiet>Copying isn’t allowed here. Hold the text above to select it.</Say>}
    </Group>
  );
}

export function AboutPage() {
  const version = useVersion();
  return (
    <Group label="About">
      <Say>{version}</Say>
      <Say quiet>Personal, non-commercial project. Not affiliated with any game publisher.</Say>
      <GoRow title="Start fresh" small="Clear everything you did and begin again" to={pageTo('fresh')} line />
      <ButtonRow
        label="Sample days"
        hint="For testing: six full days before today, by the same rules as real ones"
        action="Add 6"
        say="Add 6 sample days"
        onClick={async () => {
          const ok = await addSampleHistory();
          alert(ok ? 'Added 6 sample full days. Tick 3 today to reach a 7-day streak.' : 'Only works before you have any past days.');
        }}
      />
    </Group>
  );
}
