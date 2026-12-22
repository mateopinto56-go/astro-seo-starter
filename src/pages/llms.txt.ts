import { SITE } from "../site.config.mjs";
import { abs } from "../url.mjs";

// Format from https://llmstxt.org : H1 name, blockquote summary, H2 sections with "- [name](url): notes".
const PAGES = [
  { name: "Home", path: "/", note: "Overview of the site" },
  { name: "About", path: "/about/", note: "Who is behind the site" },
];

export function GET() {
  const lines = PAGES.map((p) => `- [${p.name}](${abs(SITE.url, p.path)}): ${p.note}`).join("\n");
  return new Response(`# ${SITE.name}\n\n> ${SITE.summary}\n\n## Pages\n\n${lines}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
