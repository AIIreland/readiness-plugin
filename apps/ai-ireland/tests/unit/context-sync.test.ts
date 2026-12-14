import { it, expect, vi } from 'vitest';
import { ContextSync } from '../../apps/ui/src/context-sync';
import { background } from '../../apps/ui/src/background';
it('drops queued context at disposal and rejects later updates without sending them', async () => {
  let finish: () => void = () => undefined;
  const send = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  const sync = new ContextSync(send);
  const first = sync.enqueue({ status: 'active' });
  await sync.enqueue({ status: 'queued' });
  sync.dispose();
  finish();
  await first;
  await sync.enqueue({ status: 'later' });
  expect(send).toHaveBeenCalledTimes(1);
});
it('routes background failures to the explicit error policy', async () => {
  const failure = new Error('failed');
  const rejected = Promise.reject(failure);
  const report = vi.fn();
  background(undefined, report);
  background(rejected, report);
  await Promise.resolve();
  expect(report).toHaveBeenCalledWith(failure);
});
