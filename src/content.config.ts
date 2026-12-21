import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const work = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),
    project: z.string(),
    description: z.string().max(170),
    role: z.string(),
    pipeline: z.array(z.object({ step: z.string(), detail: z.string() })).min(3),
    results: z.array(z.object({ value: z.string(), label: z.string() })).min(2),
  }),
});

export const collections = { work };
