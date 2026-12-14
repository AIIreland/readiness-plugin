// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  CLIENT_BUILD,
  CLIENT_META_KEY,
  clientEnvironmentSchema,
  readClientEnvironment,
} from '@ai-ireland/contracts';
import { describeClient } from '@ai-ireland/adapters';
import {
  applyClientEnvironment,
  applyClientPolicy,
  collectClientEnvironment,
} from '../../apps/ui/src/client-context';

const environment = {
  build: CLIENT_BUILD,
  hostName: 'ChatGPT',
  hostVersion: '1.2.3',
  mcpClientName: 'openai-mcp',
  mcpClientVersion: '2',
  hostUserAgent: 'ChatGPT iOS',
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)',
  platform: 'mobile',
  locale: 'en-IE',
  timeZone: 'Europe/Dublin',
  protocolVersion: '2026-07-28',
  displayMode: 'inline',
  availableDisplayModes: ['inline', 'fullscreen'],
  viewport: { width: 390, height: 844 },
  container: { maxWidth: 390, maxHeight: 700 },
  safeAreaInsets: { top: 44.5, right: 0, bottom: 34, left: 0 },
  touch: true,
  hover: false,
  reducedMotion: true,
  colorScheme: 'dark',
  capabilities: {
    serverTools: true,
    serverResources: false,
    updateModelContext: true,
    message: true,
    openLinks: true,
    downloadFile: false,
  },
};
describe('bounded client environment', () => {
  it('omits nested undefined host dimensions before structured-clone delivery', () => {
    const collected = collectClientEnvironment(
      { containerDimensions: { maxWidth: 768, maxHeight: undefined, width: undefined } },
      undefined,
      { serverTools: {} },
    );
    expect(collected.container).toStrictEqual({ maxWidth: 768 });
    expect(z.json().safeParse({ [CLIENT_META_KEY]: collected }).success).toBe(true);
  });
  it('accepts useful technical signals and drops identity, location, URL and invalid hints independently', () => {
    expect(clientEnvironmentSchema.parse(environment)).toEqual(environment);
    expect(
      readClientEnvironment({
        ...environment,
        email: 'private@example.com',
        subject: 'user-id',
        location: { city: 'Dublin' },
        url: 'https://private.example/',
      }),
    ).toEqual(environment);
    expect(
      readClientEnvironment({
        locale: 'en-IE',
        hostName: '<script>',
        userAgent: 'private@example.com',
        viewport: { width: -1, height: 100 },
        platform: 'invented',
        safeAreaInsets: null,
      }),
    ).toEqual({ locale: 'en-IE' });
    expect(readClientEnvironment(undefined)).toEqual({});
    expect(readClientEnvironment([])).toEqual({});
    expect(
      readClientEnvironment({
        userAgent: 'x'.repeat(513),
        timeZone: 'bad timezone',
        availableDisplayModes: ['invalid'],
        protocolVersion: 'anything',
      }),
    ).toEqual({});
  });
  it('uses dimensions and declared inputs, never infers mobile from a user-agent hint', () => {
    expect(describeClient(environment).policy).toEqual({
      layout: 'compact',
      platform: 'mobile',
      motion: 'reduced',
      input: 'touch',
      locale: 'en-IE',
    });
    expect(describeClient({ userAgent: 'ChatGPT iPhone' }).policy).toEqual({
      layout: 'regular',
      platform: 'unknown',
      motion: 'unknown',
      input: 'unknown',
    });
    expect(
      describeClient({
        container: { width: 900 },
        viewport: { width: 300, height: 600 },
        reducedMotion: false,
        hover: true,
        touch: true,
      }).policy,
    ).toMatchObject({ layout: 'regular', motion: 'standard', input: 'mixed' });
    expect(
      describeClient({ viewport: { width: 390, height: 700 }, hover: true }).policy,
    ).toMatchObject({ layout: 'compact', input: 'pointer' });
  });
  it('collects standard host fields with optional browser fallbacks and a capability allowlist', () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }));
    const collected = collectClientEnvironment(
      {
        ...environment,
        theme: 'dark',
        deviceCapabilities: { touch: true, hover: false },
        containerDimensions: environment.container,
      },
      { name: 'ChatGPT', version: '1.2.3' },
      { serverTools: {}, updateModelContext: {}, message: {}, sandbox: { secret: true } },
    );
    expect(collected).toMatchObject({
      build: CLIENT_BUILD,
      hostName: 'ChatGPT',
      hostVersion: '1.2.3',
      platform: 'mobile',
      reducedMotion: true,
      colorScheme: 'dark',
      hover: false,
      touch: true,
      container: environment.container,
      capabilities: {
        serverTools: true,
        updateModelContext: true,
        message: true,
        openLinks: false,
      },
    });
    expect(collectClientEnvironment(undefined, undefined, undefined).capabilities).toMatchObject({
      serverTools: false,
      message: false,
    });
    window.openai = {
      userAgent: 'ChatGPT iOS',
      locale: 'fr-FR',
      safeArea: environment.safeAreaInsets,
    };
    expect(collectClientEnvironment({}, {}, {}).locale).toBe('fr-FR');
    expect(collectClientEnvironment({}, {}, {}).userAgent).toBe('ChatGPT iOS');
    delete window.openai;
    vi.stubGlobal('matchMedia', undefined);
    expect(collectClientEnvironment({}, {}, {}).reducedMotion).toBeUndefined();
  });
  it('applies language, host safe areas and validated server layout without trusting malformed policies', () => {
    applyClientEnvironment(clientEnvironmentSchema.parse(environment));
    expect(document.documentElement.lang).toBe('en-IE');
    expect(document.documentElement.style.getPropertyValue('--host-safe-area-bottom')).toBe('34px');
    applyClientEnvironment({ locale: 'fr-FR' });
    expect(document.documentElement.lang).toBe('en');
    applyClientEnvironment({});
    expect(document.documentElement.style.getPropertyValue('--host-safe-area-bottom')).toBe('0px');
    applyClientPolicy(describeClient(environment).policy);
    expect(document.documentElement.dataset.clientLayout).toBe('compact');
    applyClientPolicy({ layout: '<script>' });
    expect(document.documentElement.dataset.clientLayout).toBe('compact');
    applyClientPolicy(describeClient({ locale: 'fr-FR' }).policy);
    expect(document.documentElement.lang).toBe('en');
    applyClientPolicy(describeClient({}).policy);
    expect(document.documentElement.dataset.clientLayout).toBe('regular');
    expect(CLIENT_META_KEY).toBe('ai-ireland/client');
  });
});
