import { App, applyDocumentTheme, applyHostStyleVariables } from '@modelcontextprotocol/ext-apps';
import { z } from 'zod';
import {
  applyClientEnvironment,
  applyClientPolicy,
  collectClientEnvironment,
} from './client-context';
import {
  CLIENT_META_KEY,
  PREFERENCES_META_KEY,
  DEFAULT_PREFERENCES,
  preferencesSchema,
  renderedViewSchema,
  viewSchema,
  accountExportSchema,
} from '@ai-ireland/contracts';
import type { AppView, MetricEvent, Preferences, View } from '@ai-ireland/contracts';

export class AccountConnectionError extends Error {}

export interface Bridge {
  embedded: boolean;
  preferences?: () => Preferences;
  canDownload?: () => boolean;
  download?: () => Promise<void>;
  clear?: () => Promise<void>;
  event?: (event: MetricEvent) => Promise<void>;
  call: (name: string, args: Record<string, unknown>) => Promise<unknown>;
  message: (text: string) => Promise<void>;
  remember: (view: View) => Promise<void>;
  subscribe: (listener: (view: AppView) => void) => () => void;
  connect: () => Promise<void>;
}
const stateSchema = z.object({ view: viewSchema }).nullable();
const toolViewSchema = z.union([renderedViewSchema, viewSchema]);
declare global {
  interface Window {
    openai?: {
      widgetState?: unknown;
      setWidgetState?: (state: { view: View } | null) => void;
      userAgent?: unknown;
      locale?: unknown;
      safeArea?: unknown;
    };
  }
}
export function createBridge(): Bridge {
  const embedded = window.parent !== window;
  let preferences = DEFAULT_PREFERENCES;
  function applyPreferences(value: unknown) {
    const parsed = preferencesSchema.safeParse(value);
    if (parsed.success) preferences = parsed.data;
  }
  const listeners = new Set<(view: AppView) => void>();
  const app = new App(
    { name: 'AI readiness', version: '0.1.0' },
    { availableDisplayModes: ['inline'] },
    { autoResize: true },
  );
  let pendingContext: Record<string, unknown> | undefined;
  let syncingContext = false;
  async function flushContext() {
    syncingContext = true;
    try {
      while (pendingContext) {
        const next = pendingContext;
        pendingContext = undefined;
        await app
          .updateModelContext({
            structuredContent: next,
          })
          .catch(() => undefined);
      }
    } finally {
      syncingContext = false;
    }
  }
  function clientMetadata() {
    const environment = collectClientEnvironment(
      app.getHostContext(),
      app.getHostVersion(),
      app.getHostCapabilities(),
    );
    applyClientEnvironment(environment);
    return { [CLIENT_META_KEY]: environment };
  }
  app.addEventListener('toolresult', (params) => {
    applyClientPolicy(params._meta?.[CLIENT_META_KEY]);
    applyPreferences(params._meta?.[PREFERENCES_META_KEY]);
    const result = toolViewSchema.safeParse(params.structuredContent);
    if (result.success)
      for (const listener of listeners)
        listener('view' in result.data ? result.data.view : result.data);
  });
  app.addEventListener('hostcontextchanged', (context) => {
    if (context.theme) applyDocumentTheme(context.theme);
    if (context.styles?.variables) applyHostStyleVariables(context.styles.variables);
    clientMetadata();
  });
  return {
    embedded,
    preferences: () => preferences,
    canDownload: () => embedded && !!app.getHostCapabilities()?.downloadFile,
    async download() {
      if (!embedded || !app.getHostCapabilities()?.downloadFile)
        throw new Error('Use Download in browser instead.');
      const result = await app.callServerTool({
        name: 'export_account_data',
        arguments: {},
        _meta: clientMetadata(),
      });
      if (result.isError) throw new Error('Account export unavailable');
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
      if (downloaded.isError) throw new Error('Download was cancelled or unavailable');
    },
    async clear() {
      preferences = DEFAULT_PREFERENCES;
      if (!embedded) return;
      window.openai?.setWidgetState?.(null);
      if (app.getHostCapabilities()?.updateModelContext) {
        pendingContext = { status: 'account_deleted' };
        if (!syncingContext) await flushContext();
      }
    },
    async event(event) {
      if (embedded) {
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
      if (embedded) {
        const result = await app.callServerTool({ name, arguments: args, _meta: clientMetadata() });
        applyClientPolicy(result._meta?.[CLIENT_META_KEY]);
        applyPreferences(result._meta?.[PREFERENCES_META_KEY]);
        if (result.isError) {
          if (result._meta?.['mcp/www_authenticate'])
            throw new AccountConnectionError('Connect your AI Ireland account to continue.');
          throw new Error('This action could not be completed. Please try again.');
        }
        return result.structuredContent;
      }
      const response = await fetch(`/public/tools/${name}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AI-Ireland-Client': JSON.stringify(clientMetadata()[CLIENT_META_KEY]),
        },
        body: JSON.stringify(args),
      });
      if (response.status === 401 || response.status === 403)
        throw new AccountConnectionError('Sign in to continue.');
      if (!response.ok) throw new Error('This action could not be completed. Please try again.');
      const value: unknown = await response.json();
      return value;
    },
    async message(text) {
      if (!embedded) return;
      await app.sendMessage({ role: 'user', content: [{ type: 'text', text }] });
    },
    async remember(view) {
      if (!embedded) return;
      window.openai?.setWidgetState?.({ view });
      if (app.getHostCapabilities()?.updateModelContext) {
        pendingContext = { assessment: view.assessment, result: view.result };
        if (!syncingContext) await flushContext();
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async connect() {
      if (!embedded) return;
      await app.connect();
      clientMetadata();
      const context = app.getHostContext();
      if (context?.theme) applyDocumentTheme(context.theme);
      if (context?.styles?.variables) applyHostStyleVariables(context.styles.variables);
      const saved = stateSchema.safeParse(window.openai?.widgetState);
      if (saved.success && saved.data) for (const listener of listeners) listener(saved.data.view);
    },
  };
}
