import type { Page, FrameLocator } from '@playwright/test';
export type StartupScenario =
  'delayed' | 'transient' | 'timeout' | 'permanent' | 'silent' | 'manual';
export function mountStartupHost(
  page: Page,
  options: {
    widgetUrl: string;
    initialResult?: unknown;
    toolResult?: unknown;
    scenario: StartupScenario;
    resultBeforeFailure?: boolean;
  },
): Promise<FrameLocator>;
