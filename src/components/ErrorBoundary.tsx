import { Component, type ReactNode } from 'react';
import { noteProblem } from '../platform/problems';
import ui from './ui.module.css';

/** The error in one short line, so a screenshot says what went wrong. */
export function shortError(e: Error): string {
  const text = `${e.name}: ${e.message}`.replace(/\s+/g, ' ').trim();
  return text.length > 160 ? `${text.slice(0, 159)}…` : text;
}

/**
 * Around one part of a screen (each group in Settings): if it breaks, only that part turns into a
 * small card, and everything around it keeps working. `className` places the card on the screen.
 */
export class PartBoundary extends Component<{ label: string; className?: string; children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(`${this.props.label} error`, error);
    noteProblem(this.props.label, error);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div role="alert" className={this.props.className}>
        <div className={`${ui.card} ${ui.stack}`}>
          <strong>{this.props.label} hit a snag</strong>
          <span className={ui.muted}>The rest still works, and your data is safe.</span>
          <code className={ui.errorText}>{shortError(error)}</code>
          <button type="button" className={ui.btn} onClick={() => this.setState({ error: null })}>
            Try again
          </button>
        </div>
      </div>
    );
  }
}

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
    noteProblem(window.location.hash || 'start', error);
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
        {!stale && <code className={ui.errorText}>{shortError(this.state.error)}</code>}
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
