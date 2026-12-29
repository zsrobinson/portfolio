import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  integrations: [sitemap({ filter: (url) => !url.includes("/tags/") })],
  markdown: { syntaxHighlight: false },
  output: "static",
  site: "https://zsrobinson.com",
  adapter: cloudflare(),
});