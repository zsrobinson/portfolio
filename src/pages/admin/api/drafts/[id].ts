import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { deleteDraft, getDraft, putDraft } from "~/lib/drafts";
import { publish } from "~/lib/publish";
import { slugify } from "~/lib/utils";

export const prerender = false;

// saves the draft and responds with its new etag, or the current one if the
// draft was changed somewhere else
export const PUT: APIRoute = async ({ params, request }) => {
  const id = params.id as string;
  const etag = request.headers.get("If-Match");
  const saved = await putDraft(id, await request.json(), etag);
  if (saved) return new Response(saved.etag);
  const current = await getDraft(id);
  return new Response(current?.etag, { status: 412 });
};

export const POST: APIRoute = async ({ params }) => {
  const id = params.id as string;
  const draft = await getDraft(id);
  if (!draft) return new Response("Draft not found", { status: 404 });
  const slug = slugify(draft.title);
  if (!slug) return new Response("Add a title first", { status: 400 });
  if (draft.cover && !draft.coverAlt)
    return new Response("Describe the cover first", { status: 400 });
  if (!env.GITHUB_TOKEN)
    return new Response("GITHUB_TOKEN isn't set", { status: 500 });

  try {
    await publish(slug, draft);
  } catch (error) {
    return new Response((error as Error).message, { status: 502 });
  }
  await putDraft(id, { ...draft, trashed: true }, draft.etag);
  return new Response(slug);
};

export const DELETE: APIRoute = async ({ params }) => {
  const deleted = await deleteDraft(params.id as string);
  if (!deleted)
    return new Response("Draft isn't in the trash", { status: 409 });
  return new Response(null, { status: 204 });
};
