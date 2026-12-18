import { useState } from 'react';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { sendCode, verifyCode } from '../data/sync/syncStore';

/** Sign in with a one-time email code (no password): email, then the code from the email. */
export function AccountSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const close = () => {
    setStep('email');
    setCode('');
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

  return (
    <Sheet open={open} title="Sign in to sync" onClose={close} closeLabel="Cancel">
      {step === 'email' ? (
        <form
          className={ui.stack}
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await sendCode(email);
              setStep('code');
            });
          }}
        >
          <p className={ui.muted}>We’ll email you a code. No password. Everything on this device stays and goes up to your account.</p>
          <label className={ui.label} htmlFor="acct-email">
            Email
          </label>
          <input id="acct-email" className={ui.input} type="email" inputMode="email" autoComplete="email" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} />
          {message && <p className={ui.faint} role="status">{message}</p>}
          <button type="submit" className={`${ui.btn} ${ui.primary} ${ui.block}`} disabled={busy || !email.includes('@')}>
            {busy ? 'Sending…' : 'Email me a code'}
          </button>
        </form>
      ) : (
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
          {message && <p className={ui.faint} role="status">{message}</p>}
          <button type="submit" className={`${ui.btn} ${ui.primary} ${ui.block}`} disabled={busy || code.length < 6}>
            {busy ? 'Checking…' : 'Sign in'}
          </button>
          <button type="button" className={`${ui.btn} ${ui.ghost} ${ui.block}`} disabled={busy} onClick={() => setStep('email')}>
            Use a different email
          </button>
        </form>
      )}
    </Sheet>
  );
}
