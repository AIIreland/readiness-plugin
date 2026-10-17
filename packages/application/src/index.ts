import type { GuestAssessments } from './guests';
import {
  assessmentSchema,
  guestKeySchema,
  savedSchema,
  saveInputSchema,
  preferencesSchema,
  preferencePatchSchema,
  accountExportSchema,
  DATA_RETENTION,
} from '@ai-ireland/contracts';
import type {
  AssessmentSummary,
  SavedAssessment,
  SaveInput,
  Preferences,
  PreferencePatch,
  AccountExport,
  IdentityProfile,
  AccountConnection,
} from '@ai-ireland/contracts';
import { evaluate } from '@ai-ireland/domain';

export class AccessError extends Error {
  constructor(public readonly code: 'unauthorized' | 'forbidden' | 'not_found' | 'conflict') {
    super(code);
    this.name = 'AccessError';
  }
}
export interface Principal {
  userId: string;
  scopes: string[];
  accountVersion?: number;
}
export interface AccountState {
  version: number;
  pending: boolean;
}
export interface DeletionJob {
  owner: string;
  version: number;
  identity: boolean;
}
export interface AssessmentStore {
  preferences(owner: string, version: number): Promise<Preferences>;
  updatePreferences(owner: string, patch: PreferencePatch, version: number): Promise<Preferences>;
  state(owner: string): Promise<AccountState>;
  pendingDeletions(afterOwner?: string): Promise<DeletionJob[]>;
  completeDeletion(job: DeletionJob): Promise<void>;
  save(
    owner: string,
    key: string,
    record: SavedAssessment,
    version: number,
  ): Promise<SavedAssessment>;
  exportPage(owner: string, version: number, afterId: string): Promise<SavedAssessment[]>;
  list(owner: string, version: number): Promise<AssessmentSummary[]>;
  get(owner: string, id: string, version: number): Promise<SavedAssessment | null>;
  delete(owner: string, id: string, version: number): Promise<void>;
  deleteAccount(owner: string, version: number): Promise<DeletionJob>;
}
export interface Dependencies {
  store: AssessmentStore;
  now: () => Date;
  id: () => string;
  identity: (owner: string) => Promise<IdentityProfile>;
  connections: (owner: string) => Promise<AccountConnection[]>;
  cleanup: (job: DeletionJob) => Promise<void>;
}
export interface DeletionDependencies {
  store: AssessmentStore;
  deleteIdentity: (owner: string) => Promise<void>;
  revokeAccount: (owner: string, beforeVersion: number) => Promise<void>;
}
// Execute only inside the owner-scoped coordinator. Keep the pending marker
// until every external operation completes; retries recheck it inside the queue.
export async function performDeletion(deps: DeletionDependencies, job: DeletionJob): Promise<void> {
  const state = await deps.store.state(job.owner);
  if (!state.pending || state.version !== job.version) return;
  await deps.revokeAccount(job.owner, job.version);
  if (job.identity) await deps.deleteIdentity(job.owner);
  await deps.store.completeDeletion(job);
}
export function authorize(principal: Principal | null, scope: string): Principal {
  if (!principal) throw new AccessError('unauthorized');
  if (!principal.scopes.includes(scope)) throw new AccessError('forbidden');
  return principal;
}
export class Assessments {
  constructor(private readonly deps: Dependencies) {}
  async connectionVersion(owner: string): Promise<number> {
    const state = await this.deps.store.state(owner);
    if (state.pending) throw new AccessError('unauthorized');
    return state.version;
  }
  async assertActive(principal: Principal): Promise<void> {
    if ((await this.connectionVersion(principal.userId)) !== (principal.accountVersion ?? 0))
      throw new AccessError('unauthorized');
  }
  async preferences(principal: Principal | null): Promise<Preferences> {
    const authorized = authorize(principal, 'assessments:read');
    await this.assertActive(authorized);
    return preferencesSchema.parse(
      await this.deps.store.preferences(authorized.userId, authorized.accountVersion ?? 0),
    );
  }
  async updatePreferences(
    principal: Principal | null,
    patch: PreferencePatch,
  ): Promise<Preferences> {
    const authorized = authorize(principal, 'assessments:write');
    await this.assertActive(authorized);
    return preferencesSchema.parse(
      await this.deps.store.updatePreferences(
        authorized.userId,
        preferencePatchSchema.parse(patch),
        authorized.accountVersion ?? 0,
      ),
    );
  }
  async complete(
    principal: Principal | null,
    input: SaveInput,
    guests: GuestAssessments | undefined,
    key: unknown,
  ): Promise<SavedAssessment> {
    const parsed = guestKeySchema.safeParse(key);
    if (!principal) {
      if (!guests || !parsed.success) throw new AccessError('unauthorized');
      return await guests.save(parsed.data, input);
    }
    const saved = await this.save(principal, input);
    if (guests && parsed.success) await guests.remove(parsed.data, input.idempotencyKey);
    return saved;
  }
  async save(principal: Principal | null, input: SaveInput): Promise<SavedAssessment> {
    const authorized = authorize(principal, 'assessments:write');
    await this.assertActive(authorized);
    const owner = authorized.userId;
    const { assessment, idempotencyKey } = saveInputSchema.parse(input);
    const validated = assessmentSchema.parse(assessment);
    const record = savedSchema.parse({
      id: this.deps.id(),
      createdAt: this.deps.now().toISOString(),
      assessment: validated,
      result: evaluate(validated),
    });
    return await this.deps.store.save(
      owner,
      idempotencyKey,
      record,
      authorized.accountVersion ?? 0,
    );
  }
  async list(principal: Principal | null): Promise<AssessmentSummary[]> {
    const authorized = authorize(principal, 'assessments:read');
    await this.assertActive(authorized);
    return await this.deps.store.list(authorized.userId, authorized.accountVersion ?? 0);
  }
  async get(principal: Principal | null, id: string): Promise<SavedAssessment> {
    const authorized = authorize(principal, 'assessments:read');
    await this.assertActive(authorized);
    const record = await this.deps.store.get(authorized.userId, id, authorized.accountVersion ?? 0);
    if (!record) throw new AccessError('not_found');
    return savedSchema.parse(record);
  }
  async delete(principal: Principal | null, id: string): Promise<void> {
    const authorized = authorize(principal, 'assessments:write');
    await this.assertActive(authorized);
    await this.deps.store.delete(authorized.userId, id, authorized.accountVersion ?? 0);
  }
  async exportAccount(principal: Principal | null): Promise<AccountExport> {
    const authorized = authorize(principal, 'account:export');
    await this.assertActive(authorized);
    const records: SavedAssessment[] = [];
    let afterId = '';
    for (;;) {
      const page = await this.deps.store.exportPage(
        authorized.userId,
        authorized.accountVersion ?? 0,
        afterId,
      );
      const last = page.at(-1);
      if (!last) break;
      if (last.id <= afterId) throw new Error('Export pagination failed');
      records.push(...page);
      afterId = last.id;
    }
    const data = accountExportSchema.parse({
      formatVersion: 1,
      exportedAt: this.deps.now().toISOString(),
      accountId: authorized.userId,
      authorizationVersion: authorized.accountVersion ?? 0,
      identity: await this.deps.identity(authorized.userId),
      preferences: await this.deps.store.preferences(
        authorized.userId,
        authorized.accountVersion ?? 0,
      ),
      assessments: records,
      connections: await this.deps.connections(authorized.userId),
      retention: DATA_RETENTION,
    });
    if (data.identity.user_id !== authorized.userId) throw new AccessError('forbidden');
    await this.assertActive(authorized);
    return data;
  }
  async deleteAccount(principal: Principal | null): Promise<{ status: 'complete' | 'pending' }> {
    const authorized = authorize(principal, 'account:delete');
    await this.assertActive(authorized);
    const job = await this.deps.store.deleteAccount(
      authorized.userId,
      authorized.accountVersion ?? 0,
    );
    try {
      await this.resumeDeletion(job);
      return { status: 'complete' };
    } catch {
      return { status: 'pending' };
    }
  }
  async resumeDeletion(job: DeletionJob): Promise<void> {
    await this.deps.cleanup(job);
  }
}

export { GuestAssessments } from './guests';
export type { GuestStore } from './guests';
