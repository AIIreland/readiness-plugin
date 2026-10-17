// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockDeep } from 'vitest-mock-extended';
import { createBridge } from '../../apps/ui/src/bridge';
import { evaluate, questionnaire } from '@ai-ireland/domain';
import {
  CLIENT_BUILD,
  clientEnvironmentSchema,
  personalizationSchema,
} from '@ai-ireland/contracts';
import { assessment } from '../fixtures';
import { z } from 'zod';
const sdk = vi.hoisted(() => ({
  listeners: new Map<string, (data: unknown) => void>(),
  downloadFile: vi.fn(),
  callServerTool: vi.fn(),
  sendMessage: vi.fn(),
  updateModelContext: vi.fn(),
  connect: vi.fn(),
  getHostContext: vi.fn(),
  getHostVersion: vi.fn(),
  getHostCapabilities: vi.fn(),
  requestDisplayMode: vi.fn(),
  initialized: vi.fn(),
  theme: vi.fn(),
  styles: vi.fn(),
}));
vi.mock('@modelcontextprotocol/ext-apps', () => ({
  App: class {
    constructor(info: unknown, capabilities: unknown) {
      sdk.initialized(info, capabilities);
    }
    downloadFile = sdk.downloadFile;
    callServerTool = sdk.callServerTool;
    sendMessage = sdk.sendMessage;
    updateModelContext = sdk.updateModelContext;
    connect = sdk.connect;
    getHostContext = sdk.getHostContext;
    getHostVersion = sdk.getHostVersion;
    getHostCapabilities = sdk.getHostCapabilities;
    requestDisplayMode = sdk.requestDisplayMode;
    addEventListener(name: string, callback: (data: unknown) => void) {
      sdk.listeners.set(name, callback);
    }
  },
  applyDocumentTheme: sdk.theme,
  applyHostStyleVariables: sdk.styles,
}));
const view = () => ({
  assessment: assessment(),
  questionnaire: questionnaire('personal'),
  result: evaluate(assessment()),
});
beforeEach(() => {
  vi.clearAllMocks();
  sdk.listeners.clear();
  sdk.getHostCapabilities.mockReturnValue(undefined);
  sdk.getHostVersion.mockReturnValue(undefined);
  sdk.getHostContext.mockReturnValue(undefined);
  sdk.updateModelContext.mockResolvedValue({});
  delete window.openai;
});
describe('MCP Apps bridge', () => {
  it('validates and forwards contextual tool views, including escaped markup as task data', async () => {
    vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
    const context = personalizationSchema.parse({
      confirmed: true,
      role: 'Team lead',
      industry: '<script>window.contextInjected=true</script>',
      companySize: '11–50',
      tools: ['ChatGPT', 'Copilot'],
      workflow: 'analysis',
      explanationStyle: 'practical',
      goal: 'Improve public weekly reporting',
    });
    const bridge = createBridge();
    const listener = vi.fn();
    bridge.subscribe(listener);
    await bridge.connect();
    const prepared = {
      assessment: { ...assessment({ answers: { use: '2', prompting: '1' } }), context },
      questionnaire: questionnaire('personal', context),
      result: null,
    };
    sdk.listeners.get('toolresult')?.({ structuredContent: { view: prepared } });
    expect(listener).toHaveBeenCalledWith(prepared);
  });

  it('supports standalone preview calls and preserves no guest storage', async () => {
    const bridge = createBridge();
    expect(bridge.embedded).toBe(false);
    await bridge.connect();
    const fetcher = vi.fn().mockResolvedValue(Response.json({ ok: true }));
    vi.stubGlobal('fetch', fetcher);
    expect(await bridge.call('get_assessment', { track: 'personal' })).toEqual({ ok: true });
    await bridge.event?.({ event: 'started', track: 'personal' });
    const sent = z
      .tuple([z.string(), z.object({ headers: z.object({ 'X-AI-Ireland-Client': z.string() }) })])
      .parse(fetcher.mock.calls[0]);
    const environment: unknown = JSON.parse(sent[1].headers['X-AI-Ireland-Client']);
    expect(clientEnvironmentSchema.parse(environment).build).toBe(CLIENT_BUILD);
    await bridge.message('hello');
    await bridge.remember(view());
    expect(sdk.sendMessage).not.toHaveBeenCalled();
    expect(sdk.updateModelContext).not.toHaveBeenCalled();
    for (const status of [401, 403]) {
      fetcher.mockResolvedValue(new Response('denied', { status }));
      await expect(bridge.call('save_assessment', {})).rejects.toThrow('Sign in');
    }
    fetcher.mockResolvedValue(new Response('bad', { status: 500 }));
    await expect(bridge.call('get_assessment', {})).rejects.toThrow('try again');
  });
  it('initializes the standard host bridge, applies theme, validates notifications, and cleans up subscribers', async () => {
    vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
    const bridge = createBridge();
    const listener = vi.fn();
    const unsubscribe = bridge.subscribe(listener);
    sdk.getHostContext.mockReturnValue({
      theme: 'dark',
      displayMode: 'inline',
      styles: { variables: { '--color-text-primary': '#fff' } },
    });
    window.openai = { widgetState: { view: view() }, setWidgetState: vi.fn() };
    await bridge.connect();
    expect(sdk.initialized).toHaveBeenCalledWith(
      { name: 'AI readiness', version: '0.1.0' },
      { availableDisplayModes: ['inline'] },
    );
    expect(listener).toHaveBeenCalledWith(view());
    expect(sdk.theme).toHaveBeenCalledWith('dark');
    expect(sdk.styles).toHaveBeenCalled();
    sdk.listeners.get('toolresult')?.({ structuredContent: { invalid: true } });
    expect(listener).toHaveBeenCalledTimes(1);
    sdk.listeners.get('toolresult')?.({ structuredContent: view() });
    expect(listener).toHaveBeenCalledTimes(2);
    sdk.listeners.get('toolresult')?.({
      structuredContent: { view: { screen: 'history', assessments: [] } },
    });
    expect(listener).toHaveBeenLastCalledWith({ screen: 'history', assessments: [] });
    sdk.listeners.get('hostcontextchanged')?.({ theme: 'light', styles: { variables: {} } });
    sdk.listeners.get('hostcontextchanged')?.({});
    expect(sdk.theme).toHaveBeenCalledWith('light');
    unsubscribe();
    sdk.listeners.get('toolresult')?.({ structuredContent: view() });
    expect(listener).toHaveBeenCalledTimes(3);
    sdk.callServerTool.mockResolvedValue({ structuredContent: { ok: true } });
    expect(await bridge.call('evaluate_assessment', {})).toEqual({ ok: true });
    const forwarded = z
      .tuple([z.object({ _meta: z.object({ 'ai-ireland/client': clientEnvironmentSchema }) })])
      .parse(sdk.callServerTool.mock.calls.at(-1));
    expect(forwarded[0]._meta['ai-ireland/client']).toMatchObject({
      build: CLIENT_BUILD,
      colorScheme: 'dark',
    });
    sdk.callServerTool.mockResolvedValue({ isError: true });
    await expect(bridge.call('save_assessment', {})).rejects.toThrow('try again');
    await bridge.event?.({ event: 'started', track: 'personal' });
    sdk.listeners.get('hostcontextchanged')?.({ displayMode: 'fullscreen' });
    expect(sdk.requestDisplayMode).not.toHaveBeenCalled();
    sdk.getHostContext.mockReturnValue(undefined);
    await bridge.message('Use my task');
    expect(sdk.sendMessage).toHaveBeenCalledWith({
      role: 'user',
      content: [{ type: 'text', text: 'Use my task' }],
    });
    sdk.getHostCapabilities.mockReturnValue({ updateModelContext: {} });
    await bridge.remember(view());
    expect(window.openai.setWidgetState).toHaveBeenCalledWith({ view: view() });
    expect(sdk.updateModelContext).toHaveBeenCalled();
  });
  it('serializes slow context updates, coalesces pending views and keeps widget recovery current', async () => {
    vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
    sdk.getHostCapabilities.mockReturnValue({ updateModelContext: {} });
    let acknowledge: (() => void) | undefined;
    sdk.updateModelContext.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          acknowledge = resolve;
        }),
    );
    window.openai = { setWidgetState: vi.fn() };
    const bridge = createBridge();
    const first = { ...view(), assessment: assessment({ answers: { use: '1' } }), result: null };
    const intermediate = {
      ...view(),
      assessment: assessment({ answers: { use: '1', prompting: '2' } }),
      result: null,
    };
    const latest = view();
    const firstSync = bridge.remember(first);
    const intermediateSync = bridge.remember(intermediate);
    const latestSync = bridge.remember(latest);
    expect(sdk.updateModelContext).toHaveBeenCalledTimes(1);
    expect(window.openai.setWidgetState).toHaveBeenLastCalledWith({ view: latest });
    acknowledge?.();
    await Promise.all([firstSync, intermediateSync, latestSync]);
    expect(sdk.updateModelContext).toHaveBeenCalledTimes(2);
    expect(sdk.updateModelContext).toHaveBeenLastCalledWith({
      structuredContent: { assessment: latest.assessment, result: latest.result },
    });
    await bridge.remember(first);
    expect(sdk.updateModelContext).toHaveBeenCalledTimes(3);
  });
  it('continues sending the latest pending state after a context update rejects', async () => {
    vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
    sdk.getHostCapabilities.mockReturnValue({ updateModelContext: {} });
    let rejectUpdate: ((reason: Error) => void) | undefined;
    sdk.updateModelContext.mockImplementationOnce(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectUpdate = reject;
        }),
    );
    const bridge = createBridge();
    const initial = { ...view(), result: null };
    const firstSync = bridge.remember(initial);
    const latest = view();
    await bridge.remember(latest);
    rejectUpdate?.(new Error('Host rejected the update'));
    await expect(firstSync).resolves.toBeUndefined();
    expect(sdk.updateModelContext).toHaveBeenCalledTimes(2);
    expect(sdk.updateModelContext).toHaveBeenLastCalledWith({
      structuredContent: { assessment: latest.assessment, result: latest.result },
    });
  });
  it('works when optional host extensions and styles are absent', async () => {
    vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
    sdk.getHostContext.mockReturnValue(undefined);
    const bridge = createBridge();
    await bridge.connect();
    await bridge.remember(view());
    window.openai = { widgetState: null };
    await bridge.connect();
    window.openai = { widgetState: { bad: true } };
    await bridge.connect();
    sdk.getHostContext.mockReturnValue({ styles: {} });
    await bridge.connect();
    expect(sdk.connect).toHaveBeenCalledTimes(4);
  });
  it('skips unsupported context updates and tolerates a host rejecting an advertised update', async () => {
    vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
    const bridge = createBridge();
    await bridge.remember(view());
    expect(sdk.updateModelContext).not.toHaveBeenCalled();
    sdk.getHostCapabilities.mockReturnValue({ updateModelContext: {} });
    sdk.updateModelContext.mockRejectedValue(new Error('Host rejected context'));
    await expect(bridge.remember(view())).resolves.toBeUndefined();
  });
});

describe('private download and local erasure bridge', () => {
  it('keeps the private export out of model context and handles download cancellation', async () => {
    vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
    const { accountData } = await import('../fixtures');
    sdk.getHostCapabilities.mockReturnValue({ downloadFile: {} });
    sdk.callServerTool.mockResolvedValue({
      structuredContent: { filename: 'ai-ireland-data.json' },
      _meta: { 'ai-ireland/export': accountData() },
    });
    sdk.downloadFile.mockResolvedValue({});
    const bridge = createBridge();
    await bridge.download?.();
    expect(sdk.downloadFile).toHaveBeenCalledWith({
      contents: [
        {
          type: 'resource',
          resource: {
            uri: 'file:///ai-ireland-data.json',
            mimeType: 'application/json',
            text: JSON.stringify(
              (await import('@ai-ireland/contracts')).accountExportSchema.parse(accountData()),
              null,
              2,
            ),
          },
        },
      ],
    });
    expect(sdk.updateModelContext).not.toHaveBeenCalled();
    expect(sdk.sendMessage).not.toHaveBeenCalled();
    sdk.downloadFile.mockResolvedValue({ isError: true });
    await expect(bridge.download?.()).rejects.toThrow('cancelled');
    sdk.callServerTool.mockResolvedValue({ isError: true });
    await expect(bridge.download?.()).rejects.toThrow('unavailable');
    sdk.getHostCapabilities.mockReturnValue(undefined);
    await expect(bridge.download?.()).rejects.toThrow('browser');
    await bridge.clear?.();
  });
  it('clears saved widget state and supersedes an in-flight context update', async () => {
    vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
    let release: (() => void) | undefined;
    sdk.getHostCapabilities.mockReturnValue({ updateModelContext: {} });
    sdk.updateModelContext.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    const setWidgetState = vi.fn();
    window.openai = { setWidgetState };
    const bridge = createBridge();
    const inFlight = bridge.remember(view());
    await bridge.clear?.();
    release?.();
    await inFlight;
    expect(setWidgetState).toHaveBeenLastCalledWith(null);
    expect(sdk.updateModelContext).toHaveBeenLastCalledWith({
      structuredContent: { status: 'account_deleted' },
    });
    await bridge.clear?.();
    expect(sdk.updateModelContext).toHaveBeenCalledTimes(3);
    vi.spyOn(window, 'parent', 'get').mockReturnValue(window);
    const preview = createBridge();
    await preview.clear?.();
    await expect(preview.download?.()).rejects.toThrow('browser');
  });
});

it('validates private preferences and distinguishes auth challenges from ordinary tool failures', async () => {
  vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
  const bridge = createBridge();
  expect(bridge.preferences?.()).toEqual({ preferredTrack: 'ask', includeConfidence: true });
  const listener = vi.fn();
  bridge.subscribe(listener);
  sdk.listeners.get('toolresult')?.({
    structuredContent: { view: { screen: 'welcome' } },
    _meta: { 'ai-ireland/preferences': { preferredTrack: 'company', includeConfidence: false } },
  });
  expect(bridge.preferences?.()).toEqual({ preferredTrack: 'company', includeConfidence: false });
  sdk.listeners.get('toolresult')?.({
    _meta: { 'ai-ireland/preferences': { preferredTrack: 'invented', includeConfidence: false } },
  });
  expect(bridge.preferences?.().preferredTrack).toBe('company');
  sdk.callServerTool.mockResolvedValue({
    structuredContent: {},
    _meta: { 'ai-ireland/preferences': { preferredTrack: 'personal', includeConfidence: true } },
  });
  await bridge.call('get_assessment', { track: 'personal' });
  expect(bridge.preferences?.().preferredTrack).toBe('personal');
  sdk.callServerTool.mockResolvedValue({
    isError: true,
    _meta: { 'mcp/www_authenticate': ['Bearer scope="assessments:write"'] },
  });
  await expect(bridge.call('save_assessment', {})).rejects.toBeInstanceOf(
    (await import('../../apps/ui/src/bridge')).AccountConnectionError,
  );
  expect(bridge.canDownload?.()).toBe(false);
  sdk.getHostCapabilities.mockReturnValue({ downloadFile: {} });
  expect(bridge.canDownload?.()).toBe(true);
  await bridge.clear?.();
  expect(bridge.preferences?.()).toEqual({ preferredTrack: 'ask', includeConfidence: true });
});
