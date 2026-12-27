import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { SignIn } from './SignIn';

/** Sign in to sync, from Settings. */
export function AccountSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} title="Sign in" onClose={onClose} closeLabel="Cancel">
      <p className={ui.muted}>What is on this device goes up to your account. On a new device your things come down first.</p>
      {open && <SignIn onDone={onClose} />}
    </Sheet>
  );
}
