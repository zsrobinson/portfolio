import { env } from "cloudflare:workers";
import { z } from "astro/zod";

const draftSchema = z.object({
  title: z.string(),
  tags: z.string(),
  cover: z.string(),
  coverAlt: z.string(),
  body: z.string(),
  trashed: z.boolean(),
});

export type Draft = z.infer<typeof draftSchema>;

export async function getDraft(id: string) {
  const object = await env.BUCKET.get(`drafts/${id}.json`);
  if (!object) return null;
  const draft = await object.json<Draft>();
  return { ...draft, id, etag: object.etag, edited: object.uploaded };
}

export async function getDrafts() {
  const { objects } = await env.BUCKET.list({ prefix: "drafts/" });
  const drafts = await Promise.all(
    objects.map(({ key }) => getDraft(key.slice("drafts/".length, -5))),
  );
  return drafts
    .filter((draft) => draft !== null)
    .sort((a, b) => b.edited.getTime() - a.edited.getTime());
}

// file names of all the images a draft uses
export function getImages({ cover, body }: Draft) {
  const matches = body.matchAll(/~\/assets\/([\w.-]+)/g);
  const names = Array.from(matches, (match) => match[1]);
  return [...new Set([cover, ...names])].filter(Boolean);
}

// only works on drafts in the trash, and keeps images that other drafts use
export async function deleteDraft(id: string) {
  const drafts = await getDrafts();
  const draft = drafts.find((draft) => draft.id === id);
  if (!draft?.trashed) return false;
  const others = drafts.filter((other) => other !== draft).flatMap(getImages);
  const images = getImages(draft).filter((name) => !others.includes(name));
  await env.BUCKET.delete([
    `drafts/${id}.json`,
    ...images.map((name) => `images/${name}`),
  ]);
  return true;
}

// returns null if the draft has changed since the given etag, or if it already
// exists when there's no etag
export function putDraft(id: string, data: unknown, etag: string | null) {
  const draft = draftSchema.parse(data);
  return env.BUCKET.put(`drafts/${id}.json`, JSON.stringify(draft), {
    onlyIf: etag
      ? { etagMatches: etag }
      : new Headers({ "If-None-Match": "*" }),
  });
}
