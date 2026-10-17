import { CLIENT_META_KEY, parseToolOutput } from '@ai-ireland/contracts';
import type { ClientEnvironment, ToolCaller } from '@ai-ireland/contracts';
import { AccountConnectionError } from './bridge-errors';
export function browserTransport(
  metadata: () => { [CLIENT_META_KEY]: ClientEnvironment },
  guestKey: () => string,
  accountSaved: (value: boolean) => void,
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
      },
    );
    if (response.status === 401 || response.status === 403)
      throw new AccountConnectionError('Sign in to continue.');
    if (!response.ok) throw new Error('This action could not be completed. Please try again.');
    if (name === 'save_assessment')
      accountSaved(response.headers.get('X-AI-Ireland-Account-Saved') === 'true');
    const value: unknown = await response.json();
    return parseToolOutput(name, value);
  };
}
