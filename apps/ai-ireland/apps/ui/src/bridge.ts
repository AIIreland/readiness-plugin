import { createAppConnection } from '@kimba-ai/mcp-app-connection';
import { GuestSession } from './guest-session';
import type {
  AppView,
  MetricEvent,
  Preferences,
  ToolCaller,
  View,
  SavedAssessment,
} from '@ai-ireland/contracts';
import {
  accountExportSchema,
  guestDataSchema,
  GUEST_META_KEY,
  CLIENT_META_KEY,
  DEFAULT_PREFERENCES,
  parseToolOutput,
  PREFERENCES_META_KEY,
  toolContracts,
} from '@ai-ireland/contracts';
import { App, applyDocumentTheme, applyHostStyleVariables } from '@modelcontextprotocol/ext-apps';
import { z } from 'zod';
import { browserTransport } from './bridge-browser';
import { AccountConnectionError } from './bridge-errors';
import { PreferenceStore } from './bridge-preferences';
import { Recovery } from './bridge-recovery';
import {
  applyClientEnvironment,
  applyClientPolicy,
  collectClientEnvironment,
} from './client-context';
import { ContextSync } from './context-sync';
import { retryableRead, retryTransient } from './bridge-retry';

export { AccountConnectionError } from './bridge-errors';

export interface Bridge {
  embedded: boolean;
  accountSaved?: () => boolean;
  guestKey?: () => string;
  restoreGuestKey?: (key: string) => void;
  guestData?: () => Promise<{ assessments: SavedAssessment[] }>;
  deleteGuestData?: () => Promise<void>;
  preferences?: () => Preferences;
  subscribePreferences?: (listener: (preferences: Preferences) => void) => () => void;
  canDownload?: () => boolean;
  download?: () => Promise<void>;
  clear?: () => Promise<void>;
  event?: (event: MetricEvent) => Promise<void>;
  call: ToolCaller;
  message: (text: string) => Promise<void>;
  remember: (view: View) => Promise<void>;
  subscribe: (listener: (view: AppView) => void) => () => void;
  connect: () => Promise<void>;
  dispose?: () => Promise<void>;
}
declare global {
  interface Window {
    openai?: {
      widgetState?: unknown;
      setWidgetState?: (state: { view?: View; guestKey?: string } | null) => void;
      userAgent?: unknown;
      locale?: unknown;
      safeArea?: unknown;
    };
  }
}
export function createBridge(): Bridge {
  const embedded = window.parent !== window;
  const preferences = new PreferenceStore();
  const guest = new GuestSession(embedded);
  const recovery = new Recovery();
  const listeners = new Set<(view: AppView) => void>();
  let connection: Promise<void> | undefined;
  let disposed = false;
  let linked = false;
  const lifetime = new AbortController();
  const app = new App(
    { name: 'AI readiness', version: '0.1.0' },
    { availableDisplayModes: ['inline'] },
    { autoResize: true },
  );
  const startup = createAppConnection(app);
  const contextSync = new ContextSync((value) =>
    app.updateModelContext({ structuredContent: value }),
  );
  const browserCall = browserTransport(
    clientMetadata,
    () => guest.key(),
    (value) => {
      linked = value;
    },
    lifetime.signal,
  );
  function clientMetadata() {
    const environment = collectClientEnvironment(
      app.getHostContext(),
      app.getHostVersion(),
      app.getHostCapabilities(),
    );
    applyClientEnvironment(environment);
    return { [CLIENT_META_KEY]: environment };
  }
  const onResult: Parameters<typeof app.addEventListener<'toolresult'>>[1] = (params) => {
    if (disposed) return;
    const next = recovery.receive(params.structuredContent);
    if (next.ignoreMetadata) return;
    applyClientPolicy(params._meta?.[CLIENT_META_KEY]);
    preferences.apply(params._meta?.[PREFERENCES_META_KEY]);
    if (next.view) for (const listener of listeners) listener(next.view);
  };
  app.addEventListener('toolresult', onResult);
  const onContext: Parameters<typeof app.addEventListener<'hostcontextchanged'>>[1] = (context) => {
    if (disposed) return;
    if (context.theme !== undefined) applyDocumentTheme(context.theme);
    if (context.styles?.variables) applyHostStyleVariables(context.styles.variables);
    clientMetadata();
  };
  app.addEventListener('hostcontextchanged', onContext);
  return {
    embedded,
    accountSaved: () => linked,
    guestKey: () => guest.key(),
    restoreGuestKey: (key) => {
      guest.restore(key);
    },
    async guestData() {
      if (!embedded) return guestDataSchema.parse(await guestBrowser('export', {}));
      await ensureConnected();
      const result = await app.callServerTool({
        name: 'export_guest_assessments',
        arguments: {},
        _meta: { [GUEST_META_KEY]: guest.key() },
      });
      if (result.isError === true) throw new Error('Guest export unavailable');
      return guestDataSchema.parse(result._meta?.['ai-ireland/guest-data']);
    },
    async deleteGuestData() {
      if (embedded) {
        await ensureConnected();
        const result = await app.callServerTool({
          name: 'delete_guest_assessments',
          arguments: { confirmation: 'delete' },
          _meta: { [GUEST_META_KEY]: guest.key() },
        });
        if (result.isError === true) throw new Error('Guest deletion unavailable');
        toolContracts.delete_guest_assessments.output.parse(result.structuredContent);
      } else
        toolContracts.delete_guest_assessments.output.parse(
          await guestBrowser('delete', { confirmation: 'delete' }),
        );
      guest.rotate();
      guest.forgetView();
      recovery.clear();
    },
    preferences: () => preferences.current(),
    subscribePreferences: (listener) => preferences.subscribe(listener),
    canDownload: () => embedded && !!app.getHostCapabilities()?.downloadFile,
    async download() {
      await ensureConnected();
      if (!embedded || !app.getHostCapabilities()?.downloadFile)
        throw new Error('Use Download in browser instead.');
      const result = await app.callServerTool({
        name: 'export_account_data',
        arguments: {},
        _meta: clientMetadata(),
      });
      if (result.isError === true) throw new Error('Account export unavailable');
      const data = accountExportSchema.parse(result._meta?.['ai-ireland/export']);
      const downloaded = await app.downloadFile({
        contents: [
          {
            type: 'resource',
            resource: {
              uri: 'file:///ai-ireland-data.json',
              mimeType: 'application/json',
              text: JSON.stringify(data, null, 2),
            },
          },
        ],
      });
      if (downloaded.isError === true) throw new Error('Download was cancelled or unavailable');
    },
    async clear() {
      preferences.apply(DEFAULT_PREFERENCES);
      linked = false;
      recovery.clear();
      if (!embedded) return;
      guest.forgetView();
      if (app.getHostCapabilities()?.updateModelContext) {
        await contextSync.enqueue({ status: 'account_deleted' });
      }
    },
    async event(event) {
      if (embedded) {
        await ensureConnected();
        await app.callServerTool({
          name: 'record_event',
          arguments: event,
          _meta: clientMetadata(),
        });
        return;
      }
      await fetch('/public/tools/record_event', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AI-Ireland-Client': JSON.stringify(clientMetadata()[CLIENT_META_KEY]),
        },
        body: JSON.stringify(event),
      });
    },
    async call(name, args) {
      toolContracts[name].input.parse(args);
      await ensureConnected();
      const execute = async () => {
        if (embedded) {
          const result = await app.callServerTool(
            {
              name,
              arguments: args,
              _meta: {
                ...clientMetadata(),
                ...(name === 'save_assessment' ? { [GUEST_META_KEY]: guest.key() } : {}),
              },
            },
            ...(retryableRead(name) ? [{ timeout: 10000, signal: lifetime.signal }] : []),
          );
          applyClientPolicy(result._meta?.[CLIENT_META_KEY]);
          preferences.apply(result._meta?.[PREFERENCES_META_KEY]);
          if (result.isError === true) {
            if (
              z.array(z.string()).min(1).safeParse(result._meta?.['mcp/www_authenticate']).success
            )
              throw new AccountConnectionError('Connect your AI Ireland account to continue.');
            throw new Error('This action could not be completed. Please try again.');
          }
          if (name === 'save_assessment')
            linked = result._meta?.['ai-ireland/account-saved'] === true;
          return parseToolOutput(name, result.structuredContent);
        }
        return await browserCall(name, args);
      };
      return retryableRead(name) ? await retryTransient(execute, lifetime.signal) : await execute();
    },
    async message(text) {
      if (!embedded) return;
      await ensureConnected();
      await app.sendMessage({ role: 'user', content: [{ type: 'text', text }] });
    },
    async remember(view) {
      if (!embedded) return;
      recovery.remember();
      guest.remember(view);
      if (app.getHostCapabilities()?.updateModelContext) {
        await contextSync.enqueue({ assessment: view.assessment, result: view.result });
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    connect: ensureConnected,
    async dispose() {
      if (disposed) return;
      disposed = true;
      lifetime.abort();
      listeners.clear();
      preferences.dispose();
      contextSync.dispose();
      recovery.clear();
      app.removeEventListener('toolresult', onResult);
      app.removeEventListener('hostcontextchanged', onContext);
      await startup.dispose();
    },
  };
  async function ensureConnected(): Promise<void> {
    assertActive();
    if (!embedded) return;
    connection ??= connect();
    await connection;
    assertActive();
  }
  function assertActive(): void {
    if (disposed) throw new Error('Bridge has been disposed.');
  }
  async function guestBrowser(action: string, body: Record<string, unknown>): Promise<unknown> {
    const response = await fetch(`/guest/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-AI-Ireland-Guest-Key': guest.key() },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error('Guest data unavailable');
    return await response.json();
  }
  async function connect(): Promise<void> {
    recovery.capture(window.openai?.widgetState);
    try {
      await startup.ready();
    } catch (error) {
      if (disposed) return;
      throw error;
    }
    if (disposed) return;
    clientMetadata();
    const context = app.getHostContext();
    if (context?.theme !== undefined) applyDocumentTheme(context.theme);
    if (context?.styles?.variables) applyHostStyleVariables(context.styles.variables);
    const recovered = recovery.connected();
    if (recovered) for (const listener of listeners) listener(recovered);
  }
}
