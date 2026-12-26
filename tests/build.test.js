import test, { before } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE } from "../src/site.config.mjs";
import { abs } from "../src/url.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
// The canonical and the sitemap write accents and capitals in the domain the way URL does.
const full = (route) => new URL(abs(SITE.url, route)).href;
const read = (p) => readFileSync(join(ROOT, "dist", p), "utf8");

before(() => {
  const r = spawnSync("npx", ["astro", "build"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("the home and about pages have title, description, one canonical, one h1 and lang", () => {
  for (const [file, route] of [["index.html", "/"], ["about/index.html", "/about/"]]) {
    const h = read(file);
    assert.ok(h.includes(`<html lang="${SITE.lang}"`));
    assert.match(h, /<title>[^<]{10,}<\/title>/);
    assert.match(h, /<meta name="description" content="[^"]{50,}"/);
    assert.equal((h.match(/rel="canonical"/g) || []).length, 1);
    assert.ok(h.includes(`href="${full(route)}"`));
    for (const p of ["title", "description", "type"]) assert.match(h, new RegExp(`property="og:${p}" content="[^"]+"`));
    assert.equal((h.match(/<h1[ >]/g) || []).length, 1);
  }
});

test("JSON-LD blocks are valid JSON with a schema.org context", () => {
  for (const file of ["index.html", "about/index.html"]) {
    const blocks = [...read(file).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.equal(blocks.length, 1);
    const data = JSON.parse(blocks[0][1]);
    assert.equal(data["@context"], "https://schema.org");
    assert.ok(data["@type"]);
  }
});

test("robots.txt points at the sitemap and the sitemap exists", () => {
  const sitemap = abs(SITE.url, "/sitemap-index.xml");
  assert.ok(read("robots.txt").split(/\r?\n/).includes(`Sitemap: ${sitemap}`));
  assert.ok(existsSync(join(ROOT, "dist", "sitemap-index.xml")));
  assert.ok(read("sitemap-0.xml").includes(`<loc>${full("/about/")}</loc>`));
});

test("llms.txt follows the llmstxt.org format", () => {
  const t = read("llms.txt");
  assert.match(t, /^# .+\n\n> .+\n/);
  assert.match(t, /^## .+$/m);
  const links = t.split("\n").filter((l) => l.startsWith("- "));
  assert.ok(links.length >= 1);
  for (const l of links) assert.match(l, /^- \[[^\]]+\]\(https:\/\/[^)]+\)(: .+)?$/);
});

test("llms.txt lists every page of the sitemap", () => {
  const pages = [...read("sitemap-0.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const listed = new Set([...read("llms.txt").matchAll(/\]\(([^)]+)\)/g)].map((m) => new URL(m[1]).href));
  assert.deepEqual(pages.filter((u) => !listed.has(u)), [], "add these pages to PAGES in src/pages/llms.txt.ts");
});
