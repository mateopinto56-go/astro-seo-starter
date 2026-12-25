import test, { before } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = join(ROOT, "tests", "fixtures", "subpath");
// Copy the real Base.astro into the fixture so the test always exercises the
// current source, not a stale copy. Base.astro reads ../site.config.mjs, which
// in the fixture is the subpath config below.
const SRC_LAYOUT = join(ROOT, "src", "layouts", "Base.astro");
const DST_LAYOUT = join(FIXTURE, "src", "layouts", "Base.astro");

before(() => {
  mkdirSync(dirname(DST_LAYOUT), { recursive: true });
  copyFileSync(SRC_LAYOUT, DST_LAYOUT);
  copyFileSync(join(ROOT, "astro.config.mjs"), join(FIXTURE, "astro.config.mjs"));
  for (const f of ["url.mjs", "pages/robots.txt.ts", "pages/llms.txt.ts"]) copyFileSync(join(ROOT, "src", f), join(FIXTURE, "src", f));
  copyFileSync(join(ROOT, "examples", "page-with-faq.example.astro"), join(FIXTURE, "src", "pages", "faq.astro"));
  const r = spawnSync(join(ROOT, "node_modules", ".bin", "astro"), ["build"], { cwd: FIXTURE, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("canonical and og:url keep the SITE.url base path", () => {
  const h = readFileSync(join(FIXTURE, "dist", "index.html"), "utf8");
  assert.ok(
    h.includes(`rel="canonical" href="https://example.com/blog/"`),
    `canonical should keep the base path: ${h.match(/rel="canonical" href="[^"]*"/)}`
  );
  assert.ok(
    h.includes(`property="og:url" content="https://example.com/blog/"`),
    `og:url should keep the base path: ${h.match(/property="og:url" content="[^"]*"/)}`
  );
});

test("a page without an explicit path keeps the base path once", () => {
  const h = readFileSync(join(FIXTURE, "dist", "about", "index.html"), "utf8");
  assert.ok(
    h.includes(`rel="canonical" href="https://example.com/blog/about/"`),
    `canonical should not repeat the base: ${h.match(/rel="canonical" href="[^"]*"/)}`
  );
  assert.ok(
    h.includes(`property="og:url" content="https://example.com/blog/about/"`),
    `og:url should not repeat the base: ${h.match(/property="og:url" content="[^"]*"/)}`
  );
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

test("a page can name a canonical on another site", () => {
  const h = readFileSync(join(FIXTURE, "dist", "syndicated", "index.html"), "utf8");
  assert.equal(h.match(/rel="canonical" href="([^"]*)"/)[1], "https://other.example/original/");
  assert.equal(h.match(/property="og:url" content="([^"]*)"/)[1], "https://other.example/original/");
});

test("a path with accents or spaces is encoded in the canonical", () => {
  const h = readFileSync(join(FIXTURE, "dist", "accents", "index.html"), "utf8");
  assert.equal(h.match(/rel="canonical" href="([^"]*)"/)[1], "https://example.com/blog/caf%C3%A9%20con%20leche/");
  assert.equal(h.match(/property="og:url" content="([^"]*)"/)[1], "https://example.com/blog/caf%C3%A9%20con%20leche/");
});

test("a title can be a number", () => {
  const h = readFileSync(join(FIXTURE, "dist", "year", "index.html"), "utf8");
  assert.match(h, /<title>2026<\/title>/);
});

test("a title can be zero", () => {
  const h = readFileSync(join(FIXTURE, "dist", "zero", "index.html"), "utf8");
  assert.match(h, /<title>0<\/title>/);
});

test("a path that starts with // names another site", () => {
  const h = readFileSync(join(FIXTURE, "dist", "mirror", "index.html"), "utf8");
  assert.equal(h.match(/rel="canonical" href="([^"]*)"/)[1], "https://other.example/original/");
  assert.equal(h.match(/property="og:url" content="([^"]*)"/)[1], "https://other.example/original/");
});

test("a path can be a number or have spaces around it", () => {
  for (const [page, url] of [["number-path", "https://example.com/blog/404"], ["spaces", "https://example.com/blog/p/"]]) {
    const h = readFileSync(join(FIXTURE, "dist", page, "index.html"), "utf8");
    assert.equal(h.match(/rel="canonical" href="([^"]*)"/)[1], url);
  }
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
