import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const object = await env.BUCKET.get(`images/${params.name}`);
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  return new Response(object.body, { headers });
};

export const PUT: APIRoute = async ({ params, request }) => {
  if (!/^[\w-]+\.(png|jpe?g|gif|webp|avif)$/.test(params.name ?? ""))
    return new Response("Not an image", { status: 400 });
  await env.BUCKET.put(`images/${params.name}`, await request.arrayBuffer(), {
    httpMetadata: { contentType: request.headers.get("Content-Type") ?? "" },
  });
  return new Response(null, { status: 204 });
};
