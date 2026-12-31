# Changelog

What changed in each release, newest first. Versions follow [Semantic Versioning](https://semver.org).

## [v0.3.0](https://github.com/mateopinto56-go/astro-seo-starter/releases/tag/v0.3.0) - 2027-01-01

The build stops while the site still has the sample values of the template. Until now a site with `https://example.com` in `url` was built without a word, and the canonical link of each page asked Google to show `example.com` instead of that site.

### What changes

- `npm run build` stops before it writes anything, and lists what to change with its file: the sample address, the sample name, and each `Replace this text` left in `src/`. It also stops with an address that only works on your computer, that starts with `http://`, or that has a query or a fragment. `npm run dev` does not stop for this.
- An address without `https://` in front gave `Invalid URL`. Now the message says how to write it.
- A copy of `about.astro` or of the FAQ example kept the address of the original in its canonical link, so the new page asked Google to show the old one. The sample pages no longer write their own address.
- The description of the home page is your `summary` and nothing else. It ended with a sentence of the template, in English in every site.

### What you need to do

A site made from an earlier version does not change by itself. Look at three things in it:

- `url` in `src/site.config.mjs` is the address of your site, with `https://`.
- No page has the `path` of another one: `grep -rn "path=" src/pages` lists them. A page that is an original does not need `path`.
- `src/pages/index.astro` does not say "Start here to find the main pages of the site", unless you want it.

To have the check there too, copy `scripts/sample-check.mjs` and the two lines of `astro.config.mjs` that use it, with their `import`.

If a script of yours builds the template as it comes, set `SAMPLE_SITE=1` in it.

## [v0.2.1](https://github.com/mateopinto56-go/astro-seo-starter/releases/tag/v0.2.1) - 2027-01-01

Fixes the `hreflang` links of a page at `/constructor/`, a common address for a builder's site in Spanish. `astro-hreflang` took the name for a language, so the links of that page went to the home page of each language. The same happened with a page at `/toString/`. In a site with Icelandic (`is`), the link to that language was also broken.

If you installed `astro-hreflang` from a clone of this repository, run `git pull` in the clone and build your site again. The template and its other tool do not change, but both tools have more tests.

## [v0.2.0](https://github.com/mateopinto56-go/astro-seo-starter/releases/tag/v0.2.0) - 2026-12-30

- New: [`astro-hreflang`](tools/astro-hreflang/README.md), an Astro integration that writes the `hreflang` links of each page, with translated addresses. It does not check that the translation exists: a page without one still gets links to every language.
- New: [`schema-negocio-local-es`](tools/schema-negocio-local-es/README.md) writes and checks the structured data of a local business, with opening hours in Spanish. The template uses neither of the two until you install it.
- The template installs `domutils` 4 instead of 3, which has 12 published security alerts as of 29 December 2026. A site made from v0.1.1 does not change by itself: copy the `overrides` of [`package.json`](package.json) and run `npm install`.
- The README opens with a recording of what a build writes.

## [v0.1.1](https://github.com/mateopinto56-go/astro-seo-starter/releases/tag/v0.1.1) - 2026-12-23

Fixes the structured data and the URLs of the template. Sites made from v0.1.0 have the same problems: this is a template, so an update does not reach them by itself.

### What was wrong

- JSON-LD was written without escaping `<`. A text with `</script>` in it could close the block and add its own HTML to the page. It matters if that text comes from other people, for example from a CMS or from reviews.
- With the site in a subfolder, such as `https://example.com/shop`, the canonical link, the header links and the sitemap pointed to the root of the domain.
- A `url` that ended in a slash gave addresses with two slashes in `robots.txt` and `llms.txt`.

### What changes

- `<` is escaped in the JSON-LD.
- The subfolder is read from `url` in `src/site.config.mjs`, and every address keeps it.
- The build stops if a page has no title or description, and names the page.
- The FAQ example shows its questions and answers on the page, not only in the JSON-LD.
- css-what is now 8.1.0, to clear three Dependabot alerts.

### What you need to do

- If your site is already running, copy the line with `application/ld+json` from `src/layouts/Base.astro`. That is the escaping.
- For a site in a subfolder, copy `src/layouts/Base.astro`, `src/url.mjs` and `astro.config.mjs`. If you have edited the first or the last one, copy only the lines that changed.
- If your `url` ends in a slash, remove that slash. You do not need to copy anything else.
- If you wrote the subfolder in `path` yourself, take it out when you copy the new files. With `https://example.com/shop` as `url`, `path="/shop/p/"` would now give `/shop/shop/p/`; write `path="/p/"`. A full address, such as `https://other.example/original/`, still works as it is. The same goes for `path={Astro.url.pathname}`: remove the prop, because that is the default.

One limit: `url` must not have a query. With `https://example.com/?x=1` the canonical link comes out wrong; v0.1.0 ignored that part.

Thanks to @shazeus for making the build tests follow the site configuration.

## [v0.1.0](https://github.com/mateopinto56-go/astro-seo-starter/releases/tag/v0.1.0) - 2026-12-11

### What's Changed
- Enable Dependabot and fix test command on Node 22 ([#1](https://github.com/mateopinto56-go/astro-seo-starter/pull/1))
- Add CONTRIBUTING guide ([#4](https://github.com/mateopinto56-go/astro-seo-starter/pull/4))
- chore(deps): bump actions/setup-node from 4 to 7 by dependabot[bot] ([#3](https://github.com/mateopinto56-go/astro-seo-starter/pull/3))
- chore(deps): bump actions/checkout from 4 to 7 by dependabot[bot] ([#2](https://github.com/mateopinto56-go/astro-seo-starter/pull/2))
- docs: add FUNDING.yml and an install-for-you link ([#22](https://github.com/mateopinto56-go/astro-seo-starter/pull/22))
