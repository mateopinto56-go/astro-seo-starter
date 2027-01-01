import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import sampleCheck, { address, problems } from "../scripts/sample-check.mjs";

const folder = (name) => new URL(`./fixtures/sample-text/${name}/`, import.meta.url);
const [LEFT, DONE] = ["left", "done"].map(folder);
const OWN = { url: "https://harborbakery.example", name: "Harbor Bakery", summary: "Bread and pastries on Harbor Street.", lang: "en" };
const found = (site) => problems({ ...OWN, ...site }, fileURLToPath(DONE));
const run = (command, site, root) => sampleCheck(site).hooks["astro:config:setup"]({ command, config: { root } });

test("an address of your own is fine", () => {
  for (const url of [OWN.url, "https://harborbakery.example/shop/", "https://www.harborbakery.example", "https://my-example.example", "https://example.example", "https://contest.example", "https://caf%C3%A9.example", "https://café.example", "HTTPS://Harborbakery.example"]) assert.deepEqual(found({ url }), [], url);
});

test("the address of the template or of your computer is not", () => {
  for (const url of ["https://example.com", "https://example.com/shop", "https://www.example.com/", "https://EXAMPLE.org", "https://localhost:4321", "http://localhost:4321", "https://bakery.test", "https://bakery.local", "https://harborbakery"]) {
    const list = found({ url });
    assert.equal(list.length, 1, url);
    assert.ok(list[0].startsWith(`src/site.config.mjs: url is "${url}". Write the address of your site`), list[0]);
  }
});

test("an http address, a query and a fragment are named", () => {
  assert.match(found({ url: "http://harborbakery.example" }).join(), /^src\/site\.config\.mjs: url is "http:\/\/harborbakery\.example"\. Write it with https:\/\//);
  assert.match(found({ url: "https://harborbakery.example/?x=1" }).join(), /Take out "\?x=1"/);
  assert.match(found({ url: "https://harborbakery.example/#top" }).join(), /Take out "#top"/);
});

test("an address that is not a whole address says how to write it, also in npm run dev", () => {
  for (const url of ["harborbakery.example", "www.harborbakery.example/shop", "https://", "//harborbakery.example", "harborbakery.example:443", "", undefined]) {
    assert.throws(() => address(url), { message: `src/site.config.mjs: url is "${url ?? ""}". Write the whole address, with https:// at the start, such as https://www.your-domain.com` });
  }
  assert.equal(address("https://harborbakery.example/shop").pathname, "/shop");
});

test("the sample name, and no name, are named", () => {
  for (const name of ["Example Site", "", "  ", undefined]) assert.match(found({ name }).join(), /^src\/site\.config\.mjs: name is ".*"\. Write the name of your site/);
  for (const name of ["Example Site Tours", 360]) assert.deepEqual(found({ name }), []);
});

test("each sample text that is left has its file and its line", () => {
  assert.deepEqual(problems(OWN, fileURLToPath(LEFT)), [
    'src/pages/menu.astro:5 says "Replace this text with your own content."',
    'src/team.md:3 says "Replace this text: who bakes the bread."',
  ]);
});

test("only a build stops", () => {
  const { SAMPLE_SITE } = process.env;
  delete process.env.SAMPLE_SITE;
  try {
    assert.throws(() => run("build", OWN, LEFT), /^Error: \nNothing was built[\s\S]*\n- src\/pages\/menu\.astro:5 /);
    run("build", OWN, DONE);
    run("dev", OWN, LEFT);
    run("preview", OWN, LEFT);
  } finally {
    if (SAMPLE_SITE) process.env.SAMPLE_SITE = SAMPLE_SITE;
  }
});
