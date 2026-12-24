import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const askNotify = vi.fn(async () => 'granted');
const askHealth = vi.fn(async () => ({ kind: 'granted', background: false }));
vi.mock('../platform/notifications', () => ({ notificationPermission: async () => 'prompt', requestNotificationPermission: askNotify }));
vi.mock('../platform/health', () => ({ healthStatus: async () => ({ kind: 'denied' }), requestHealthAccess: askHealth }));

const { useFirstRunPermissions } = await import('./useFirstRunPermissions');
const { useOnboarding } = await import('./onboardingState');

function Probe() {
  useFirstRunPermissions();
  return null;
}
const settle = () => act(async () => new Promise((r) => setTimeout(r, 10)));

describe('first-run permission pop-ups', () => {
  beforeEach(() => {
    localStorage.clear();
    askNotify.mockClear();
    askHealth.mockClear();
  });

  it('wait while onboarding is on screen (it asks itself), and never ask twice', async () => {
    useOnboarding.setState({ done: false });
    render(<Probe />);
    await settle();
    expect(askNotify).not.toHaveBeenCalled();
    expect(askHealth).not.toHaveBeenCalled();
    // Onboarding finished (it asked, or you skipped): no pop-ups afterwards either.
    act(() => useOnboarding.getState().finish());
    await settle();
    expect(askNotify).not.toHaveBeenCalled();
  });

  it('ask once when onboarding was never shown (you already had data)', async () => {
    useOnboarding.setState({ done: false });
    render(<Probe />);
    await settle();
    act(() => useOnboarding.getState().skipBecauseOfData());
    await settle();
    expect(askNotify).toHaveBeenCalledTimes(1);
    expect(askHealth).toHaveBeenCalledTimes(1);
  });
});
