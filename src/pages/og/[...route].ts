import { OGImageRoute } from "astro-og-canvas";
import { getCollection } from "astro:content";
import { excerpt } from "~/lib/utils";

const posts = await getCollection("posts");
const pages: Record<string, { title: string; description: string }> = {
  index: {
    title: "Hey there, my name’s Zach!",
    description:
      "I’m currently studying Computer Science and Sociology at the University of Maryland, and serve as the Editor-in-Chief of the satire magazine The Hare. I occasionally write about my experiences and projects here on this site.",
  },
  posts: {
    title: "Posts",
    description: posts
      .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
      .map((post) => post.data.title)
      .join("\n"),
  },
  tags: {
    title: "Tags",
    description: posts
      .flatMap((post) => post.data.tags)
      .filter((tag) => tag)
      .join(", "),
  },
};

for (const post of posts) {
  const title = post.data.title;
  const description = excerpt(post, 42).replace(/\W+$/, "") + "…";

  pages["posts/" + post.slug] = { title, description };
}

export const { getStaticPaths, GET } = OGImageRoute({
  param: "route",
  pages,

  getImageOptions: (_, post) => ({
    title: post.title,
    description: post.description,

    bgGradient: [[255, 255, 255]],

    font: {
      title: {
        families: ["Cascadia Mono"],
        weight: "Bold",
        lineHeight: 1.2,
        color: [0, 0, 0],
      },

      description: {
        families: ["Source Serif 4"],
        weight: "Normal",
        lineHeight: 1.5,
        color: [0, 0, 0],
      },
    },

    fonts: [
      "https://cdn.jsdelivr.net/fontsource/fonts/source-serif-4@latest/latin-400-normal.ttf",
      "https://cdn.jsdelivr.net/fontsource/fonts/cascadia-mono@latest/latin-700-normal.ttf",
    ],
  }),
});
