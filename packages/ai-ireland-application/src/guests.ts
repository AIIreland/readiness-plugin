import { saveInputSchema, savedSchema } from '@ai-ireland/contracts';
import type { SaveInput, SavedAssessment } from '@ai-ireland/contracts';
import { evaluate } from '@ai-ireland/domain';
export interface GuestStore {
  save(key: string, requestKey: string, record: SavedAssessment): Promise<SavedAssessment>;
  read(key: string): Promise<SavedAssessment[]>;
  delete(key: string): Promise<void>;
  remove(key: string, requestKey: string): Promise<void>;
}
export class GuestAssessments {
  constructor(private readonly deps: { store: GuestStore; now: () => Date; id: () => string }) {}
  async save(key: string, input: SaveInput): Promise<SavedAssessment> {
    const parsed = saveInputSchema.parse(input);
    return await this.deps.store.save(
      key,
      parsed.idempotencyKey,
      savedSchema.parse({
        id: this.deps.id(),
        createdAt: this.deps.now().toISOString(),
        assessment: parsed.assessment,
        result: evaluate(parsed.assessment),
      }),
    );
  }
  async read(key: string): Promise<SavedAssessment[]> {
    return await this.deps.store.read(key);
  }
  async delete(key: string): Promise<void> {
    await this.deps.store.delete(key);
  }
  async remove(key: string, requestKey: string): Promise<void> {
    await this.deps.store.remove(key, requestKey);
  }
}
