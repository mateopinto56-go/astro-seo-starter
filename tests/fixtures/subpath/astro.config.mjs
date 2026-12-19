import { defineConfig } from "astro/config";

// Deploys the site under a subpath, like GitHub Pages or a staging mount.
export default defineConfig({
  site: "https://example.com/blog",
  base: "/blog",
  trailingSlash: "always",
});
