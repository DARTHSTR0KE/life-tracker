import 'fake-indexeddb/auto';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it } from 'vitest';
import { getSettings, updateSettings } from '../../data/base';
import { MY_DAY } from '../../rules/myDay';
import { MyDayAsk } from './MyDayAsk';
import { MyDayPage } from './MyDayPage';

const show = (el: React.ReactNode) => render(<MemoryRouter>{el}</MemoryRouter>);
beforeEach(() => updateSettings({ myDay: null, rolloverMin: 0, rolloverPast: [], nudgeStyle: 'gentle' }));

it('asks once: nothing is saved before Yes, and the other settings stay', async () => {
  show(<MyDayAsk />);
  await screen.findByText('9:00 to 2:00');
  expect(screen.getByText('11:00 to 23:00, Mon to Fri')).toBeTruthy();
  expect((await getSettings()).myDay).toBeNull();
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Yes' })));
  await waitFor(() => expect(screen.queryByText('Is this your day?')).toBeNull());
  expect(await getSettings()).toMatchObject({ myDay: MY_DAY, rolloverMin: 0, nudgeStyle: 'gentle', quietHours: { start: '02:00', end: '09:00' } });
});

it('Change: the page saves only once he says yes, with what he changed', async () => {
  show(<MyDayPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'More' }));
  fireEvent.change(await screen.findByRole('combobox', { name: 'On days off' }), { target: { value: 'read' } });
  fireEvent.keyDown(screen.getByRole('slider', { name: 'I sleep' }), { key: 'ArrowRight' });
  expect((await getSettings()).myDay).toBeNull();
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Yes, this is my day' })));
  await waitFor(async () => expect((await getSettings()).myDay).toEqual({ ...MY_DAY, weekend: 'read', sleep: '02:15' }));
});

it('from then on every change is saved, work days too', async () => {
  await updateSettings({ myDay: MY_DAY });
  show(<MyDayPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'More' }));
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Sat' })));
  await waitFor(async () => expect((await getSettings()).myDay?.workDays).toEqual([1, 2, 3, 4, 5, 6]));
  await waitFor(() => expect(screen.getByRole('switch', { name: 'Weekends' }).getAttribute('aria-checked')).toBe('false'));
  await act(async () => void fireEvent.click(screen.getByRole('switch', { name: 'Weekends' })));
  await waitFor(async () => expect((await getSettings()).myDay?.workDays).toEqual([1, 2, 3, 4, 5]));
  fireEvent.change(screen.getByLabelText('Work starts at'), { target: { value: '12:30' } });
  fireEvent.blur(screen.getByLabelText('Work starts at'));
  await waitFor(async () => expect((await getSettings()).workHours).toEqual({ start: '12:30', end: '23:00' }));
});
