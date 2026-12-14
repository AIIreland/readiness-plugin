import type { OAuthHelpers } from '@cloudflare/workers-oauth-provider';
import type {
  AnalyticsEngineDataset,
  D1Database,
  KVNamespace,
  RateLimit,
} from '@cloudflare/workers-types';

export interface Env {
  ACCOUNT_CLEANUP: {
    getByName(owner: string): {
      fetch(url: string, init: { method: string; body: string }): Promise<{ ok: boolean }>;
    };
  };
  ASSETS?: { fetch(url: string, init: { method: string }): Promise<Response> } | undefined;
  METRICS?: AnalyticsEngineDataset;
  ASSESSMENT_RATE_LIMIT?: RateLimit | undefined;
  ACCOUNT_RATE_LIMIT?: RateLimit | undefined;
  DB: D1Database;
  OAUTH_KV: KVNamespace;
  OAUTH_PROVIDER: OAuthHelpers;
  OPENAI_DOMAIN_CHALLENGE: string;
  PUBLIC_ORIGIN: string;
  UI_ORIGIN: string;
  AUTH0_DOMAIN: string;
  AUTH0_CLIENT_ID: string;
  AUTH0_CLIENT_SECRET: string;
  SESSION_SECRET: string;
  SUPPORT_EMAIL: string;
  PUBLISHER_NAME?: string | undefined;
}
