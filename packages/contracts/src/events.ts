import { z } from 'zod';
import { dimensionSchema, trackSchema } from './assessment';
export const eventSchema = z.strictObject({
  event: z.enum(['started', 'answered', 'completed', 'usefulness', 'reassessed']),
  track: trackSchema,
  dimension: dimensionSchema.optional(),
  duration: z.enum(['under_2m', '2_to_5m', '5_to_10m', 'over_10m']).optional(),
  confidenceDelta: z.number().int().min(-4).max(4).optional(),
  useful: z.boolean().optional(),
});
export type MetricEvent = z.infer<typeof eventSchema>;
