import type { CollectionEntry } from "astro:content";

/** The introduction on the homepage, for the places that can’t have links. */
export const bio =
  "I’m currently studying Computer Science and Sociology at the University of Maryland, and serve as the Editor-in-Chief of the satire magazine The Hare. I occasionally write about my experiences and projects here on this site.";

export function slugify(str: string) {
  return str.split(" ").join("-").toLowerCase();
}

export function getSortedTags(posts: CollectionEntry<"posts">[]) {
  const tags = new Map<string, number>();

  posts.forEach((post) =>
    post.data.tags?.forEach((tag) => {
      const count = tags.get(tag) ?? 0;
      tags.set(tag, count + 1);
    }),
  );

  // sort by occurrence and then alphabetically
  return Array.from(tags).sort((a, b) => {
    if (a[1] === b[1]) return a[0].localeCompare(b[0]);
    return b[1] - a[1];
  });
}

/** What a shelf shows for a post. */
export function toShelf({ slug, data }: CollectionEntry<"posts">) {
  const { title, date, model, ink } = data;
  return { title, date, model, ink, href: `/posts/${slug}` };
}

/** The first words of a post, without its Markdown or an opening note. */
export function excerpt({ body }: CollectionEntry<"posts">, count: number) {
  const paragraphs = body.trim().split(/(?:\r?\n){2,}/);
  if (paragraphs[0].startsWith(">")) paragraphs.shift();
  const words = paragraphs
    .join(" ")
    .replace(/!\[.*?\]\(.*?\)|\[\^.*?\]/g, "") // images and footnotes
    .replace(/\[(.*?)\]\(.*?\)/g, "$1") // links
    .replace(/__|[*#`]/g, "")
    .trim()
    .split(/\s+/);
  // no comma or full stop before the dots
  return (
    words
      .slice(0, count)
      .join(" ")
      .replace(/[^\w)”"]+$/, "") + "…"
  );
}
