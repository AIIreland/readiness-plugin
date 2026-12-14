import {
  AccountIdentity,
  D1AssessmentStore,
  D1GuestStore,
  accountConnections,
} from '@ai-ireland/adapters';
import { Assessments, GuestAssessments } from '@ai-ireland/application';
import type { Env } from './environment';
export function services(env: Env): Assessments {
  return new Assessments({
    store: new D1AssessmentStore(env.DB),
    now: () => new Date(),
    id: () => crypto.randomUUID(),
    identity: (owner) => new AccountIdentity(env).profile(owner),
    connections: (owner) => accountConnections(env.OAUTH_PROVIDER, owner),
    cleanup: async (job) => {
      const response = await env.ACCOUNT_CLEANUP.getByName(job.owner).fetch(
        'https://cleanup.internal/',
        {
          method: 'POST',
          body: JSON.stringify(job),
        },
      );
      if (!response.ok) throw new Error('Account cleanup requires retry.');
    },
  });
}

export function guestServices(env: Env): GuestAssessments {
  return new GuestAssessments({
    store: new D1GuestStore(env.DB),
    now: () => new Date(),
    id: () => crypto.randomUUID(),
  });
}
