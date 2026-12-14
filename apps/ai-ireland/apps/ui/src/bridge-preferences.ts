import { DEFAULT_PREFERENCES, preferencesSchema } from '@ai-ireland/contracts';
import type { Preferences } from '@ai-ireland/contracts';
export class PreferenceStore {
  private value = DEFAULT_PREFERENCES;
  private readonly listeners = new Set<(value: Preferences) => void>();
  current(): Preferences {
    return this.value;
  }
  apply(input: unknown): void {
    const parsed = preferencesSchema.safeParse(input);
    if (!parsed.success) return;
    this.value = parsed.data;
    for (const listener of this.listeners) listener(this.value);
  }
  subscribe(listener: (value: Preferences) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  dispose(): void {
    this.listeners.clear();
  }
}
