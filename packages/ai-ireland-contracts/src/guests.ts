import { z } from 'zod';
import { savedSchema } from './records';
export const GUEST_META_KEY = 'ai-ireland/guest-key';
export const guestKeySchema = z.string().regex(/^[a-f0-9]{64}$/);
export const guestDataSchema = z.strictObject({ assessments: z.array(savedSchema) });
