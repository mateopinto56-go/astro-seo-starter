# Changelog

What changed in each release, newest first. Versions follow [Semantic Versioning](https://semver.org).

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
