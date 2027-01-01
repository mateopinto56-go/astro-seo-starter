English | [Español](README.es.md)

# astro-seo-starter

A minimal [Astro](https://astro.build) static-site template with the technical SEO basics already wired and tested. You write the address of the site once, and the build puts it in `robots.txt`, the sitemap, `llms.txt` and the canonical link of each page. With a made-up bakery:

![Terminal: site.config.mjs has the address and the name of Harbor Bakery. After npm run build, robots.txt has the address of its sitemap and llms.txt links to its home page](docs/demo.gif)

What it includes:

- A shared layout with the title, the description, one canonical link, Open Graph tags and a JSON-LD block: see [what the layout writes](#what-the-layout-writes).
- `robots.txt` and [`llms.txt`](https://llmstxt.org) produced at build time from `src/site.config.mjs` (static endpoints).
- A sitemap through the official `@astrojs/sitemap` integration.
- A [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci) budget (`lighthouserc.json`): performance and best-practices at least 0.9, accessibility and SEO at least 0.95.
- Tests that build the site and check the output (`tests/build.test.js`), and a CI workflow that also runs Lighthouse.

## Use it

```sh
git clone https://github.com/mateopinto56-go/astro-seo-starter.git my-site && cd my-site
npm ci
```

Edit `src/site.config.mjs` (`url`, `name`, `summary`, `lang`), write your own text where the pages say `Replace this text`, and use these scripts. If the site lives in a subfolder, write it in `url` (`https://example.com/shop`): the Astro `base` comes from there. Crawlers only read `robots.txt` at the root of the domain, so in that case add the `Sitemap:` line to the one at the root.

- `npm run dev`: local server.
- `npm run build`: writes the site to `dist/`, or [says what is left of the sample](#before-you-publish).
- `npm test`: builds and checks `dist/`. While `url` is the one of the sample it builds anyway, so do not publish that `dist/`.
- `npm run lighthouse`: budget check on `dist/`, so run `npm test` or `npm run build` first (needs Chrome; set `CHROME_PATH` if it is not found).

Node 22.23.4 or newer; Astro 7 does not support odd-numbered versions such as 23. Add each new page to `PAGES` in `src/pages/llms.txt.ts`.

## Before you publish

With the sample address in `url`, the canonical link of each page asks Google to show `example.com` instead of your page, and for Google that link is [a strong signal](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls). So `npm run build` stops before it writes anything, and says what to change and where:

```text
Nothing was built: this site is not ready to publish. Change this first:

- src/site.config.mjs: url is "https://example.com". Write the address of your site: with this one, each page asks Google to show example.com instead.
- src/site.config.mjs: name is "Example Site". Write the name of your site: it is in the title of your home page.
- src/pages/about.astro:11 says "Replace this text: who runs this site, what it covers and how to get in touch with the team."
- src/pages/about.astro:13 says "Replace this text with your own content."
- src/site.config.mjs:6 says "Replace this text: what this site is and who it is for."
```

It also stops with an address that only works on your computer, such as `localhost`, and with one that starts with `http://`. It looks for `Replace this text` in the Astro, Markdown, HTML, JSON and script files of `src/`, so you can leave those words wherever a text of yours is missing. It cannot tell whether an address is really yours or has a typo, and it does not compare the titles or the descriptions of your pages. `npm run dev` never stops for this.

## What the layout writes

- `src/layouts/Base.astro` writes `<title>`, meta description, one absolute `rel=canonical` and `lang`.
- The canonical link is the address of the page itself. Pass `path` to the layout only when the original is another page.
- Open Graph tags: title, description, URL and type. There is no `og:image`, so add yours.
- A JSON-LD block, `WebSite` by default. Pages can pass their own: see `src/pages/about.astro` for a `BreadcrumbList` and `examples/page-with-faq.example.astro` for `FAQPage`.
- The `FAQPage` example also shows the questions on the page, because Google asks that marked-up content be visible. Google stopped showing FAQ rich results in May 2026.

## Who `llms.txt` is for

`llms.txt` is for other services: [Google says](https://developers.google.com/search/updates) it does not need it for Search and that it neither helps nor hurts rankings.

## Rules and sources

The checks follow public documentation: the llms.txt format from <https://llmstxt.org>, structured data from <https://schema.org> and Google Search Central (structured data, canonical URLs, robots.txt, sitemaps), and Astro's own docs for endpoints and the sitemap integration. The tests check that the home and about pages have the expected tags and that their JSON-LD is valid JSON with a schema.org context. They do not validate the full HTML or the properties each schema type needs, and they do not predict rankings or citations. For a broader set of checks over any built site see the companion `web-release-gates` repository.

## Also in this repository

- [`astro-hreflang`](tools/astro-hreflang/README.md): Astro integration that writes the `hreflang` links of each page, with translated addresses.
- [`schema-negocio-local-es`](tools/schema-negocio-local-es/README.md): write and check the structured data of a local business, with opening hours in Spanish.

## License

MIT, see [LICENSE](LICENSE).

---

Want it set up for you? → [We install it for you](https://github.com/mateopinto56-go/agent-ops-toolkit/blob/main/docs/lo-instalamos.md?utm_source=github&utm_medium=readme&utm_campaign=astro-seo-starter)
