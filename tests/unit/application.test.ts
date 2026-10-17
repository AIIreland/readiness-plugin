import { describe, expect, it, vi } from 'vitest';
import { mockDeep } from 'vitest-mock-extended';
import { Assessments, authorize, performDeletion } from '@ai-ireland/application';
import type { AssessmentStore, GuestAssessments } from '@ai-ireland/application';
import { assessment, id, saved, secondId } from '../fixtures';
const principal = {
  userId: 'owner',
  scopes: ['assessments:read', 'assessments:write', 'account:export', 'account:delete'],
};
function setup() {
  const store = mockDeep<AssessmentStore>();
  const revoke = vi.fn<(owner: string) => Promise<void>>().mockResolvedValue();
  store.state.mockResolvedValue({ version: 0, pending: false });
  store.deleteAccount.mockImplementation(() => {
    store.state.mockResolvedValue({ version: 1, pending: true });
    return Promise.resolve({ owner: 'owner', version: 1, identity: true });
  });
  const deleteIdentity = vi.fn<(owner: string) => Promise<void>>().mockResolvedValue();
  const identity = vi
    .fn<(owner: string) => Promise<{ user_id: string }>>()
    .mockImplementation((owner) => Promise.resolve({ user_id: owner }));
  const service = new Assessments({
    identity,
    connections: () => Promise.resolve([]),
    cleanup: (job) => performDeletion({ store, deleteIdentity, revokeAccount: revoke }, job),
    store,
    now: () => new Date('2026-10-16T12:00:00.000Z'),
    id: () => id,
  });
  return { store, revoke, service, identity, deleteIdentity };
}
describe('saved assessments', () => {
  it('saves completion as a guest or links to the authorised account without downgrading permissions', async () => {
    const { store, service } = setup();
    const guests = mockDeep<GuestAssessments>();
    const input = { assessment: assessment(), idempotencyKey: id, consent: true as const };
    const key = 'a'.repeat(64);
    guests.save.mockResolvedValue(saved());
    store.save.mockResolvedValue(saved());
    expect(await service.complete(null, input, guests, key)).toEqual(saved());
    expect(guests.save).toHaveBeenCalledWith(key, input);
    await expect(service.complete(null, input, undefined, key)).rejects.toThrow('unauthorized');
    await expect(service.complete(null, input, guests, 'bad')).rejects.toThrow('unauthorized');
    await expect(
      service.complete({ userId: 'owner', scopes: [] }, input, guests, key),
    ).rejects.toThrow('forbidden');
    expect(await service.complete(principal, input, guests, key)).toEqual(saved());
    expect(guests.remove).toHaveBeenCalledWith(key, id);
    expect(await service.complete(principal, input, undefined, undefined)).toEqual(saved());
    expect(await service.complete(principal, input, guests, undefined)).toEqual(saved());
  });

  it('requires identity and scope at the application boundary', () => {
    expect(() => authorize(null, 'assessments:read')).toThrow('unauthorized');
    expect(() => authorize({ userId: 'a', scopes: [] }, 'assessments:read')).toThrow('forbidden');
    expect(authorize(principal, 'assessments:read')).toBe(principal);
  });
  it('validates consent and calculates the authoritative saved result', async () => {
    const { store, service } = setup();
    store.save.mockResolvedValue(saved());
    expect(
      await service.save(principal, {
        assessment: assessment(),
        idempotencyKey: id,
        consent: true,
      }),
    ).toEqual(saved());
    expect(store.save).toHaveBeenCalledWith('owner', id, saved(), 0);
    await expect(
      service.save(null, { assessment: assessment(), idempotencyKey: id, consent: true }),
    ).rejects.toThrow('unauthorized');
  });
  it('lists only the current owner and returns the original saved result', async () => {
    const { store, service } = setup();
    store.list.mockResolvedValue([]);
    store.get.mockResolvedValue(saved());
    expect(await service.list(principal)).toEqual([]);
    expect(store.list).toHaveBeenCalledWith('owner', 0);
    expect(await service.get(principal, id)).toEqual(saved());
    expect(store.get).toHaveBeenCalledWith('owner', id, 0);
    store.get.mockResolvedValue(null);
    await expect(service.get(principal, id)).rejects.toThrow('not_found');
  });
  it('deletes by owner and revokes all access after account deletion', async () => {
    const { store, service, revoke } = setup();
    await service.delete(principal, id);
    expect(store.delete).toHaveBeenCalledWith('owner', id, 0);
    await service.deleteAccount(principal);
    expect(store.deleteAccount).toHaveBeenCalledWith('owner', 0);
    expect(revoke).toHaveBeenCalledWith('owner', 1);
    expect(store.deleteAccount.mock.invocationCallOrder[0]).toBeLessThan(
      revoke.mock.invocationCallOrder[0] ?? 0,
    );
  });
  it('propagates deletion failures so retries can finish the work', async () => {
    const { store, service, revoke } = setup();
    store.deleteAccount.mockRejectedValue(new Error('database down'));
    await expect(service.deleteAccount(principal)).rejects.toThrow('database down');
    expect(revoke).not.toHaveBeenCalled();
  });
});

describe('account privacy operations', () => {
  it('exports all pages, full records, preferences and identity for the authenticated owner', async () => {
    const { service, store, identity } = setup();
    store.exportPage
      .mockResolvedValueOnce([saved({ id: secondId })])
      .mockResolvedValueOnce([saved()])
      .mockResolvedValueOnce([]);
    store.preferences.mockResolvedValue({ preferredTrack: 'company', includeConfidence: false });
    const data = await service.exportAccount(principal);
    expect(data.assessments).toHaveLength(2);
    expect(data.preferences.preferredTrack).toBe('company');
    expect(identity).toHaveBeenCalledWith('owner');
    expect(store.exportPage).toHaveBeenNthCalledWith(2, 'owner', 0, secondId);
    expect(store.exportPage).toHaveBeenNthCalledWith(3, 'owner', 0, id);
    await expect(service.exportAccount(null)).rejects.toThrow('unauthorized');
    await expect(
      service.exportAccount({ ...principal, scopes: ['assessments:read'] }),
    ).rejects.toThrow('forbidden');
    await expect(service.exportAccount({ ...principal, scopes: [] })).rejects.toThrow('forbidden');
  });
  it('rejects broken pagination, profile substitution and deletion racing the export', async () => {
    const { service, store, identity } = setup();
    store.exportPage.mockResolvedValue([saved()]);
    await expect(service.exportAccount(principal)).rejects.toThrow('pagination');
    store.exportPage.mockResolvedValue([]);
    store.preferences.mockResolvedValue({ preferredTrack: 'ask', includeConfidence: true });
    identity.mockResolvedValue({ user_id: 'other' });
    await expect(service.exportAccount(principal)).rejects.toThrow('forbidden');
    identity.mockImplementation(() => {
      store.state.mockResolvedValue({ version: 1, pending: true });
      return Promise.resolve({ user_id: 'owner' });
    });
    await expect(service.exportAccount(principal)).rejects.toThrow('unauthorized');
  });
  it('keeps identity cleanup durable when the provider fails after local erasure', async () => {
    const { service, store, deleteIdentity, revoke } = setup();
    deleteIdentity.mockRejectedValueOnce(new Error('provider unavailable'));
    expect(await service.deleteAccount(principal)).toEqual({ status: 'pending' });
    expect(store.completeDeletion).not.toHaveBeenCalled();
    expect(revoke).toHaveBeenCalledWith('owner', 1);
    await service.resumeDeletion({ owner: 'owner', version: 1, identity: true });
    expect(deleteIdentity).toHaveBeenCalledTimes(2);
    expect(store.completeDeletion).toHaveBeenCalledWith({
      owner: 'owner',
      version: 1,
      identity: true,
    });
  });
});

it('completes a legacy revocation job without retroactively erasing its sign-in profile', async () => {
  const { service, store, deleteIdentity, revoke } = setup();
  store.state.mockResolvedValue({ version: 1, pending: true });
  await service.resumeDeletion({ owner: 'owner', version: 1, identity: false });
  expect(revoke).toHaveBeenCalledWith('owner', 1);
  expect(deleteIdentity).not.toHaveBeenCalled();
  expect(store.completeDeletion).toHaveBeenCalledWith({
    owner: 'owner',
    version: 1,
    identity: false,
  });
});
