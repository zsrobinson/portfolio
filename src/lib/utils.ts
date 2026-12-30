import type { CollectionEntry } from "astro:content";

export function slugify(str: string) {
  return str
    .replace(/[^\w\s-]/g, "")
    .trim()
    .split(/\s+/)
    .join("-")
    .toLowerCase();
}

export function localDate(date = new Date()) {
  return date.toLocaleDateString("en-ca", {
    timeZone: "America/New_York",
  });
}

function countWords(body: string) {
  return body.match(/\S+/g)?.length ?? 0;
}

export function readingTime(body = "") {
  return `${Math.max(1, Math.round(countWords(body) / 238))} minute read`;
}

export function wordCount(body = "") {
  const words = countWords(body);
  return `${words} ${words === 1 ? "word" : "words"}`;
}

export function getSortedTags(posts: CollectionEntry<"posts">[]) {
  const tags = new Map<string, number>();

  posts.forEach((post) => {
    post.data.tags?.forEach((tag) => {
      const count = tags.get(tag) ?? 0;
      tags.set(tag, count + 1);
    });
  });

  // sort by occurrence and then alphabetically
  return Array.from(tags).sort((a, b) => {
    if (a[1] === b[1]) return a[0].localeCompare(b[0]);
    return b[1] - a[1];
  });
}
