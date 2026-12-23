import { useEffect, useRef, useState } from 'react';
import { Btn } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { BadBackupError, downloadBackup, exportData, importData, parseBackup } from '../../data/backup';
import { addSampleHistory, resetLocalData } from '../../data/habitsRepo';
import { useSync } from '../../data/sync/syncStore';
import { isDesktop } from '../../platform/desktop';
import { isAndroid } from '../../platform/native';
import { phoneVersion } from '../../platform/phone';
import { problems } from '../../platform/problems';
import { useStepsCheck } from '../../platform/stepsCheck';
import { useThemeStore } from '../../theme/themeStore';
import { Part, Row } from './parts';
import css from './settings.module.css';

/** Export and import: one file with everything. */
export function BackupPage() {
  const [note, setNote] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  return (
    <>
      <Row label="Export all data" hint="One JSON file with everything">
        <Btn size="mid" onClick={async () => downloadBackup(await exportData())}>
          Export
        </Btn>
      </Row>
      <Row label="Import" hint="Adds a file to what is here. Points are never counted twice">
        <Btn size="mid" ghost onClick={() => file.current?.click()}>
          Import
        </Btn>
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
      </Row>
      {note && (
        <p className={ui.faint} role="status">
          {note}
        </p>
      )}
    </>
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
    ...list.map((p) => `${p.at.slice(0, 16).replace('T', ' ')} ${p.where}: ${p.text}`),
  ]
    .join('\n')
    // An error can quote an e-mail address: it never leaves with a report.
    .replace(/[^\s@,:"'(]+@[^\s@,"')]+/g, '(address)');
  return (
    <>
      <p className={css.lead}>Copy this and paste it where you ask for a fix, with a picture of the screen. It has no tasks, notes or names in it.</p>
      <pre className={css.report}>{text}</pre>
      <Btn icon={copied ? 'tick' : undefined} onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false))}>
        {copied ? 'Copied' : 'Copy'}
      </Btn>
      {copied === false && <p className={ui.faint}>Copying isn’t allowed here. Hold the text above to select it.</p>}
    </>
  );
}

export function AboutPage() {
  const version = useVersion();
  return (
    <>
      <p className={css.lead}>{version}</p>
      <p className={ui.faint}>Personal, non-commercial project. Not affiliated with any game publisher.</p>
      <Part title="For testing">
        <Row label="Sample days" hint="Six full days before today, by the same rules as real ones">
          <Btn
            size="mid"
            ghost
            onClick={async () => {
              const ok = await addSampleHistory();
              alert(ok ? 'Added 6 sample full days. Tick 3 today to reach a 7-day streak.' : 'Only works before you have any past days.');
            }}
          >
            Add 6 days
          </Btn>
        </Row>
        <Row label="Reset local data" hint="Deletes everything on this device">
          <Btn
            size="mid"
            ghost
            onClick={async () => {
              if (!confirm('Delete all data on this device?')) return;
              await resetLocalData();
              location.reload();
            }}
          >
            Reset
          </Btn>
        </Row>
      </Part>
    </>
  );
}
