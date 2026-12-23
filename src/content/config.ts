import { defineCollection, z } from "astro:content";
import { modelNames } from "../lib/ascii/models";

/** The colour of a model, or of anything else that belongs to it. */
const ink = z.string().regex(/^#[0-9a-f]{6}$/i);

const posts = defineCollection({
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.date(),
      updatedDate: z.date().optional(),
      tags: z.string().array().optional(),

      cover: image().optional(),
      coverAlt: z.string().optional(),
      hackernews: z.number().optional(),

      /** The ASCII model that goes with it, from `lib/ascii/models.ts`. */
      model: z.enum(modelNames).optional(),
      ink: ink.optional(),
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
  schema: z.object({
    title: z.string(),
    /** The line under the project's name on the homepage. */
    summary: z.string(),
    description: z.string().optional(),
    date: z.date(),
    ongoing: z.boolean().optional(),
    deploymentURL: z.string().url().optional(),
    sourceCodeURL: z.string().url().optional(),
    tech: tech.or(z.string()).array(),

    /** Its place on the homepage, lowest first. Without one it isn't shown. */
    shelf: z.number().optional(),
    /** The ASCII model standing above its name, and that model's colour. */
    model: z.enum(modelNames),
    ink,
  }),
});

export const collections = { posts, projects };
