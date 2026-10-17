import { z } from 'zod';
import { preferencesSchema } from './preferences';
import { savedSchema } from './records';
export const identityProfileSchema = z.object({
  user_id: z.string(),
  name: z.string().optional(),
  nickname: z.string().optional(),
  username: z.string().optional(),
  multifactor: z.array(z.string()).optional(),
  multifactor_last_modified: z.string().optional(),
  last_password_reset: z.string().optional(),
  given_name: z.string().optional(),
  family_name: z.string().optional(),
  email: z.string().optional(),
  email_verified: z.boolean().optional(),
  phone_number: z.string().optional(),
  phone_verified: z.boolean().optional(),
  picture: z.string().optional(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
  last_login: z.string().optional(),
  last_ip: z.string().optional(),
  logins_count: z.number().optional(),
  blocked: z.boolean().optional(),
  identities: z
    .array(
      z.object({
        provider: z.string(),
        user_id: z.string(),
        connection: z.string().optional(),
        isSocial: z.boolean().optional(),
        profileData: z
          .object({
            email: z.string().optional(),
            email_verified: z.boolean().optional(),
            name: z.string().optional(),
            username: z.string().optional(),
            given_name: z.string().optional(),
            family_name: z.string().optional(),
            phone_number: z.string().optional(),
            phone_verified: z.boolean().optional(),
          })
          .optional(),
      }),
    )
    .optional(),
  user_metadata: z.record(z.string(), z.unknown()).optional(),
  app_metadata: z.record(z.string(), z.unknown()).optional(),
});
export type IdentityProfile = z.infer<typeof identityProfileSchema>;
export const connectionSchema = z.strictObject({
  id: z.string(),
  clientId: z.string(),
  scopes: z.array(z.string()),
  createdAt: z.number(),
  expiresAt: z.number().optional(),
});
export type AccountConnection = z.infer<typeof connectionSchema>;
export const accountExportSchema = z.strictObject({
  formatVersion: z.literal(1),
  exportedAt: z.iso.datetime(),
  accountId: z.string(),
  authorizationVersion: z.number().int().nonnegative(),
  identity: identityProfileSchema,
  preferences: preferencesSchema,
  assessments: z.array(savedSchema),
  connections: z.array(connectionSchema),
  retention: z.string(),
});
export type AccountExport = z.infer<typeof accountExportSchema>;
