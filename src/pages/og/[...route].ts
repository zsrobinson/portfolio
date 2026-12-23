import { OGImageRoute } from "astro-og-canvas";
import { getCollection } from "astro:content";
import { bio, excerpt, getSortedTags } from "~/lib/utils";

const posts = await getCollection("posts");
const pages: Record<string, { title: string; description: string }> = {
  index: {
    title: "Hey there, my name’s Zach!",
    description: bio,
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
    description: getSortedTags(posts)
      .map(([tag]) => tag)
      .join(", "),
  },
};

for (const post of posts) {
  const title = post.data.title;
  const description = excerpt(post, 42);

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
        families: ["Atkinson Hyperlegible Next"],
        weight: "Bold",
        lineHeight: 1.2,
        color: [0, 0, 0],
      },

      description: {
        families: ["Atkinson Hyperlegible Next"],
        weight: "Normal",
        lineHeight: 1.5,
        color: [0, 0, 0],
      },
    },

    fonts: [
      "https://cdn.jsdelivr.net/fontsource/fonts/atkinson-hyperlegible-next@latest/latin-400-normal.ttf",
      "https://cdn.jsdelivr.net/fontsource/fonts/atkinson-hyperlegible-next@latest/latin-700-normal.ttf",
    ],
  }),
});
