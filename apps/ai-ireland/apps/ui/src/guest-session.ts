import { guestKeySchema } from '@ai-ireland/contracts';
import type { View } from '@ai-ireland/contracts';
import { z } from 'zod';
const storageKey = 'ai-ireland-guest-key';
export class GuestSession {
  private value: string | undefined;
  private view: View | undefined;
  constructor(private readonly embedded: boolean) {}
  key(): string {
    if (this.value !== undefined) return this.value;
    let restored: unknown;
    try {
      restored = this.embedded
        ? z.object({ guestKey: z.unknown().optional() }).safeParse(window.openai?.widgetState).data
            ?.guestKey
        : localStorage.getItem(storageKey);
    } catch {
      restored = undefined;
    }
    const parsed = guestKeySchema.safeParse(restored);
    this.value = parsed.success
      ? parsed.data
      : Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
          byte.toString(16).padStart(2, '0'),
        ).join('');
    this.persist();
    return this.value;
  }
  restore(key: string): void {
    this.value = guestKeySchema.parse(key);
    this.persist();
  }
  remember(view: View): void {
    this.view = view;
    this.persist();
  }
  forgetView(): void {
    this.view = undefined;
    this.persist();
  }
  rotate(): void {
    this.view = undefined;
    this.value = undefined;
    this.restore(
      Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
        byte.toString(16).padStart(2, '0'),
      ).join(''),
    );
  }
  private persist(): void {
    try {
      if (this.embedded) {
        window.openai?.setWidgetState?.(
          this.view === undefined && this.value === undefined
            ? null
            : {
                ...(this.view ? { view: this.view } : {}),
                ...(this.value !== undefined ? { guestKey: this.value } : {}),
              },
        );
      } else if (this.value !== undefined) localStorage.setItem(storageKey, this.value);
    } catch {
      /* Optional recovery storage must not block server actions or local erasure.
         The in-memory key can still be backed up from the privacy panel. */
    }
  }
}
