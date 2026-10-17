import { z } from 'zod';
import { appViewSchema } from './views';
export const nativeResultSchema = z.strictObject({
  status: z.enum(['ready', 'completed', 'cancelled', 'unsupported']),
  message: z.string(),
  view: appViewSchema,
});
