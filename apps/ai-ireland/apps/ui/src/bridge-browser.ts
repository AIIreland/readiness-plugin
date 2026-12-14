import { CLIENT_META_KEY, parseToolOutput } from '@ai-ireland/contracts';
import type { ClientEnvironment, ToolCaller } from '@ai-ireland/contracts';
import { AccountConnectionError } from './bridge-errors';
import { retryableRead, TransientLoadError } from './bridge-retry';
export function browserTransport(
  metadata: () => { [CLIENT_META_KEY]: ClientEnvironment },
  guestKey: () => string,
  accountSaved: (value: boolean) => void,
  signal: AbortSignal,
): ToolCaller {
  return async (name, args) => {
    const response = await fetch(
      name === 'save_assessment' ? '/account/save' : `/public/tools/${name}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(name === 'save_assessment' ? { 'X-AI-Ireland-Guest-Key': guestKey() } : {}),
          'X-AI-Ireland-Client': JSON.stringify(metadata()[CLIENT_META_KEY]),
        },
        body: JSON.stringify(args),
        ...(retryableRead(name)
          ? { signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]) }
          : {}),
      },
    ).catch((error: unknown) => {
      if (
        error instanceof TypeError ||
        (error instanceof DOMException && error.name === 'TimeoutError')
      )
        throw new TransientLoadError('The connection was interrupted.');
      throw error;
    });
    if (response.status === 401 || response.status === 403)
      throw new AccountConnectionError('Sign in to continue.');
    if ([408, 500, 502, 503, 504].includes(response.status) && !response.headers.has('Retry-After'))
      throw new TransientLoadError('This action could not be completed. Please try again.');
    if (!response.ok) throw new Error('This action could not be completed. Please try again.');
    if (name === 'save_assessment')
      accountSaved(response.headers.get('X-AI-Ireland-Account-Saved') === 'true');
    const value: unknown = await response.json();
    return parseToolOutput(name, value);
  };
}
