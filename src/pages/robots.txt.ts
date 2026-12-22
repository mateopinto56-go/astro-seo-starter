import { SITE } from "../site.config.mjs";
import { abs } from "../url.mjs";

export function GET() {
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${abs(SITE.url, "sitemap-index.xml")}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
