// Stops `astro build` while the site has the sample values of the template or an address that visitors cannot open.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const CONFIG = "src/site.config.mjs";
// The sample of this template, and the names that only work on your own computer.
const NOT_PUBLIC = /^(.*\.)?(example\.(com|net|org)|test|local|localhost)$/;

// SITE.url as a URL, or an error that says how to write it.
export function address(url) {
  if (/^https?:\/\//i.test(url) && URL.canParse(url)) return new URL(url);
  throw plain(`${CONFIG}: url is "${url ?? ""}". Write the whole address, with https:// at the start, such as https://www.your-domain.com`);
}

export function problems(site, root) {
  const found = [];
  const { protocol, hostname, search, hash } = address(site.url);
  const url = `${CONFIG}: url is "${site.url}"`;
  if (NOT_PUBLIC.test(hostname) || !hostname.includes(".")) found.push(`${url}. Write the address of your site: with this one, each page asks Google to show ${hostname} instead.`);
  else if (protocol !== "https:") found.push(`${url}. Write it with https://, or each page asks Google to show the address with http://.`);
  if (search || hash) found.push(`${url}. Take out "${search}${hash}": the address of each page is added at the end.`);
  if (!String(site.name ?? "").trim() || site.name === "Example Site") found.push(`${CONFIG}: name is "${site.name ?? ""}". Write the name of your site: it is in the title of your home page.`);
  const files = readdirSync(join(root, "src"), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && /\.(astro|mdx?|html|json|[cm]?[jt]sx?)$/.test(f.name));
  for (const file of files.map((f) => join(f.parentPath, f.name)).sort()) {
    readFileSync(file, "utf8").split("\n").forEach((line, i) => {
      for (const [text] of line.matchAll(/Replace this text[^"'`<]*/g)) found.push(`${relative(root, file).replaceAll("\\", "/")}:${i + 1} says "${text.trim()}"`);
    });
  }
  return found;
}

export default function sampleCheck(site) {
  return {
    name: "sample-check",
    hooks: {
      "astro:config:setup": ({ command, config }) => {
        // SAMPLE_SITE is for the tests of the template, which build it as it comes.
        if (command !== "build" || process.env.SAMPLE_SITE) return;
        const found = problems(site, fileURLToPath(config.root));
        if (found.length) throw plain(`\nNothing was built: this site is not ready to publish. Change this first:\n\n${found.map((p) => `- ${p}`).join("\n")}\n\nTo see the site while you write it: npm run dev\n`);
      },
    },
  };
}

// Astro prints the stack of an error under its message. Here the message is all there is to read.
function plain(message) {
  return Object.assign(new Error(message), { stack: "" });
}
