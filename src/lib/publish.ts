import { env } from "cloudflare:workers";
import { type Draft, getImages } from "./drafts";
import { localDate } from "./utils";

const REPO = "zsrobinson/portfolio";

async function github<T>(query: string, variables = {}): Promise<T> {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      "User-Agent": REPO,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`GitHub responded with ${res.status}`);
  const { data, errors } = await res.json<{
    data: T;
    errors?: { message: string }[];
  }>();
  if (errors) throw new Error(errors[0].message);
  return data;
}

export function toMarkdown({ title, tags, cover, coverAlt, body }: Draft) {
  const list = tags
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const frontmatter = [
    `title: ${JSON.stringify(title.trim())}`,
    `date: ${localDate()}`,
    list.length > 0 &&
      `tags: [${list.map((t) => JSON.stringify(t)).join(", ")}]`,
    cover && `cover: "~/assets/${cover}"`,
    cover && `coverAlt: ${JSON.stringify(coverAlt)}`,
  ];
  return `---\n${frontmatter.filter(Boolean).join("\n")}\n---\n\n${body.trim()}\n`;
}

// commits the post and any uploaded images it uses
export async function publish(slug: string, draft: Draft) {
  const images = await Promise.all(
    getImages(draft).map(async (name) => {
      const object = await env.BUCKET.get(`images/${name}`);
      if (!object) return null;
      const contents = new Uint8Array(await object.arrayBuffer()).toBase64();
      return { path: `src/assets/${name}`, contents };
    }),
  );
  const post = {
    path: `src/content/posts/${slug}.md`,
    contents: new TextEncoder().encode(toMarkdown(draft)).toBase64(),
  };

  const { repository } = await github<{
    repository: { ref: { target: { oid: string } }; object: object | null };
  }>(`{
    repository(owner: "zsrobinson", name: "portfolio") {
      ref(qualifiedName: "main") { target { oid } }
      object(expression: "main:${post.path}") { oid }
    }
  }`);
  if (repository.object) throw new Error(`${post.path} already exists`);
  await github(
    `mutation ($input: CreateCommitOnBranchInput!) {
      createCommitOnBranch(input: $input) { commit { oid } }
    }`,
    {
      input: {
        branch: { repositoryNameWithOwner: REPO, branchName: "main" },
        message: { headline: `publish ${slug}` },
        expectedHeadOid: repository.ref.target.oid,
        fileChanges: { additions: [post, ...images.filter((i) => i !== null)] },
      },
    },
  );
}
