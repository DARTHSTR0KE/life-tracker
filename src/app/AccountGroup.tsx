import { useRef, useState, type ReactNode } from "react";
import ui from "../components/ui.module.css";
import {
  BadBackupError,
  downloadBackup,
  exportData,
  importData,
  parseBackup,
} from "../data/backup";
import {
  signOut,
  syncNow,
  useSync,
  type SyncStatus,
} from "../data/sync/syncStore";
import { AccountSheet } from "./AccountSheet";
import s from "./screens.module.css";

function ago(iso: string | null): string {
  if (!iso) return "";
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  return min < 1 ? "just now" : min === 1 ? "1 min ago" : `${min} min ago`;
}

export function syncLine(
  status: SyncStatus,
  pending: number,
  lastSyncedAt: string | null,
): string {
  const waiting =
    pending === 1 ? "1 change waiting" : `${pending} changes waiting`;
  switch (status) {
    case "syncing":
      return "Syncing…";
    case "synced":
      return pending
        ? `Synced ${ago(lastSyncedAt)} · ${waiting}`
        : `Synced ${ago(lastSyncedAt)}`;
    case "offline":
      return pending
        ? `Offline · ${waiting}. They go up when you’re back online.`
        : "Offline. Changes go up when you’re back online.";
    case "error":
      return pending
        ? `Couldn’t reach the server · ${waiting}. Trying again soon.`
        : "Couldn’t reach the server. Trying again soon.";
    default:
      return "";
  }
}

function Row({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children?: ReactNode;
}) {
  return (
    <div className={s.settingRow}>
      <div className={s.grow}>
        <div>{label}</div>
        {hint && <div className={ui.faint}>{hint}</div>}
      </div>
      {children}
    </div>
  );
}

/** Settings > Account: sign in/out, sync state, export and import. */
export function AccountGroup() {
  const { status, email, pending, lastSyncedAt } = useSync();
  const [signingIn, setSigningIn] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  return (
    <>
      <section className={s.group} aria-label="Account">
        <h2 className={s.groupLabel}>Account</h2>
        <div className={s.groupBody}>
          {status === "off" && (
            <Row
              label="Sync between devices"
              hint="Sync isn’t set up in this build. Everything stays on this device."
            />
          )}
          {status === "signed-out" && (
            <Row
              label="Sync between devices"
              hint="Sign in with an email code to keep phone and laptop the same."
            >
              <button
                type="button"
                className={`${ui.btn} ${ui.primary}`}
                onClick={() => setSigningIn(true)}
              >
                Sign in
              </button>
            </Row>
          )}
          {email && (
            <>
              <Row label={email} hint={syncLine(status, pending, lastSyncedAt)}>
                <button
                  type="button"
                  className={ui.btn}
                  disabled={status === "syncing"}
                  onClick={() => void syncNow()}
                >
                  Sync now
                </button>
              </Row>
              <Row
                label="Sign out"
                hint="Your data stays on this device; it just stops syncing."
              >
                <button
                  type="button"
                  className={`${ui.btn} ${ui.ghost}`}
                  onClick={() => void signOut()}
                >
                  Sign out
                </button>
              </Row>
            </>
          )}
          <Row label="Export all data" hint="One JSON file with everything">
            <button
              type="button"
              className={ui.btn}
              onClick={async () => {
                downloadBackup(await exportData());
              }}
            >
              Export
            </button>
          </Row>
          <Row
            label="Import"
            hint="Merges a file into this device. Points are never counted twice."
          >
            <button
              type="button"
              className={ui.btn}
              onClick={() => file.current?.click()}
            >
              Import
            </button>
            <input
              ref={file}
              type="file"
              accept="application/json,.json"
              hidden
              aria-label="Choose an export file"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                try {
                  const n = await importData(parseBackup(await f.text()));
                  setNote(
                    n
                      ? `Imported ${n} ${n === 1 ? "item" : "items"}.`
                      : "Nothing new in that file.",
                  );
                } catch (err) {
                  setNote(
                    err instanceof BadBackupError
                      ? "That file isn’t a Life Tracker export."
                      : "Couldn’t read that file.",
                  );
                }
              }}
            />
          </Row>
          {note && (
            <p className={ui.faint} role="status">
              {note}
            </p>
          )}
        </div>
      </section>
      {/* Outside the group so it stacks above every settings group, like the other sheets. */}
      <AccountSheet open={signingIn} onClose={() => setSigningIn(false)} />
    </>
  );
}
