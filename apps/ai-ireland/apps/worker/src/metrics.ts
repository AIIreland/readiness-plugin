import { describeClient } from '@ai-ireland/adapters';
import type { ClientReport, MetricEvent } from '@ai-ireland/contracts';
import { CLIENT_BUILD } from '@ai-ireland/contracts';
import type { Env } from './environment';
export function recordMetric(env: Env, event: MetricEvent): void {
  env.METRICS?.writeDataPoint({
    blobs: [event.event, event.track, event.dimension ?? '', event.duration ?? ''],
    doubles: [event.confidenceDelta ?? 0, event.useful === true ? 1 : 0],
  });
}
export function recordClientMetric(env: Env, report: ClientReport): void {
  env.METRICS?.writeDataPoint({
    blobs: [
      'client_context',
      report.policy.platform,
      report.policy.layout,
      report.policy.input,
      report.policy.motion,
      report.environment.displayMode ?? 'unknown',
      report.environment.build === CLIENT_BUILD ? 'current' : 'other_or_unknown',
    ],
    doubles: [
      Number(report.environment.capabilities?.serverTools === true),
      Number(report.environment.capabilities?.updateModelContext === true),
      Number(report.environment.capabilities?.message === true),
      Number(report.environment.availableDisplayModes?.includes('fullscreen') === true),
    ],
  });
}
export function publicClient(request: Request, env: Env): void {
  const header = request.headers.get('X-AI-Ireland-Client');
  if (!(typeof header === 'string' && header !== '') || header.length > 4096) return;
  try {
    const value: unknown = JSON.parse(header);
    recordClientMetric(env, describeClient(value));
  } catch {
    // Missing, malformed or unavailable diagnostics cannot block guest tools.
  }
}
