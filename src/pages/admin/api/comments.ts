import type { APIRoute } from "astro";
import { deleteComment, setBlocked } from "~/lib/comments";

export const prerender = false;

export const POST: APIRoute = async ({ request, redirect }) => {
  const form = Object.fromEntries(await request.formData()) as Record<
    string,
    string
  >;
  if (form.delete) await deleteComment(form.post, form.delete);
  if (form.block) await setBlocked(form.block, true);
  if (form.unblock) await setBlocked(form.unblock, false);
  return redirect("/admin#comments", 303);
};
