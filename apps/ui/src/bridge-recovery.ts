import { renderedViewSchema, viewSchema } from '@ai-ireland/contracts';
import type { AppView, View } from '@ai-ireland/contracts';
import { z } from 'zod';
const stateSchema = z.object({ view: viewSchema }).nullable();
const toolViewSchema = z.union([renderedViewSchema, viewSchema]);

/** Arbitrates the initial replay only; subsequent explicit host views remain authoritative. */
export class Recovery {
  private initial: 'pending' | 'local' | 'cleared' | 'received' = 'pending';
  private pending: View | undefined;
  capture(value: unknown): void {
    const saved = stateSchema.safeParse(value);
    this.pending = saved.success && saved.data ? saved.data.view : undefined;
  }
  receive(value: unknown): { ignoreMetadata: boolean; view: AppView | undefined } {
    const result = toolViewSchema.safeParse(value);
    if (!result.success) return { ignoreMetadata: false, view: undefined };
    const initial = this.initial;
    this.initial = 'received';
    if (initial === 'cleared') return { ignoreMetadata: true, view: undefined };
    let next = 'view' in result.data ? result.data.view : result.data;
    const recovered = this.pending;
    this.pending = undefined;
    if (initial !== 'received' && (!('screen' in next) || next.screen === 'welcome')) {
      if (initial === 'local') return { ignoreMetadata: false, view: undefined };
      if (recovered) next = recovered;
    }
    return { ignoreMetadata: false, view: next };
  }
  connected(): View | undefined {
    const recovered = this.pending;
    if (recovered) {
      this.pending = undefined;
      this.initial = 'local';
    }
    return recovered;
  }
  remember(): void {
    if (this.initial === 'pending') this.initial = 'local';
    this.pending = undefined;
  }
  clear(): void {
    this.pending = undefined;
    if (this.initial !== 'received') this.initial = 'cleared';
  }
}
