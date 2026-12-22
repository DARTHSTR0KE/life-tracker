import { Component, type ReactNode } from 'react';
import ui from './ui.module.css';

/**
 * The error state (Phase 7): if a screen breaks, a calm card with a way back instead of a blank
 * app. Data stays safe on the device; nothing is lost by reloading.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('Screen error', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    // A new version of the app replaced the screen's file (after an update): a reload fixes it.
    const stale = /dynamically imported module|Loading chunk|Importing a module script failed/i.test(this.state.error.message);
    return (
      <div role="alert" className={ui.pad} style={{ paddingTop: 48 }}>
        <h1 style={{ marginTop: 0 }}>{stale ? 'A new version is ready' : 'This screen hit a snag'}</h1>
        <p className={ui.muted}>
          {stale ? 'Reload to open it.' : 'Your data is safe on this device. Going back to Today usually sorts it out.'}
        </p>
        <div className={ui.stack}>
          <button type="button" className={`${ui.btn} ${ui.primary} ${ui.big}`} onClick={() => window.location.reload()}>
            Reload
          </button>
          {!stale && (
            <button
              type="button"
              className={`${ui.btn} ${ui.ghost}`}
              onClick={() => {
                window.location.hash = '#/';
                this.setState({ error: null });
              }}
            >
              Back to Today
            </button>
          )}
        </div>
      </div>
    );
  }
}
