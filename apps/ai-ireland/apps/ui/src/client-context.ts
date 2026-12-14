import { z } from 'zod';
import { CLIENT_BUILD, clientPolicySchema, readClientEnvironment } from '@ai-ireland/contracts';
import type { ClientEnvironment } from '@ai-ireland/contracts';

function record(value: unknown): Record<string, unknown> {
  const parsed = z.record(z.string(), z.unknown()).safeParse(value);
  return parsed.success ? parsed.data : {};
}

export function collectClientEnvironment(
  hostContext: unknown,
  hostInfo: unknown,
  hostCapabilities: unknown,
): ClientEnvironment {
  const host = record(hostContext);
  const info = record(hostInfo);
  const capabilities = record(hostCapabilities);
  const device = record(host.deviceCapabilities);
  const media = (query: string) =>
    typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : undefined;
  return readClientEnvironment({
    ...host,
    build: CLIENT_BUILD,
    hostName: info.name,
    hostVersion: info.version,
    userAgent: host.userAgent ?? window.openai?.userAgent ?? navigator.userAgent,
    locale: host.locale ?? window.openai?.locale ?? navigator.language,
    timeZone: host.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    container: host.containerDimensions,
    safeAreaInsets: host.safeAreaInsets ?? window.openai?.safeArea,
    colorScheme: host.theme,
    touch: device.touch ?? navigator.maxTouchPoints > 0,
    hover: device.hover ?? media('(hover: hover)'),
    reducedMotion: media('(prefers-reduced-motion: reduce)'),
    capabilities: {
      serverTools: capabilities.serverTools !== undefined,
      serverResources: capabilities.serverResources !== undefined,
      updateModelContext: capabilities.updateModelContext !== undefined,
      message: capabilities.message !== undefined,
      openLinks: capabilities.openLinks !== undefined,
      downloadFile: capabilities.downloadFile !== undefined,
    },
  });
}

export function applyClientEnvironment(environment: ClientEnvironment): void {
  const root = document.documentElement;
  root.lang =
    environment.locale?.toLowerCase().startsWith('en') === true ? environment.locale : 'en';
  for (const side of ['top', 'right', 'bottom', 'left'] as const) {
    root.style.setProperty(
      `--host-safe-area-${side}`,
      `${String(environment.safeAreaInsets?.[side] ?? 0)}px`,
    );
  }
}

export function applyClientPolicy(value: unknown): void {
  const parsed = clientPolicySchema.safeParse(value);
  if (!parsed.success) return;
  const root = document.documentElement;
  root.dataset.clientLayout = parsed.data.layout;
  root.dataset.clientInput = parsed.data.input;
  root.lang =
    parsed.data.locale?.toLowerCase().startsWith('en') === true ? parsed.data.locale : 'en';
}
