import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";

const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '**/*.md' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.date(),
      updatedDate: z.date().optional(),
      tags: z.string().array().optional(),

      cover: image().optional(),
      coverAlt: z.string().optional(),
      hackernews: z.number().optional(),
    }),
});

const tech = z.enum([
  "Astro",
  "React.js",
  "Tailwind CSS",
  "Next.js",
  "TypeScript",
  "Mafs",
  "p5.js",
  "Svelte",
  "JavaScript",
  "Vanilla JavaScript",
]);

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.date(),
    ongoing: z.boolean().optional(),
    deploymentURL: z.string().url().optional(),
    sourceCodeURL: z.string().url().optional(),
    tech: tech.or(z.string()).array(),
  }),
});

export const collections = { posts, projects };
