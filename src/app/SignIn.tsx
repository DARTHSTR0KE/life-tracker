import { useState, type ReactNode } from 'react';
import { Btn, TextLink } from '../components/kit';
import ui from '../components/ui.module.css';
import { sendCode, signInWithPassword, verifyCode } from '../data/sync/syncStore';
import css from './onboarding.module.css';

type Step = 'password' | 'email' | 'code';

/**
 * E-mail and password (the account is made in the Supabase dashboard); a one-time code by e-mail
 * helps when the password is gone. `more`: another way out next to the links.
 */
export function SignIn({ onDone, more }: { onDone: () => void; more?: ReactNode }) {
  const [step, setStep] = useState<Step>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const to = (s: Step) => {
    setStep(s);
    setMessage(null);
  };
  const run = async () => {
    setBusy(true);
    setMessage(null);
    try {
      if (step === 'password') await signInWithPassword(email, password);
      else if (step === 'code') await verifyCode(email, code);
      else {
        await sendCode(email);
        return setStep('code');
      }
      onDone();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'That didn’t work. Check the address, or try again in a minute.');
    } finally {
      setBusy(false);
    }
  };
  const ready = step === 'code' ? code.length >= 6 : email.includes('@') && (step === 'email' || !!password);
  const label = { password: busy ? 'Signing in…' : 'Sign in', email: busy ? 'Sending…' : 'Send me a code', code: busy ? 'Checking…' : 'Sign in' }[step];

  return (
    <form
      className={css.sign}
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && !busy) void run();
      }}
    >
      {step === 'code' ? (
        <>
          <p className={css.sent}>The code is on its way to {email}. It can take a minute, and check spam too.</p>
          <input className={ui.input} aria-label="Code from the email" placeholder="Code from the email" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/[^\d]/g, ''))} />
        </>
      ) : (
        <input className={ui.input} aria-label="Email" placeholder="Your email" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      )}
      {step === 'password' && <input className={ui.input} aria-label="Password" placeholder="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />}
      {message && (
        <p className={ui.faint} role="status">
          {message}
        </p>
      )}
      <Btn type="submit" block size="lg" className={css.go} disabled={busy || !ready}>
        {label}
      </Btn>
      <div className={css.links}>
        {step === 'password' ? <TextLink onClick={() => to('email')}>Send me a code instead</TextLink> : <TextLink onClick={() => to(step === 'code' ? 'email' : 'password')}>{step === 'code' ? 'Another email' : 'Use my password'}</TextLink>}
        {more}
      </div>
    </form>
  );
}
