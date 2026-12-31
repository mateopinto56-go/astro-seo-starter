[English](README.md) | Español

# astro-seo-starter

Una plantilla mínima de sitio estático con [Astro](https://astro.build) que ya trae los fundamentos técnicos de SEO conectados y probados. Escribes la dirección del sitio una sola vez y la compilación la pone en `robots.txt`, el sitemap, `llms.txt` y el enlace canonical de cada página. Con una panadería inventada:

![Terminal: site.config.mjs tiene la dirección y el nombre de Harbor Bakery. Tras npm run build, robots.txt lleva la dirección de su sitemap y llms.txt enlaza a su portada](docs/demo.gif)

Qué incluye:

- Un layout compartido con el título, la descripción, un solo enlace canonical, etiquetas Open Graph y un bloque JSON-LD: mira [lo que escribe el layout](#lo-que-escribe-el-layout).
- `robots.txt` y [`llms.txt`](https://llmstxt.org) producidos en la compilación a partir de `src/site.config.mjs` (endpoints estáticos).
- Un sitemap con la integración oficial `@astrojs/sitemap`.
- Un presupuesto de [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci) (`lighthouserc.json`): rendimiento y buenas prácticas de al menos 0.9, accesibilidad y SEO de al menos 0.95.
- Pruebas que compilan el sitio y revisan la salida (`tests/build.test.js`), y un flujo de CI que además ejecuta Lighthouse.

## Cómo usarla

```sh
git clone https://github.com/mateopinto56-go/astro-seo-starter.git my-site && cd my-site
npm ci
```

Edita `src/site.config.mjs` (`url`, `name`, `summary`, `lang`), escribe tu texto donde las páginas dicen `Replace this text` («cambia este texto») y usa estos scripts. Si el sitio vive en una subcarpeta, escríbela en `url` (`https://example.com/shop`): la `base` de Astro sale de ahí. Los buscadores solo leen el `robots.txt` de la raíz del dominio, así que en ese caso añade la línea `Sitemap:` al de la raíz.

- `npm run dev`: servidor local.
- `npm run build`: escribe el sitio en `dist/`, o [dice qué queda del ejemplo](#antes-de-publicar).
- `npm test`: compila y revisa `dist/`. Mientras `url` sea la del ejemplo compila igual, así que no publiques ese `dist/`.
- `npm run lighthouse`: revisión del presupuesto sobre `dist/`, así que ejecuta antes `npm test` o `npm run build` (necesita Chrome; define `CHROME_PATH` si no lo encuentra).

Node 22.23.4 o superior; Astro 7 no admite versiones impares como la 23. Añade cada página nueva a `PAGES` en `src/pages/llms.txt.ts`.

## Antes de publicar

Con la dirección de ejemplo en `url`, el enlace canonical de cada página le pide a Google que muestre `example.com` en lugar de tu página, y para Google ese enlace es [una señal fuerte](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls). Por eso `npm run build` se detiene antes de escribir nada y dice qué cambiar y dónde:

```text
Nothing was built: this site is not ready to publish. Change this first:

- src/site.config.mjs: url is "https://example.com". Write the address of your site: with this one, each page asks Google to show example.com instead.
- src/site.config.mjs: name is "Example Site". Write the name of your site: it is in the title of your home page.
- src/pages/about.astro:11 says "Replace this text: who runs this site, what it covers and how to get in touch with the team."
- src/pages/about.astro:13 says "Replace this text with your own content."
- src/site.config.mjs:6 says "Replace this text: what this site is and who it is for."
```

También se detiene con una dirección que solo funciona en tu equipo, como `localhost`, y con una que empieza por `http://`. Busca `Replace this text` en los archivos de Astro, Markdown, HTML, JSON y código de `src/`, así que puedes dejar esas palabras donde falte un texto tuyo. No puede saber si una dirección es de verdad la tuya o tiene una errata, y no compara los títulos ni las descripciones de tus páginas. `npm run dev` nunca se detiene por esto.

## Lo que escribe el layout

- `src/layouts/Base.astro` escribe `<title>`, meta descripción, un solo `rel=canonical` absoluto y `lang`.
- El enlace canonical es la dirección de la propia página. Pasa `path` al layout solo cuando el original sea otra página.
- Etiquetas Open Graph: título, descripción, URL y tipo. No hay `og:image`, así que añade la tuya.
- Un bloque JSON-LD, por defecto `WebSite`. Cada página puede pasar el suyo: ver `src/pages/about.astro` para un `BreadcrumbList` y `examples/page-with-faq.example.astro` para `FAQPage`.
- El ejemplo de `FAQPage` muestra también las preguntas en la página, porque Google pide que el contenido marcado sea visible.
- Google dejó de mostrar los resultados enriquecidos de FAQ en mayo de 2026.

## Para quién es `llms.txt`

`llms.txt` es para otros servicios: [Google dice](https://developers.google.com/search/updates) que no lo necesita para la Búsqueda y que ni mejora ni empeora la posición.

## Reglas y fuentes

Las comprobaciones siguen documentación pública: el formato de llms.txt de <https://llmstxt.org>, los datos estructurados de <https://schema.org> y Google Search Central (datos estructurados, URL canónicas, robots.txt, sitemaps), y la documentación de Astro para endpoints y la integración del sitemap. Las pruebas revisan que la portada y la página "about" tengan las etiquetas esperadas y que su JSON-LD sea JSON válido con contexto de schema.org. No validan todo el HTML ni las propiedades que pide cada tipo, y no predicen posicionamiento ni citas. Para un conjunto más amplio de comprobaciones sobre cualquier sitio construido, mira el repositorio hermano `web-release-gates`.

## También en este repositorio

- [`astro-hreflang`](tools/astro-hreflang/README.es.md): integración de Astro que escribe los enlaces `hreflang` de cada página, con direcciones traducidas.
- [`schema-negocio-local-es`](tools/schema-negocio-local-es/README.es.md): escribe y comprueba los datos estructurados de un negocio local, con el horario en español.

## Licencia

MIT, ver [LICENSE](LICENSE).

---

¿Lo quieres montado en tu equipo o negocio? → [Lo instalamos por ti](https://github.com/mateopinto56-go/agent-ops-toolkit/blob/main/docs/lo-instalamos.md?utm_source=github&utm_medium=readme&utm_campaign=astro-seo-starter)
