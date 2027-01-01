import test, { before } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = join(ROOT, "tests", "fixtures", "subpath");
process.env.SAMPLE_SITE = "1"; // the fixture is at example.com, where a build stops

// Copy the real sources into the fixture so the test never runs on a stale copy.
before(() => {
  for (const dir of ["scripts", "src/layouts"]) mkdirSync(join(FIXTURE, dir), { recursive: true });
  for (const f of ["astro.config.mjs", "scripts/sample-check.mjs", "src/url.mjs", "src/layouts/Base.astro", "src/pages/robots.txt.ts", "src/pages/llms.txt.ts"]) copyFileSync(join(ROOT, f), join(FIXTURE, f));
  for (const f of ["faq.astro", "questions.astro"]) copyFileSync(join(ROOT, "examples", "page-with-faq.example.astro"), join(FIXTURE, "src", "pages", f));
  const r = spawnSync(join(ROOT, "node_modules", ".bin", "astro"), ["build"], { cwd: FIXTURE, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

for (const [name, page, url] of [
  ["canonical and og:url keep the SITE.url base path", "", "https://example.com/blog/"],
  ["a page without an explicit path keeps the base path once", "about", "https://example.com/blog/about/"],
  ["a page can name a canonical on another site", "syndicated", "https://other.example/original/"],
  ["a path with accents or spaces is encoded in the canonical", "accents", "https://example.com/blog/caf%C3%A9%20con%20leche/"],
  ["a path that starts with // names another site", "mirror", "https://other.example/original/"],
  ["a path can be a number", "number-path", "https://example.com/blog/404"],
  ["a path can have spaces around it", "spaces", "https://example.com/blog/p/"],
  ["a copy of the example page has the address of the copy", "questions", "https://example.com/blog/questions/"],
]) test(name, () => {
  const h = readFileSync(join(FIXTURE, "dist", page, "index.html"), "utf8");
  assert.equal(h.match(/rel="canonical" href="([^"]*)"/)[1], url);
  assert.equal(h.match(/property="og:url" content="([^"]*)"/)[1], url);
});

for (const [page, title] of [["year", "2026"], ["zero", "0"]]) test(`a title can be the number ${title}`, () => {
  assert.ok(readFileSync(join(FIXTURE, "dist", page, "index.html"), "utf8").includes(`<title>${title}</title>`));
});

test("header links keep the configured base", () => {
  const h = readFileSync(join(FIXTURE, "dist", "index.html"), "utf8");
  const header = /<header>[\s\S]*?<\/header>/.exec(h)[0];
  assert.deepEqual([...header.matchAll(/href="([^"]*)"/g)].map((m) => m[1]), ["/blog/", "/blog/about/"]);
});

test("the sitemap keeps the SITE.url base path", () => {
  const map = readFileSync(join(FIXTURE, "dist", "sitemap-0.xml"), "utf8");
  const urls = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(urls.some((u) => u === "https://example.com/blog/about/"), map);
  assert.deepEqual(urls.filter((u) => !u.startsWith("https://example.com/blog/")), []);
});

test("a </script> inside JSON-LD data does not close the block", () => {
  const h = readFileSync(join(FIXTURE, "dist", "index.html"), "utf8");
  const block = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(h)[1];
  assert.equal(JSON.parse(block).name, "Example </script><p>x</p> Site");
});

test("robots.txt and llms.txt have no double slash when SITE.url ends in one", () => {
  const robots = readFileSync(join(FIXTURE, "dist", "robots.txt"), "utf8");
  const llms = readFileSync(join(FIXTURE, "dist", "llms.txt"), "utf8");
  assert.match(robots, /^Sitemap: https:\/\/example\.com\/blog\/sitemap-index\.xml$/m);
  assert.ok(llms.includes("(https://example.com/blog/about/)"), llms);
  assert.doesNotMatch(robots + llms, /example\.com[^\s)]*\/\//);
});

test("the FAQ example shows every question and answer it marks up", () => {
  const h = readFileSync(join(FIXTURE, "dist", "faq", "index.html"), "utf8");
  const block = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(h)[1];
  const main = /<main>([\s\S]*?)<\/main>/.exec(h)[1];
  const questions = JSON.parse(block).mainEntity;
  assert.ok(questions.length >= 1);
  for (const q of questions) for (const text of [q.name, q.acceptedAnswer.text]) assert.ok(main.includes(text), `not visible on the page: ${text}`);
});

test("a build with sample values stops before it writes, and says what to change and where", () => {
  const r = spawnSync(join(ROOT, "node_modules", ".bin", "astro"), ["build", "--outDir", "dist/refused"], { cwd: FIXTURE, encoding: "utf8", env: { ...process.env, SAMPLE_SITE: "" } });
  const out = stripVTControlCharacters(r.stdout + r.stderr);
  assert.equal(r.status, 1, out);
  assert.match(out, /^- src\/site\.config\.mjs: url is "https:\/\/example\.com\/blog\/"\. Write the address of your site/m);
  assert.match(out, /^- src\/pages\/faq\.astro:\d+ says "Replace this text/m);
  assert.doesNotMatch(out, /Stack trace/);
  assert.ok(!existsSync(join(FIXTURE, "dist", "refused")));
});

test("an address without https:// says how to write it", () => {
  const config = join(FIXTURE, "astro.config.mjs");
  const text = readFileSync(config, "utf8");
  writeFileSync(config, text.replace("address(SITE.url)", 'address("www.harborbakery.example")'));
  const r = spawnSync(join(ROOT, "node_modules", ".bin", "astro"), ["build"], { cwd: FIXTURE, encoding: "utf8" });
  writeFileSync(config, text);
  assert.equal(r.status, 1);
  assert.match(stripVTControlCharacters(r.stdout + r.stderr), /^src\/site\.config\.mjs: url is "www\.harborbakery\.example"\. Write the whole address, with https:\/\/ at the start/m);
});

// Keep the next tests last: their builds replace the fixture's dist/.
for (const [props, missing] of [["", "title"], ['title="x"', "description"]]) test(`a page without ${missing} stops the build`, () => {
  const page = join(FIXTURE, "src", "pages", "bare.astro");
  writeFileSync(page, `---\nimport Base from "../layouts/Base.astro";\n---\n<Base ${props}><h1>Bare</h1></Base>\n`);
  try {
    const r = spawnSync(join(ROOT, "node_modules", ".bin", "astro"), ["build"], { cwd: FIXTURE, encoding: "utf8" });
    assert.notEqual(r.status, 0, "the build should fail");
    assert.match(r.stdout + r.stderr, new RegExp(`missing the "${missing}" prop`));
  } finally {
    rmSync(page);
  }
});

test("without a path, the canonical is where Astro serves the page", () => {
  const config = join(FIXTURE, "astro.config.mjs");
  const text = readFileSync(config, "utf8");
  writeFileSync(config, text.replace(/^  base: .*$/m, '  base: "/repo",'));
  const r = spawnSync(join(ROOT, "node_modules", ".bin", "astro"), ["build"], { cwd: FIXTURE, encoding: "utf8" });
  writeFileSync(config, text);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const h = readFileSync(join(FIXTURE, "dist", "about", "index.html"), "utf8");
  assert.equal(h.match(/rel="canonical" href="([^"]*)"/)[1], "https://example.com/repo/about/");
});
