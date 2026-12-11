import { RUBRIC_VERSION } from '@ai-ireland/contracts';
import type { Assessment, SavedAssessment } from '@ai-ireland/contracts';
import { evaluate } from '@ai-ireland/domain';
import { mockDeep } from 'vitest-mock-extended';
import type { Env } from '../apps/worker/src/index';
export const id = '5fdde211-e34d-4446-bd3c-9fc89a6404d1';
export const secondId = '146c2aeb-1a71-46d7-8871-cf221db879e6';
export function assessment(overrides: Partial<Assessment> = {}): Assessment {
  return {
    rubricVersion: RUBRIC_VERSION,
    track: 'personal',
    answers: {
      use: '2',
      prompting: '2',
      checking: '2',
      safety: '2',
      access: '2',
      improvement: '2',
    },
    ...overrides,
  };
}
export function saved(overrides: Partial<SavedAssessment> = {}): SavedAssessment {
  const input = assessment();
  return {
    id,
    createdAt: '2026-10-16T12:00:00.000Z',
    assessment: input,
    result: evaluate(input),
    ...overrides,
  };
}
export function environment() {
  const env = mockDeep<Env>();
  env.ASSETS = undefined;
  env.ASSESSMENT_RATE_LIMIT = undefined;
  env.ACCOUNT_RATE_LIMIT = undefined;
  env.PUBLIC_ORIGIN = 'https://ai.example.com';
  env.UI_ORIGIN = 'https://widget.ai.example.com';
  env.AUTH0_DOMAIN = 'tenant.auth0.com';
  env.AUTH0_CLIENT_ID = 'test-client';
  env.AUTH0_CLIENT_SECRET = 'test-secret';
  env.SESSION_SECRET = 'test-session-secret-with-more-than-32-characters';
  env.SUPPORT_EMAIL = 'support@example.com';
  env.PUBLISHER_NAME = undefined;
  return env;
}
export function accountData() {
  return {
    formatVersion: 1 as const,
    exportedAt: '2026-10-17T12:00:00.000Z',
    accountId: 'owner',
    authorizationVersion: 0,
    identity: { user_id: 'owner', email: 'owner@example.com' },
    preferences: { preferredTrack: 'ask' as const, includeConfidence: true },
    assessments: [saved()],
    connections: [],
    retention: 'Recovery copies have limited retention.',
  };
}
