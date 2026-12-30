import { getEntry } from "astro:content";
import type { APIRoute } from "astro";
import { z } from "astro/zod";
import { getUser } from "~/lib/auth";
import {
  addComment,
  deleteComment,
  getBlocked,
  getComments,
} from "~/lib/comments";

export const prerender = false;

const schema = z.union([
  z.object({ post: z.string(), delete: z.string() }),
  z.object({
    post: z.string(),
    parent: z.string().optional(),
    text: z.string().trim().min(1).max(5000),
  }),
]);

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const name = await getUser(cookies);
  if (!name) return new Response("Please sign in first", { status: 401 });
  if ((await getBlocked()).includes(name))
    return new Response("You can't comment here", { status: 403 });

  const form = schema.safeParse(Object.fromEntries(await request.formData()));
  if (!form.success || !(await getEntry("posts", form.data.post)))
    return new Response("Invalid comment", { status: 400 });

  const { data } = form;
  const comments = await getComments(data.post);
  if ("delete" in data) {
    if (comments.find((c) => c.id === data.delete)?.name !== name)
      return new Response("Not your comment", { status: 403 });
    await deleteComment(data.post, data.delete);
    return redirect(`/posts/${data.post}#comments`, 303);
  }

  if (data.parent && !comments.some((c) => c.id === data.parent))
    return new Response("That comment was deleted", { status: 404 });
  await addComment(data.post, {
    id: crypto.randomUUID(),
    parent: data.parent ?? null,
    name,
    date: new Date().toISOString(),
    text: data.text,
  });
  return redirect(`/posts/${data.post}#comments`, 303);
};
