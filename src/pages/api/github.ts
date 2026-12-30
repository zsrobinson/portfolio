import { getEntry } from "astro:content";
import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { setUser } from "~/lib/auth";

export const prerender = false;

// signs in to comment on ?post=, and is also where github sends people back to
export const GET: APIRoute = async ({ url, cookies, redirect }) => {
  const post = url.searchParams.get("post");
  if (post) {
    if (!(await getEntry("posts", post)))
      return new Response("Post not found", { status: 404 });

    // lets you try out comments locally without a github app
    if (import.meta.env.DEV && !env.GITHUB_CLIENT_ID) {
      await setUser(cookies, "localhost");
      return redirect(`/posts/${post}#comments`);
    }

    const state = crypto.randomUUID();
    cookies.set("signin", JSON.stringify({ state, post }), {
      path: "/api/github",
      maxAge: 60 * 10,
      httpOnly: true,
      secure: import.meta.env.PROD,
      sameSite: "lax",
    });
    const params = new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID,
      redirect_uri: `${url.origin}/api/github`,
      state,
    });
    return redirect(`https://github.com/login/oauth/authorize?${params}`);
  }

  const signin = cookies.get("signin")?.json() as
    | { state: string; post: string }
    | undefined;
  cookies.delete("signin", { path: "/api/github" });
  if (!signin || signin.state !== url.searchParams.get("state"))
    return new Response("Sign in expired, please try again", { status: 400 });

  // there's no code if you changed your mind
  const code = url.searchParams.get("code");
  if (!code) return redirect(`/posts/${signin.post}#comments`);

  const token = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json" },
    body: new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
    }),
  }).then((res) => res.json<{ access_token?: string }>());
  const user = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${token.access_token}`,
      "User-Agent": "zsrobinson.com",
    },
  }).then((res) => res.json<{ login?: string }>());
  if (!user.login) return new Response("Could not sign in", { status: 502 });

  await setUser(cookies, user.login);
  return redirect(`/posts/${signin.post}#comments`);
};

// signs out
export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const post = (await request.formData()).get("post");
  cookies.delete("user", { path: "/" });
  return redirect(`/posts/${post}#comments`, 303);
};
