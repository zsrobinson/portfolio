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

const projects = defineCollection({
  schema: z.object({
    title: z.string(),
    /** The line under the project's name on the homepage. */
    summary: z.string(),
    deploymentURL: z.string().url().optional(),
    sourceCodeURL: z.string().url().optional(),

    // kept for the record, and not shown anywhere at the moment
    description: z.string().optional(),
    date: z.date().optional(),
    ongoing: z.boolean().optional(),
    tech: z.string().array().optional(),

    /** Its place on the homepage, lowest first. Without one it isn't shown. */
    shelf: z.number().optional(),
    /** The ASCII model standing above its name, and that model's colour. */
    model: z.enum(modelNames),
    ink,
  }),
});

export const collections = { posts, projects };
