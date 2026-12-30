import { defineMiddleware } from "astro:middleware";
import { isAdmin } from "~/lib/auth";

export const onRequest = defineMiddleware(async (context, next) => {
  if (!context.routePattern.startsWith("/admin")) return next();
  if (!import.meta.env.DEV && !(await isAdmin(context.request)))
    return new Response("Forbidden", { status: 403 });

  const response = await next();
  // going back should never show an older version of a draft
  response.headers.set("Cache-Control", "no-store");
  return response;
});
