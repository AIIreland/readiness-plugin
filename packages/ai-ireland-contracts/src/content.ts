import { z } from 'zod';

const rendered = z.object({ rendered: z.string(), protected: z.boolean().optional() });
export const wordpressContentSchema = z.object({
  id: z.number().int().positive(),
  link: z.url(),
  date: z.string(),
  modified: z.string(),
  slug: z.string(),
  title: rendered,
  content: rendered,
  excerpt: rendered,
  categories: z.array(z.number().int()).optional(),
  tags: z.array(z.number().int()).optional(),
  jetpack_featured_media_url: z.string().optional(),
  _embedded: z
    .object({
      author: z.array(z.object({ name: z.string() })).optional(),
      'wp:featuredmedia': z
        .array(z.object({ source_url: z.url().optional(), alt_text: z.string().optional() }))
        .optional(),
    })
    .optional(),
});
export const wordpressTermSchema = z.object({
  id: z.number().int().positive(),
  slug: z.string(),
  name: z.string(),
});
export const archiveEntrySchema = z.strictObject({
  id: z.number().int().positive(),
  kind: z.enum(['post', 'page', 'product']),
  path: z.string().startsWith('/'),
  mirror: z.string().startsWith('/'),
  title: z.string(),
  date: z.string(),
  excerpt: z.string(),
  source: z.url(),
  author: z.string(),
  episode: z.boolean(),
  protected: z.boolean(),
  categories: z.array(z.object({ slug: z.string(), name: z.string() })),
  tags: z.array(z.object({ slug: z.string(), name: z.string() })),
});
export type ArchiveEntry = z.infer<typeof archiveEntrySchema>;
export const archiveQuerySchema = z.object({
  q: z.string().trim().max(120).default(''),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  category: z.string().max(160).default(''),
  tag: z.string().max(160).default(''),
});
