import { getCollection } from "astro:content";
import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { bio, excerpt } from "~/lib/utils";

export const GET: APIRoute = async (context) => {
  const posts = await getCollection("posts");
  return rss({
    title: "Zachary Robinson",
    description: `Hey there, my name’s Zach! ${bio}`,
    site: context.site?.toString() ?? "",
    customData: `<atom:link href="${
      context.site?.toString() ?? ""
    }index.xml" rel="self" type="application/rss+xml"/>`,
    xmlns: { atom: "http://www.w3.org/2005/Atom" },

    items: posts
      .map((post) => ({
        title: post.data.title,
        pubDate: post.data.date,
        link: `/posts/${post.slug}/`,
        description: excerpt(post, 50),
      }))
      .sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime()),
  });
};
