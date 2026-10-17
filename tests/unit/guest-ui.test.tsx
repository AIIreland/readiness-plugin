// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { it, expect, vi } from 'vitest';
import { mockDeep } from 'vitest-mock-extended';
import type { Bridge } from '../../apps/ui/src/bridge';
import { GuestData } from '../../apps/ui/src/guest-data';
import { GuestSession } from '../../apps/ui/src/guest-session';
import { assessment, saved } from '../fixtures';
import { evaluate, questionnaire } from '@ai-ireland/domain';
const key = 'a'.repeat(64);
it('keeps a private recovery key across browser sessions and rotates only after deletion', () => {
  localStorage.clear();
  const session = new GuestSession(false);
  const initial = session.key();
  expect(initial).toMatch(/^[a-f0-9]{64}$/);
  expect(session.key()).toBe(initial);
  expect(new GuestSession(false).key()).toBe(initial);
  session.restore(key);
  expect(new GuestSession(false).key()).toBe(key);
  session.rotate();
  expect(session.key()).not.toBe(key);
  session.forgetView();
  expect(new GuestSession(false).key()).toBe(session.key());
  expect(() => {
    session.restore('bad');
  }).toThrow();
  localStorage.clear();
});
it('uses host widget state without sending the key to model context and tolerates unavailable browser storage', () => {
  const state = vi.fn<(value: unknown) => void>();
  window.openai = { widgetState: { guestKey: key }, setWidgetState: state };
  const session = new GuestSession(true);
  expect(session.key()).toBe(key);
  const view = {
    assessment: assessment(),
    questionnaire: questionnaire('personal'),
    result: evaluate(assessment()),
  };
  session.remember(view);
  expect(state).toHaveBeenLastCalledWith({ view, guestKey: key });
  session.forgetView();
  expect(state).toHaveBeenLastCalledWith({ guestKey: key });
  session.remember(view);
  state.mockClear();
  session.rotate();
  for (const [snapshot] of state.mock.calls) expect(snapshot).not.toHaveProperty('view');
  new GuestSession(true).forgetView();
  expect(state).toHaveBeenLastCalledWith(null);
  delete window.openai;
  expect(new GuestSession(true).key()).toMatch(/^[a-f0-9]{64}$/);
  const memory = new GuestSession(false);
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  memory.remember(view);
  expect(memory.key()).toMatch(/^[a-f0-9]{64}$/);
});
it('exports a private backup, validates recovery input, confirms deletion and recovers from service errors', async () => {
  const bridge = mockDeep<Required<Bridge>>();
  bridge.guestKey.mockReturnValue(key);
  bridge.guestData.mockResolvedValue({ assessments: [saved()] });
  bridge.restoreGuestKey.mockImplementation((value) => {
    if (value !== key) throw new Error('invalid');
  });
  bridge.deleteGuestData.mockResolvedValue(undefined);
  render(<GuestData bridge={bridge} onDeleted={vi.fn()} />);
  fireEvent.click(screen.getByText('Guest results & recovery'));
  fireEvent.click(screen.getByText('Export guest results and recovery key'));
  await waitFor(() => {
    expect(screen.getByLabelText('Guest results backup')).toHaveValue(
      JSON.stringify({ recoveryKey: key, assessments: [saved()] }, null, 2),
    );
  });
  fireEvent.click(screen.getByText('Use recovery key'));
  expect(screen.getByRole('status')).toHaveTextContent('valid recovery key');
  fireEvent.change(screen.getByLabelText('Recovery key'), { target: { value: key } });
  fireEvent.click(screen.getByText('Use recovery key'));
  expect(screen.getByRole('status')).toHaveTextContent('restored');
  const form = screen.getByText('Delete guest results permanently').closest('form');
  if (!form) throw new Error('Missing form');
  fireEvent.submit(form);
  expect(bridge.deleteGuestData).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Type delete to delete guest results'), {
    target: { value: 'delete' },
  });
  act(() => {
    fireEvent.submit(form);
  });
  await waitFor(() => {
    expect(screen.getByRole('status')).toHaveTextContent('Guest results deleted');
  });
  bridge.guestData.mockRejectedValueOnce(new Error('offline'));
  act(() => {
    fireEvent.click(screen.getByText('Export guest results and recovery key'));
  });
  await waitFor(() => {
    expect(screen.getByRole('status')).toHaveTextContent('did not finish');
  });
});
it('does not show controls when the bridge cannot manage guest data', () => {
  const bridge = mockDeep<Required<Bridge>>();
  for (const field of ['guestData', 'guestKey', 'deleteGuestData', 'restoreGuestKey'] as const) {
    const { unmount } = render(
      <GuestData bridge={{ ...bridge, [field]: undefined }} onDeleted={vi.fn()} />,
    );
    expect(screen.queryByText('Guest results & recovery')).not.toBeInTheDocument();
    unmount();
  }
});
