import { useState } from 'react';
import { Segmented } from '../components/Segmented';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { sendCode, signInWithPassword, verifyCode } from '../data/sync/syncStore';

type Mode = 'password' | 'code';

/**
 * Sign in to sync. Email + password by default (the account is made in the Supabase dashboard);
 * a one-time email code is the fallback.
 */
export function AccountSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const close = () => {
    setCodeSent(false);
    setCode('');
    setPassword('');
    setMessage(null);
    onClose();
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'That didn’t work. Try again in a minute.');
    } finally {
      setBusy(false);
    }
  };

  const emailField = (
    <>
      <label className={ui.label} htmlFor="acct-email">
        Email
      </label>
      <input
        id="acct-email"
        className={ui.input}
        type="email"
        inputMode="email"
        autoComplete="email"
        autoFocus
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
    </>
  );
  const status = message && (
    <p className={ui.faint} role="status">
      {message}
    </p>
  );
  const validEmail = email.includes('@');

  return (
    <Sheet open={open} title="Sign in to sync" onClose={close} closeLabel="Cancel">
      <div className={ui.stack}>
        <Segmented<Mode>
          label="Sign in with"
          small
          value={mode}
          onChange={(m) => {
            setMode(m);
            setMessage(null);
          }}
          options={[
            { value: 'password', label: 'Password' },
            { value: 'code', label: 'Email code' },
          ]}
        />
        <p className={ui.muted}>Everything on this device goes up to your account. On a new install, your saved settings come back first.</p>

        {mode === 'password' && (
          <form
            className={ui.stack}
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await signInWithPassword(email, password);
                close();
              });
            }}
          >
            {emailField}
            <label className={ui.label} htmlFor="acct-password">
              Password
            </label>
            <input
              id="acct-password"
              className={ui.input}
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {status}
            <button type="submit" className={`${ui.btn} ${ui.primary} ${ui.block}`} disabled={busy || !validEmail || !password}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )}

        {mode === 'code' && !codeSent && (
          <form
            className={ui.stack}
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await sendCode(email);
                setCodeSent(true);
              });
            }}
          >
            <p className={ui.faint}>We’ll email you a one-time code instead of using a password.</p>
            {emailField}
            {status}
            <button type="submit" className={`${ui.btn} ${ui.primary} ${ui.block}`} disabled={busy || !validEmail}>
              {busy ? 'Sending…' : 'Email me a code'}
            </button>
          </form>
        )}

        {mode === 'code' && codeSent && (
          <form
            className={ui.stack}
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await verifyCode(email, code);
                close();
              });
            }}
          >
            <p className={ui.muted}>Code sent to {email}. It can take a minute; check spam too.</p>
            <label className={ui.label} htmlFor="acct-code">
              Code from the email
            </label>
            <input
              id="acct-code"
              className={ui.input}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={10}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^\d]/g, ''))}
            />
            {status}
            <button type="submit" className={`${ui.btn} ${ui.primary} ${ui.block}`} disabled={busy || code.length < 6}>
              {busy ? 'Checking…' : 'Sign in'}
            </button>
            <button type="button" className={`${ui.btn} ${ui.ghost} ${ui.block}`} disabled={busy} onClick={() => setCodeSent(false)}>
              Use a different email
            </button>
          </form>
        )}
      </div>
    </Sheet>
  );
}
