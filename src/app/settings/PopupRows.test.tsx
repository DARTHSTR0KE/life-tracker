import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { setPopup, setPopupCan, usePopup } from '../../platform/popupPrefs';
import { POPUP } from '../../rules/popup';
import { PopupRows } from './PopupRows';

beforeEach(() => {
  setPopup(POPUP);
  setPopupCan({ private: true, taken: [] });
  render(<PopupRows />);
});
afterEach(cleanup);
const tap = (name: string | RegExp, role = 'button') => fireEvent.click(screen.getByRole(role, { name }));

it('its keys: pressed to change them, or off; the ones another program has are named', () => {
  expect(screen.getByText('Ctrl Shift L')).toBeTruthy();
  tap('Keys to show and hide it: change');
  // Only with Ctrl or Alt: a letter alone would be gone from every program.
  fireEvent.keyDown(window, { key: 'k', code: 'KeyK' });
  expect(usePopup.getState().show).toBe('Ctrl+Shift+L');
  fireEvent.keyDown(window, { key: 'k', code: 'KeyK', ctrlKey: true, altKey: true });
  expect(usePopup.getState().show).toBe('Ctrl+Alt+K');
  act(() => setPopupCan({ taken: ['Ctrl+Alt+K'] }));
  expect(screen.getByText('Ctrl Alt K doesn’t work, another program has it')).toBeTruthy();
  tap('Keys to add something: change');
  tap('Keys to add something: off');
  expect(usePopup.getState().add).toBeNull();
  expect(screen.getByText('Off')).toBeTruthy();
});

it('"Not seen when I share my screen" is only there when Windows can', () => {
  tap('Not seen when I share my screen', 'switch');
  expect(usePopup.getState().private).toBe(false);
  act(() => setPopupCan({ private: false }));
  expect(screen.queryByRole('switch', { name: 'Not seen when I share my screen' })).toBeNull();
});
