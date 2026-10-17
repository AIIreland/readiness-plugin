import { z } from 'zod';

export const CLIENT_META_KEY = 'ai-ireland/client';
export const CLIENT_BUILD = '2026-10-17-client-context-1';
const label = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[\w .:/;(),+-]+$/);
const dimension = z.number().min(0).max(16384);
const modes = z.enum(['inline', 'fullscreen', 'pip']);
const capabilities = z.strictObject({
  serverTools: z.boolean(),
  serverResources: z.boolean(),
  updateModelContext: z.boolean(),
  message: z.boolean(),
  openLinks: z.boolean(),
  downloadFile: z.boolean(),
});
export const clientEnvironmentSchema = z.strictObject({
  build: label.optional(),
  hostName: label.optional(),
  hostVersion: label.optional(),
  mcpClientName: label.optional(),
  mcpClientVersion: label.optional(),
  hostUserAgent: z
    .string()
    .trim()
    .min(1)
    .max(512)
    .regex(/^[\w .:/;(),+-]+$/)
    .optional(),
  userAgent: z
    .string()
    .trim()
    .min(1)
    .max(512)
    .regex(/^[\w .:/;(),+-]+$/)
    .optional(),
  protocolVersion: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  platform: z.enum(['web', 'desktop', 'mobile']).optional(),
  locale: z
    .string()
    .max(64)
    .regex(/^[a-z]{2,8}(?:-[a-z0-9]{1,8})*$/i)
    .optional(),
  timeZone: z
    .string()
    .max(64)
    .regex(/^[a-z_+\-/0-9]+$/i)
    .optional(),
  displayMode: modes.optional(),
  availableDisplayModes: z.array(modes).max(3).optional(),
  viewport: z.strictObject({ width: dimension, height: dimension }).optional(),
  container: z
    .strictObject({
      width: dimension.optional(),
      height: dimension.optional(),
      maxWidth: dimension.optional(),
      maxHeight: dimension.optional(),
    })
    .optional(),
  safeAreaInsets: z
    .strictObject({ top: dimension, right: dimension, bottom: dimension, left: dimension })
    .optional(),
  touch: z.boolean().optional(),
  hover: z.boolean().optional(),
  reducedMotion: z.boolean().optional(),
  colorScheme: z.enum(['light', 'dark']).optional(),
  capabilities: capabilities.optional(),
});
export type ClientEnvironment = z.infer<typeof clientEnvironmentSchema>;

// A malformed optional hint must not discard other valid fields or break a tool.
// Enumerating the contract also strips all unknown identity/location fields.
export function readClientEnvironment(value: unknown): ClientEnvironment {
  const source = z.record(z.string(), z.unknown()).safeParse(value);
  if (!source.success) return {};
  const accepted: Record<string, unknown> = {};
  for (const [key, schema] of Object.entries(clientEnvironmentSchema.shape)) {
    const field = schema.safeParse(source.data[key]);
    if (field.success && field.data !== undefined) accepted[key] = field.data;
  }
  // postMessage preserves undefined object properties; JSON transports omit them.
  // Hosts can supply e.g. { maxWidth: 768, maxHeight: undefined }. Canonicalize
  // nested optional fields before sending the same hints through either transport.
  const json: unknown = JSON.parse(JSON.stringify(accepted));
  return clientEnvironmentSchema.parse(json);
}

export const clientPolicySchema = z.strictObject({
  layout: z.enum(['compact', 'regular']),
  motion: z.enum(['reduced', 'standard', 'unknown']),
  input: z.enum(['touch', 'pointer', 'mixed', 'unknown']),
  platform: z.enum(['web', 'desktop', 'mobile', 'unknown']),
  locale: clientEnvironmentSchema.shape.locale,
});
export type ClientPolicy = z.infer<typeof clientPolicySchema>;
export interface ClientReport {
  environment: ClientEnvironment;
  policy: ClientPolicy;
}
