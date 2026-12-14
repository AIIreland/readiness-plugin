// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { AssessmentApp } from '../../apps/ui/src/assessment';
import { mockDeep } from 'vitest-mock-extended';
import { createBridge } from '../../apps/ui/src/bridge';
import { evaluate, questionnaire } from '@ai-ireland/domain';
import {
  CLIENT_BUILD,
  clientEnvironmentSchema,
  personalizationSchema,
} from '@ai-ireland/contracts';
import { assessment, id, saved } from '../fixtures';
import { z } from 'zod';
const sdk = vi.hoisted(() => ({
  listeners: new Map<string, (data: unknown) => void>(),
  downloadFile: vi.fn(),
  callServerTool: vi.fn(),
  sendMessage: vi.fn(),
  updateModelContext: vi.fn(),
  connect: vi.fn(),
  close: vi.fn(),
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
    close = sdk.close;
    removeEventListener(name: string) {
      sdk.listeners.delete(name);
    }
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
  it.each(['before', 'after'] as const)(
    'preserves recovered answers when the initial tool result arrives %s connect resolves',
    async (timing) => {
      vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
      const bridge = createBridge();
      const listener = vi.fn();
      bridge.subscribe(listener);
      const recovered = {
        ...view(),
        assessment: assessment({ answers: { use: '2', prompting: '3', checking: '2' } }),
        result: null,
      };
      const original = {
        ...view(),
        assessment: assessment({ answers: { use: '2' } }),
        result: null,
      };
      window.openai = { widgetState: { view: recovered } };
      const replay = () =>
        sdk.listeners.get('toolresult')?.({ structuredContent: { view: original } });
      if (timing === 'before') sdk.connect.mockImplementationOnce(replay);
      await bridge.connect();
      if (timing === 'after') replay();
      expect(listener).toHaveBeenLastCalledWith(recovered);
      expect(listener).toHaveBeenCalledTimes(1);
      // Subsequent explicit host updates remain authoritative, including resets.
      sdk.listeners.get('toolresult')?.({ structuredContent: { view: original } });
      expect(listener).toHaveBeenLastCalledWith(original);
    },
  );
  it('keeps edits made before the delayed welcome replay and does not override account screens', async () => {
    vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
    const bridge = createBridge();
    const listener = vi.fn();
    bridge.subscribe(listener);
    window.openai = { widgetState: { view: view() } };
    await bridge.connect();
    const edited = { ...view(), assessment: assessment({ answers: { use: '3' } }), result: null };
    await bridge.remember(edited);
    sdk.listeners.get('toolresult')?.({ structuredContent: { view: { screen: 'welcome' } } });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenLastCalledWith(view());
    const second = createBridge();
    second.subscribe(listener);
    await second.connect();
    const history = { screen: 'history', assessments: [] };
    sdk.listeners.get('toolresult')?.({ structuredContent: { view: history } });
    expect(listener).toHaveBeenLastCalledWith(history);
  });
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
    const fetcher = vi.fn().mockResolvedValue(Response.json(questionnaire('personal')));
    vi.stubGlobal('fetch', fetcher);
    expect(await bridge.call('get_assessment', { track: 'personal' })).toEqual(
      questionnaire('personal'),
    );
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
      await expect(
        bridge.call('save_assessment', {
          assessment: assessment(),
          consent: true,
          idempotencyKey: id,
        }),
      ).rejects.toThrow('Sign in');
      expect(fetcher).toHaveBeenLastCalledWith(
        '/account/save',
        expect.objectContaining({ method: 'POST' }),
      );
    }
    fetcher.mockResolvedValue(new Response('bad', { status: 500 }));
    await expect(bridge.call('get_assessment', { track: 'personal' })).rejects.toThrow('try again');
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
    expect(listener).toHaveBeenCalledTimes(1);
    sdk.listeners.get('toolresult')?.({
      structuredContent: { view: { screen: 'history', assessments: [] } },
    });
    expect(listener).toHaveBeenLastCalledWith({ screen: 'history', assessments: [] });
    sdk.listeners.get('hostcontextchanged')?.({ theme: 'light', styles: { variables: {} } });
    sdk.listeners.get('hostcontextchanged')?.({});
    expect(sdk.theme).toHaveBeenCalledWith('light');
    unsubscribe();
    sdk.listeners.get('toolresult')?.({ structuredContent: view() });
    expect(listener).toHaveBeenCalledTimes(2);
    sdk.callServerTool.mockResolvedValue({ structuredContent: evaluate(assessment()) });
    expect(await bridge.call('evaluate_assessment', { assessment: assessment() })).toEqual(
      evaluate(assessment()),
    );
    const forwarded = z
      .tuple([
        z.object({ _meta: z.object({ 'ai-ireland/client': clientEnvironmentSchema }) }),
        z.object({ timeout: z.literal(10000), signal: z.instanceof(AbortSignal) }),
      ])
      .parse(sdk.callServerTool.mock.calls.at(-1));
    expect(forwarded[0]._meta['ai-ireland/client']).toMatchObject({
      build: CLIENT_BUILD,
      colorScheme: 'dark',
    });
    sdk.callServerTool.mockResolvedValue({ isError: true });
    await expect(
      bridge.call('save_assessment', {
        assessment: assessment(),
        consent: true,
        idempotencyKey: id,
      }),
    ).rejects.toThrow('try again');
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
    expect(window.openai.setWidgetState).toHaveBeenCalledWith(
      expect.objectContaining({ view: view() }),
    );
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
    await createBridge().connect();
    window.openai = { widgetState: { bad: true } };
    await createBridge().connect();
    sdk.getHostContext.mockReturnValue({ styles: {} });
    await createBridge().connect();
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
    structuredContent: questionnaire('personal'),
    _meta: { 'ai-ireland/preferences': { preferredTrack: 'personal', includeConfidence: true } },
  });
  await bridge.call('get_assessment', { track: 'personal' });
  expect(bridge.preferences?.().preferredTrack).toBe('personal');
  sdk.callServerTool.mockResolvedValue({
    isError: true,
    _meta: { 'mcp/www_authenticate': ['Bearer scope="assessments:write"'] },
  });
  await expect(
    bridge.call('save_assessment', { assessment: assessment(), consent: true, idempotencyKey: id }),
  ).rejects.toBeInstanceOf((await import('../../apps/ui/src/bridge')).AccountConnectionError);
  expect(bridge.canDownload?.()).toBe(false);
  sdk.getHostCapabilities.mockReturnValue({ downloadFile: {} });
  expect(bridge.canDownload?.()).toBe(true);
  await bridge.clear?.();
  expect(bridge.preferences?.()).toEqual({ preferredTrack: 'ask', includeConfidence: true });
});

it('keeps a pending evaluation active when the initial host replay arrives', async () => {
  vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
  const original = assessment({ confidenceAfter: 3 });
  window.openai = {
    widgetState: {
      view: { assessment: original, questionnaire: questionnaire('personal'), result: null },
    },
  };
  const bridge = createBridge();
  let release: (value: unknown) => void = () => undefined;
  const pending = new Promise<unknown>((resolve) => {
    release = resolve;
  });
  sdk.callServerTool.mockReturnValueOnce(pending);
  render(createElement(AssessmentApp, { bridge }));
  const button = await screen.findByRole('button', { name: 'See my action plan' });
  fireEvent.click(button);
  expect(button).toBeDisabled();
  const preferenceListener = vi.fn();
  const unsubscribePreferences = bridge.subscribePreferences?.(preferenceListener);
  const preferences = { preferredTrack: 'company', includeConfidence: false };
  act(() => {
    sdk.listeners.get('toolresult')?.({
      structuredContent: { view: { screen: 'welcome' } },
      _meta: { 'ai-ireland/preferences': preferences },
    });
  });
  expect(preferenceListener).toHaveBeenLastCalledWith(preferences);
  unsubscribePreferences?.();
  // Replaying the already restored draft must not invalidate the calculation.
  expect(button).toBeDisabled();
  await act(async () => {
    release({ structuredContent: evaluate(original) });
    await pending;
  });
  expect(screen.getByRole('heading', { name: 'Building' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'See my action plan' })).not.toBeInTheDocument();
});
it('keeps completed deletion authoritative when the initial host replay arrives', async () => {
  vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
  const original = view();
  const setWidgetState = vi.fn();
  window.openai = { widgetState: { view: original }, setWidgetState };
  const privacy = {
    screen: 'privacy',
    accountUrl: 'https://example.com/account',
    privacyUrl: 'https://example.com/privacy',
    supportUrl: 'https://example.com/support',
  };
  sdk.callServerTool
    .mockResolvedValueOnce({ structuredContent: { view: privacy, answers: [], sources: [] } })
    .mockResolvedValueOnce({ structuredContent: { status: 'complete' } });
  const bridge = createBridge();
  render(createElement(AssessmentApp, { bridge }));
  await screen.findByRole('heading', { name: 'Building' });
  fireEvent.click(screen.getByRole('button', { name: 'Privacy & my data' }));
  await screen.findByRole('heading', { name: 'Privacy & my data' });
  fireEvent.click(screen.getByText('Delete my account permanently', { selector: 'summary' }));
  const input = screen.getByLabelText('Type delete to confirm');
  fireEvent.change(input, { target: { value: 'delete' } });
  fireEvent.submit(input.closest('form') ?? input);
  await screen.findByRole('heading', { name: 'AI Ireland account data deleted' });
  expect(setWidgetState).toHaveBeenLastCalledWith(null);
  act(() => {
    sdk.listeners.get('toolresult')?.({
      structuredContent: { view: original },
      _meta: { 'ai-ireland/preferences': { preferredTrack: 'company', includeConfidence: false } },
    });
  });
  expect(bridge.preferences?.()).toEqual({ preferredTrack: 'ask', includeConfidence: true });
  expect(setWidgetState).toHaveBeenLastCalledWith(null);
  expect(screen.queryByRole('heading', { name: 'Building' })).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'AI Ireland account data deleted' })).toBeVisible();
});

it('suppresses initial account replay after erasure but accepts the next explicit host view', async () => {
  vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
  const bridge = createBridge();
  const listener = vi.fn();
  bridge.subscribe(listener);
  let release: () => void = () => undefined;
  sdk.connect.mockImplementationOnce(
    () =>
      new Promise<void>((resolve) => {
        release = resolve;
      }),
  );
  window.openai = { widgetState: { view: view() }, setWidgetState: vi.fn() };
  const connection = bridge.connect();
  await bridge.clear?.();
  release();
  await connection;
  expect(listener).not.toHaveBeenCalled();
  sdk.listeners.get('toolresult')?.({ structuredContent: { invalid: true } });
  sdk.listeners.get('toolresult')?.({
    structuredContent: { view: { screen: 'history', assessments: [] } },
  });
  expect(listener).not.toHaveBeenCalled();
  const next = { screen: 'welcome' };
  sdk.listeners.get('toolresult')?.({ structuredContent: { view: next } });
  expect(listener).toHaveBeenCalledExactlyOnceWith(next);
});

it('keeps new local progress when no widget recovery existed before the delayed replay', async () => {
  vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
  const bridge = createBridge();
  const listener = vi.fn();
  const preferences = vi.fn();
  const unsubscribePreferences = bridge.subscribePreferences?.(preferences);
  bridge.subscribe(listener);
  await bridge.connect();
  await bridge.remember(view());
  sdk.listeners.get('toolresult')?.({
    structuredContent: { view: { screen: 'welcome' } },
    _meta: { 'ai-ireland/preferences': { preferredTrack: 'personal', includeConfidence: false } },
  });
  expect(listener).not.toHaveBeenCalled();
  expect(preferences).toHaveBeenCalledTimes(1);
  unsubscribePreferences?.();
  sdk.callServerTool.mockResolvedValue({
    structuredContent: questionnaire('personal'),
    _meta: { 'ai-ireland/preferences': { preferredTrack: 'company', includeConfidence: true } },
  });
  await bridge.call('get_assessment', { track: 'company' });
  expect(preferences).toHaveBeenCalledTimes(1);
  expect(bridge.preferences?.().preferredTrack).toBe('company');
});

it('shares a single connection and disposes subscriptions during a pending handshake', async () => {
  vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
  let resolve: () => void = () => undefined;
  sdk.connect.mockImplementationOnce(
    () =>
      new Promise<void>((done) => {
        resolve = done;
      }),
  );
  const bridge = createBridge();
  const listener = vi.fn();
  bridge.subscribe(listener);
  const first = bridge.connect();
  const second = bridge.connect();
  await Promise.resolve();
  expect(sdk.connect).toHaveBeenCalledTimes(1);
  const resultListener = sdk.listeners.get('toolresult');
  const contextListener = sdk.listeners.get('hostcontextchanged');
  await bridge.dispose?.();
  await bridge.dispose?.();
  resultListener?.({ structuredContent: { view: view() } });
  contextListener?.({ theme: 'dark' });
  resolve();
  await Promise.all([
    expect(first).rejects.toThrow('disposed'),
    expect(second).rejects.toThrow('disposed'),
  ]);
  expect(listener).not.toHaveBeenCalled();
  expect(sdk.close).toHaveBeenCalledTimes(1);
  expect(sdk.listeners.size).toBe(0);
  await expect(bridge.connect()).rejects.toThrow('disposed');
});
it('does not replay recovery when connect is called again after local progress', async () => {
  vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
  const bridge = createBridge();
  const listener = vi.fn();
  bridge.subscribe(listener);
  await bridge.connect();
  await bridge.remember(view());
  await bridge.connect();
  expect(sdk.connect).toHaveBeenCalledTimes(1);
  expect(listener).not.toHaveBeenCalled();
  await bridge.dispose?.();
});

it.each([false, true])(
  'rejects malformed tool output on the embedded=%s transport',
  async (embedded) => {
    vi.spyOn(window, 'parent', 'get').mockReturnValue(embedded ? mockDeep<Window>() : window);
    sdk.callServerTool.mockResolvedValue({ structuredContent: { questions: [] } });
    const fetcher = vi.fn().mockResolvedValue(Response.json({ questions: [] }));
    vi.stubGlobal('fetch', fetcher);
    const bridge = createBridge();
    await expect(bridge.call('get_assessment', { track: 'personal' })).rejects.toThrow();
    if (embedded) expect(fetcher).not.toHaveBeenCalled();
    else expect(fetcher).toHaveBeenCalledTimes(1);
  },
);

it('manages guest data privately through browser endpoints and preserves failed deletion keys', async () => {
  vi.spyOn(window, 'parent', 'get').mockReturnValue(window);
  localStorage.clear();
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ assessments: [] })));
  vi.stubGlobal('fetch', fetcher);
  const bridge = createBridge();
  bridge.restoreGuestKey?.('a'.repeat(64));
  expect(await bridge.guestData?.()).toEqual({ assessments: [] });
  expect(fetcher).toHaveBeenLastCalledWith(
    '/guest/export',
    expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-AI-Ireland-Guest-Key': 'a'.repeat(64) },
    }),
  );
  fetcher.mockResolvedValueOnce(new Response('failure', { status: 503 }));
  await expect(bridge.deleteGuestData?.()).rejects.toThrow('unavailable');
  expect(bridge.guestKey?.()).toBe('a'.repeat(64));
  fetcher.mockResolvedValueOnce(new Response(JSON.stringify({ deleted: true })));
  await bridge.deleteGuestData?.();
  expect(bridge.guestKey?.()).not.toBe('a'.repeat(64));
  localStorage.clear();
});
it('keeps guest exports in private tool metadata and validates deletion receipts', async () => {
  vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
  const bridge = createBridge();
  bridge.restoreGuestKey?.('b'.repeat(64));
  sdk.callServerTool.mockResolvedValueOnce({
    _meta: { 'ai-ireland/guest-data': { assessments: [] } },
  });
  expect(await bridge.guestData?.()).toEqual({ assessments: [] });
  expect(sdk.callServerTool).toHaveBeenLastCalledWith({
    name: 'export_guest_assessments',
    arguments: {},
    _meta: { 'ai-ireland/guest-key': 'b'.repeat(64) },
  });
  sdk.callServerTool.mockResolvedValueOnce({ isError: true });
  await expect(bridge.guestData?.()).rejects.toThrow('unavailable');
  sdk.callServerTool.mockResolvedValueOnce({ isError: true });
  await expect(bridge.deleteGuestData?.()).rejects.toThrow('unavailable');
  sdk.callServerTool.mockResolvedValueOnce({ structuredContent: { deleted: true } });
  await bridge.deleteGuestData?.();
  expect(bridge.guestKey?.()).not.toBe('b'.repeat(64));
});

it('keeps server saves, deletion and model context working when optional host storage throws', async () => {
  vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
  sdk.getHostCapabilities.mockReturnValue({ updateModelContext: {} });
  window.openai = {
    setWidgetState: () => {
      throw new Error('Host recovery unavailable');
    },
  };
  const bridge = createBridge();
  await expect(bridge.remember(view())).resolves.toBeUndefined();
  expect(sdk.updateModelContext).toHaveBeenLastCalledWith({
    structuredContent: { assessment: view().assessment, result: view().result },
  });
  sdk.callServerTool.mockResolvedValueOnce({ structuredContent: saved() });
  await expect(
    bridge.call('save_assessment', {
      assessment: assessment(),
      idempotencyKey: id,
      consent: true,
    }),
  ).resolves.toEqual(saved());
  sdk.callServerTool.mockResolvedValueOnce({
    _meta: { 'ai-ireland/guest-data': { assessments: [] } },
  });
  await expect(bridge.guestData?.()).resolves.toEqual({ assessments: [] });
  const oldKey = bridge.guestKey?.();
  expect(oldKey).toMatch(/^[a-f0-9]{64}$/);
  sdk.callServerTool.mockResolvedValueOnce({ structuredContent: { deleted: true } });
  await expect(bridge.deleteGuestData?.()).resolves.toBeUndefined();
  expect(bridge.guestKey?.()).not.toBe(oldKey);
  await expect(bridge.clear?.()).resolves.toBeUndefined();
  expect(sdk.updateModelContext).toHaveBeenLastCalledWith({
    structuredContent: { status: 'account_deleted' },
  });
});

describe('automatic loading recovery', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sdk.connect.mockReset();
    sdk.close.mockReset();
    sdk.callServerTool.mockReset();
    vi.spyOn(window, 'parent', 'get').mockReturnValue(mockDeep<Window>());
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  it('waits for one shared retrying handshake before calling tools and preserves recovered answers', async () => {
    sdk.connect.mockRejectedValueOnce({ code: 'REQUEST_TIMEOUT' }).mockResolvedValue(undefined);
    sdk.callServerTool.mockResolvedValue({ structuredContent: questionnaire('personal') });
    window.openai = { widgetState: { view: view() } };
    const bridge = createBridge();
    const listener = vi.fn();
    bridge.subscribe(listener);
    const opening = bridge.connect();
    const questions = bridge.call('get_assessment', { track: 'personal' });
    await vi.advanceTimersByTimeAsync(499);
    expect(sdk.callServerTool).not.toHaveBeenCalled();
    expect(sdk.close).toHaveBeenCalledTimes(1);
    expect(sdk.connect).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await opening;
    expect(await questions).toEqual(questionnaire('personal'));
    expect(sdk.connect).toHaveBeenCalledTimes(2);
    expect(sdk.callServerTool).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledExactlyOnceWith(view());
    sdk.listeners.get('toolresult')?.({ structuredContent: { view: { screen: 'welcome' } } });
    expect(listener).toHaveBeenCalledTimes(1);
  });
  it('stops a permanently failing handshake after three attempts without sending tool calls', async () => {
    sdk.connect.mockRejectedValue({ code: 'REQUEST_TIMEOUT' });
    const bridge = createBridge();
    const connection = expect(bridge.connect()).rejects.toEqual({ code: 'REQUEST_TIMEOUT' });
    const call = expect(bridge.call('get_assessment', { track: 'personal' })).rejects.toEqual({
      code: 'REQUEST_TIMEOUT',
    });
    await vi.runAllTimersAsync();
    await Promise.all([connection, call]);
    expect(sdk.connect).toHaveBeenCalledTimes(3);
    expect(sdk.callServerTool).not.toHaveBeenCalled();
    await expect(bridge.connect()).rejects.toEqual({ code: 'REQUEST_TIMEOUT' });
    expect(sdk.connect).toHaveBeenCalledTimes(3);
  });
  it('cancels a scheduled reconnect on disposal', async () => {
    sdk.connect.mockRejectedValueOnce({ code: 'REQUEST_TIMEOUT' });
    const bridge = createBridge();
    const connection = expect(bridge.connect()).rejects.toThrow('disposed');
    await vi.advanceTimersByTimeAsync(1);
    await bridge.dispose?.();
    await connection;
    await vi.runAllTimersAsync();
    expect(sdk.connect).toHaveBeenCalledTimes(1);
    expect(sdk.listeners.size).toBe(0);
  });
  it('retries an interrupted question read without reconnecting or repeating a write', async () => {
    sdk.callServerTool
      .mockRejectedValueOnce({ code: -32603 })
      .mockResolvedValueOnce({ structuredContent: questionnaire('company') });
    const bridge = createBridge();
    const questions = bridge.call('get_assessment', { track: 'company' });
    await vi.runAllTimersAsync();
    expect(await questions).toEqual(questionnaire('company'));
    expect(sdk.connect).toHaveBeenCalledTimes(1);
    expect(sdk.callServerTool).toHaveBeenCalledTimes(2);
    sdk.callServerTool.mockRejectedValueOnce({ code: -32603 });
    await expect(
      bridge.call('save_assessment', {
        assessment: assessment(),
        consent: true,
        idempotencyKey: id,
      }),
    ).rejects.toEqual({ code: -32603 });
    await vi.runAllTimersAsync();
    expect(sdk.callServerTool).toHaveBeenCalledTimes(3);
    sdk.callServerTool.mockRejectedValueOnce({ code: 'REQUEST_TIMEOUT' });
    await expect(bridge.call('delete_account', { confirmation: 'delete' })).rejects.toEqual({
      code: 'REQUEST_TIMEOUT',
    });
    await vi.runAllTimersAsync();
    expect(sdk.callServerTool).toHaveBeenCalledTimes(4);
  });
  it('does not retry an OAuth challenge or a tool-level failure', async () => {
    const bridge = createBridge();
    sdk.callServerTool.mockResolvedValueOnce({
      isError: true,
      _meta: { 'mcp/www_authenticate': ['Bearer'] },
    });
    await expect(bridge.call('get_assessment', { track: 'personal' })).rejects.toThrow(
      'Connect your AI Ireland',
    );
    sdk.callServerTool.mockResolvedValueOnce({ isError: true });
    await expect(bridge.call('get_assessment', { track: 'personal' })).rejects.toThrow('try again');
    await vi.runAllTimersAsync();
    expect(sdk.callServerTool).toHaveBeenCalledTimes(2);
  });
});

describe('browser loading recovery', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  it.each(['network', 'timeout', 'server'])(
    'recovers a transient %s failure without changing the question request',
    async (failure) => {
      const fetcher = vi.fn();
      if (failure === 'server')
        fetcher.mockResolvedValueOnce(new Response('unavailable', { status: 503 }));
      else
        fetcher.mockRejectedValueOnce(
          failure === 'network'
            ? new TypeError('offline')
            : new DOMException('timeout', 'TimeoutError'),
        );
      fetcher.mockResolvedValue(Response.json(questionnaire('personal')));
      vi.stubGlobal('fetch', fetcher);
      const bridge = createBridge();
      const result = bridge.call('get_assessment', { track: 'personal' });
      await vi.runAllTimersAsync();
      expect(await result).toEqual(questionnaire('personal'));
      expect(fetcher).toHaveBeenCalledTimes(2);
      expect(fetcher.mock.calls[0]?.[0]).toBe(fetcher.mock.calls[1]?.[0]);
      const bodies = z
        .array(z.tuple([z.string(), z.object({ body: z.string() })]))
        .parse(fetcher.mock.calls);
      expect(bodies[0]?.[1].body).toBe(bodies[1]?.[1].body);
    },
  );
  it.each([400, 401, 403, 429, 503])(
    'does not retry HTTP %s when action or a server-directed delay is required',
    async (status) => {
      const fetcher = vi.fn().mockResolvedValue(
        new Response('unavailable', {
          status,
          headers: status === 503 ? { 'Retry-After': '60' } : {},
        }),
      );
      vi.stubGlobal('fetch', fetcher);
      await expect(createBridge().call('get_assessment', { track: 'personal' })).rejects.toThrow();
      expect(fetcher).toHaveBeenCalledTimes(1);
    },
  );
  it('does not retry browser saves or user cancellation', async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockRejectedValueOnce(new DOMException('cancelled', 'AbortError'));
    vi.stubGlobal('fetch', fetcher);
    const bridge = createBridge();
    await expect(
      bridge.call('save_assessment', {
        assessment: assessment(),
        consent: true,
        idempotencyKey: id,
      }),
    ).rejects.toThrow();
    await expect(bridge.call('get_assessment', { track: 'personal' })).rejects.toThrow('cancelled');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
