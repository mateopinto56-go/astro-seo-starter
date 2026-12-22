import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { SITE } from "./src/site.config.mjs";

export default defineConfig({
  site: SITE.url,
  base: new URL(SITE.url).pathname, // a site in a subfolder, such as https://example.com/shop
  trailingSlash: "always",
  integrations: [sitemap()],
});
