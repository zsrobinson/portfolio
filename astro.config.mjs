import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  integrations: [sitemap({ filter: (url) => !/\/(tags|admin)\//.test(url) })],
  markdown: { syntaxHighlight: false },
  output: "static",
  session: false,
  site: "https://zsrobinson.com",
  adapter: cloudflare(),
});