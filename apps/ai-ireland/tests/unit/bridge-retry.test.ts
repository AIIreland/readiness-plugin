import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { retryTransient, TransientLoadError, retryableRead } from '../../apps/ui/src/bridge-retry';
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

it('backs off between at most three attempts and returns the successful value', async () => {
  const operation = vi
    .fn()
    .mockRejectedValueOnce(new TransientLoadError('network'))
    .mockRejectedValueOnce({ code: 'CONNECTION_CLOSED' })
    .mockResolvedValue('loaded');
  const result = retryTransient(operation, new AbortController().signal);
  await vi.advanceTimersByTimeAsync(499);
  expect(operation).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(operation).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1499);
  expect(operation).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1);
  expect(await result).toBe('loaded');
  expect(operation).toHaveBeenCalledTimes(3);
});
it.each([new Error('permanent'), { code: -32602 }, { code: -32601 }, null])(
  'does not repeat a permanent or unknown failure %j',
  async (error) => {
    const operation = vi.fn().mockRejectedValue(error);
    await expect(retryTransient(operation, new AbortController().signal)).rejects.toBe(error);
    expect(operation).toHaveBeenCalledTimes(1);
  },
);
it('does not begin a cancelled operation or schedule after cancellation during a request', async () => {
  const controller = new AbortController();
  controller.abort();
  const operation = vi.fn();
  await expect(retryTransient(operation, controller.signal)).rejects.toThrow();
  expect(operation).not.toHaveBeenCalled();
  const during = new AbortController();
  operation.mockImplementation(() => {
    during.abort();
    return Promise.reject(new TransientLoadError());
  });
  await expect(retryTransient(operation, during.signal)).rejects.toThrow();
  expect(vi.getTimerCount()).toBe(0);
});
it('allows only questionnaire and evaluation reads', () => {
  expect(retryableRead('get_assessment')).toBe(true);
  expect(retryableRead('evaluate_assessment')).toBe(true);
  for (const name of [
    'save_assessment',
    'delete_assessment',
    'delete_account',
    'render_assessment',
    'record_event',
    'export_account_data',
  ] as const)
    expect(retryableRead(name)).toBe(false);
});
