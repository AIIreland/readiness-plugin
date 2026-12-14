import { createMcpServer } from '@ai-ireland/adapters';
import type { Principal } from '@ai-ireland/application';
import { createMcpHandler } from '@modelcontextprotocol/server';
import type { Env } from './environment';
import { recordClientMetric, recordMetric } from './metrics';
import { services, guestServices } from './services';
import { widgetHtml } from './ui.generated';
export function mcp(request: Request, env: Env, principal: Principal | null): Promise<Response> {
  const handler = createMcpHandler(() =>
    createMcpServer({
      html: widgetHtml,
      nativeStateSecret: env.SESSION_SECRET,
      origin: env.PUBLIC_ORIGIN,
      uiOrigin: env.UI_ORIGIN,
      principal,
      assessments: services(env),
      guests: guestServices(env),
      recordClient: (report) => {
        recordClientMetric(env, report);
      },
      recordEvent: (event) => {
        recordMetric(env, event);
      },
    }),
  );
  return handler.fetch(request);
}
