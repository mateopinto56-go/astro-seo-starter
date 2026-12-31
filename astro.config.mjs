import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import sampleCheck, { address } from "./scripts/sample-check.mjs";
import { SITE } from "./src/site.config.mjs";

export default defineConfig({
  site: SITE.url,
  base: address(SITE.url).pathname, // a site in a subfolder, such as https://example.com/shop
  trailingSlash: "always",
  integrations: [sampleCheck(SITE), sitemap()],
});
