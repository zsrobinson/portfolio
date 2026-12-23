import type { CollectionEntry } from "astro:content";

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

export function formatDate(date: Date) {
  return date.toLocaleDateString("en-us", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatMonth(date: Date) {
  return date.toLocaleDateString("en-us", {
    year: "numeric",
    month: "long",
  });
}

/** What a shelf shows for a post. */
export function toShelf({ slug, data }: CollectionEntry<"posts">) {
  const { title, date, model, ink } = data;
  return { title, date, model, ink, href: `/posts/${slug}` };
}

/** The first words of a post, without its Markdown or an opening note. */
export function excerpt({ body }: CollectionEntry<"posts">, words: number) {
  const paragraphs = body
    .replaceAll("\r\n", "\n")
    .trim()
    .split(/\n{2,}/);
  if (paragraphs[0].startsWith(">")) paragraphs.shift();
  return paragraphs
    .join(" ")
    .replace(/\[\^.*?\]/g, "")
    .replace(/!\[.*?\]\(.*?\)/g, "")
    .replace(/__|[*#`]|\[(.*?)\]\(.*?\)/g, "$1")
    .split(/\s+/)
    .slice(0, words)
    .join(" ");
}
