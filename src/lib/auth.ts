import { env } from "cloudflare:workers";
import type { AstroCookies } from "astro";
import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";

// cloudflare access adds this header to every request that it lets through
export async function isAdmin(request: Request) {
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  const issuer = env.ACCESS_TEAM_DOMAIN;
  const audience = env.ACCESS_AUD;
  if (!token || !issuer || !audience) return false;

  const keys = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer));
  return jwtVerify(token, keys, { issuer, audience }).then(
    () => true,
    () => false,
  );
}

const secret = () =>
  new TextEncoder().encode(
    import.meta.env.DEV ? "development" : env.GITHUB_CLIENT_SECRET,
  );

// commenters are only ever stored in their own signed cookie
export async function setUser(cookies: AstroCookies, name: string) {
  const token = await new SignJWT({ name })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1 year")
    .sign(secret());
  cookies.set("user", token, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    httpOnly: true,
    secure: import.meta.env.PROD,
    sameSite: "lax",
  });
}

export async function getUser(cookies: AstroCookies) {
  const token = cookies.get("user")?.value;
  if (!token) return null;
  return jwtVerify<{ name: string }>(token, secret()).then(
    ({ payload }) => payload.name,
    () => null,
  );
}
