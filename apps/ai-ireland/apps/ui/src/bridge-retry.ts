import type { ToolName } from '@ai-ireland/contracts';
import { z } from 'zod';

const delays = [500, 1500];
const transientRpcError = z.object({
  code: z.union([z.literal('CONNECTION_CLOSED'), z.literal('REQUEST_TIMEOUT'), z.literal(-32603)]),
});
export class TransientLoadError extends Error {}

export function retryableRead(name: ToolName): boolean {
  return name === 'get_assessment' || name === 'evaluate_assessment';
}

export async function retryTransient<T>(
  operation: () => Promise<T>,
  signal: AbortSignal,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    signal.throwIfAborted();
    try {
      return await operation();
    } catch (error) {
      const delay = delays[attempt];
      if (
        delay === undefined ||
        !(error instanceof TransientLoadError || transientRpcError.safeParse(error).success)
      )
        throw error;
      await wait(delay, signal);
    }
  }
}

async function wait(delay: number, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', cancel);
      resolve();
    }, delay);
    function cancel() {
      clearTimeout(timer);
      reject(new Error('Loading cancelled.'));
    }
    signal.addEventListener('abort', cancel, { once: true });
  });
}
