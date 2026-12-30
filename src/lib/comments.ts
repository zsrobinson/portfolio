import { env } from "cloudflare:workers";

export type Comment = {
  id: string;
  parent: string | null;
  name: string;
  date: string;
  text: string;
};

// each post has one file with all of its comments
export async function getComments(post: string) {
  const object = await env.BUCKET.get(`comments/${post}.json`);
  return (await object?.json<Comment[]>()) ?? [];
}

const newest = ({ comments }: { comments: Comment[] }) =>
  comments[comments.length - 1].date;

// every post with comments, starting with the newest one
export async function getAllComments() {
  const { objects } = await env.BUCKET.list({ prefix: "comments/" });
  const posts = await Promise.all(
    objects.map(async ({ key }) => {
      const post = key.slice("comments/".length, -5);
      return { post, comments: await getComments(post) };
    }),
  );
  return posts
    .filter(({ comments }) => comments.some((comment) => comment.name))
    .sort((a, b) => newest(b).localeCompare(newest(a)));
}

// tries again if somebody else changed the file at the same time
async function update<T>(key: string, change: (items: T[]) => T[]) {
  for (let tries = 0; tries < 5; tries++) {
    const object = await env.BUCKET.get(key);
    const items = change((await object?.json<T[]>()) ?? []);
    const saved = await env.BUCKET.put(key, JSON.stringify(items), {
      onlyIf: object
        ? { etagMatches: object.etag }
        : new Headers({ "If-None-Match": "*" }),
    });
    if (saved) return;
  }
  throw new Error(`Could not update ${key}`);
}

export function addComment(post: string, comment: Comment) {
  return update<Comment>(`comments/${post}.json`, (all) => [...all, comment]);
}

// keeps an empty comment in place if it has replies
export function deleteComment(post: string, id: string) {
  return update<Comment>(`comments/${post}.json`, (all) =>
    all.some((c) => c.parent === id)
      ? all.map((c) => (c.id === id ? { ...c, name: "", text: "" } : c))
      : all.filter((c) => c.id !== id),
  );
}

export async function getBlocked() {
  const object = await env.BUCKET.get("blocked.json");
  return (await object?.json<string[]>()) ?? [];
}

export function setBlocked(name: string, blocked: boolean) {
  return update<string>("blocked.json", (all) => {
    const others = all.filter((n) => n !== name);
    return blocked ? [...others, name] : others;
  });
}
