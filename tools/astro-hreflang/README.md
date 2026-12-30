# astro-hreflang

Astro integration that writes `<link rel="alternate" hreflang>` tags in the `<head>`, with localized slugs and `x-default`. No runtime dependencies.

[Leer en español](README.es.md)

## See it

![Terminal: for the Spanish contact page, the script prints one address per language, with its translated name, and the default one](docs/demo.gif)

## Why

`@astrojs/sitemap` can already list hreflang alternates **inside the sitemap** (its `i18n` option), but Astro does not write them in the page `<head>`. In the i18n routing discussion ([withastro/roadmap#795](https://github.com/withastro/roadmap/discussions/795)) users asked for alternate URLs with translated slugs (`/about` and `/es/sobre-nosotros`) so the head links could be generated; it is not built in. This package covers only that gap.

Sources: [@astrojs/sitemap i18n option](https://docs.astro.build/en/guides/integrations-guide/sitemap/#i18n), [Google: localized versions of your pages](https://developers.google.com/search/docs/specialty/international/localized-versions).

## Install

```sh
git clone https://github.com/mateopinto56-go/astro-seo-starter.git
npm install ./astro-seo-starter/tools/astro-hreflang
```

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import hreflang from 'astro-hreflang';

export default defineConfig({
  site: 'https://example.com',
  integrations: [
    hreflang({
      locales: { en: 'en-US', es: 'es-ES', fr: 'fr-CA' }, // URL prefix -> hreflang (BCP 47)
      defaultLocale: 'en',
      slugs: { contact: { es: 'contacto', fr: 'nous-contacter' } },
    }),
  ],
});
```

```astro
---
// src/layouts/Base.astro
import Hreflang from 'astro-hreflang/Hreflang.astro';
---
<head>
  <Hreflang />
</head>
```

On `/es/contacto/` this renders:

```html
<link rel="alternate" hreflang="en-US" href="https://example.com/contact/">
<link rel="alternate" hreflang="es-ES" href="https://example.com/es/contacto/">
<link rel="alternate" hreflang="fr-CA" href="https://example.com/fr/nous-contacter/">
<link rel="alternate" hreflang="x-default" href="https://example.com/contact/">
```

Every localized version of a page gets the same set, so the links are reciprocal and self-referencing, as Google requires.

## Options

| Option | Default | Notes |
|---|---|---|
| `locales` | required | Array (`['en', 'es']`) or object `{ prefix: 'bcp47-tag' }`. Tags are validated and canonicalized (`pt-br` becomes `pt-BR`). |
| `defaultLocale` | required | Must be a key of `locales`. Served without prefix unless `prefixDefaultLocale` is true. |
| `site` | `config.site` | Absolute http(s) URL. Astro's `base` is added when the URL has no path of its own. |
| `slugs` | `{}` | `{ defaultPath: { locale: localizedPath } }`. A locale without an entry reuses the default path. |
| `trailingSlash` | `config.trailingSlash` or `'always'` | `'always'`, `'never'` or `'ignore'`. Astro's `'ignore'` counts as `'always'` with the default `build.format`. |
| `prefixDefaultLocale` | `config.i18n.routing.prefixDefaultLocale` or `false` | |
| `xDefault` | `true` | Set to `false` to omit `x-default`. |

The pure function `hreflangLinks({ ...options, pathname })` is exported from `astro-hreflang/links` if you need the list without the component.

## Limits

- It does not check that the page exists in every language: a page without a translation still gets links to all of them.
- `build.format: 'file'` does not work: the links do not match the addresses of the pages.

## Tests

From the root of the repository, because the tests build a page with Astro:

```sh
npm ci
node --test tools/astro-hreflang/tests/*.test.js
```

## License

MIT, see [LICENSE](../../LICENSE).
