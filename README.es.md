[English](README.md) | Español

# astro-seo-starter

Una plantilla mínima de sitio estático con [Astro](https://astro.build) que ya trae los fundamentos técnicos de SEO conectados y probados:

- Un layout compartido (`src/layouts/Base.astro`) con `<title>`, meta descripción, un solo `rel=canonical` absoluto, etiquetas Open Graph, `lang` y un bloque JSON-LD (por defecto `WebSite`; cada página puede pasar el suyo: ver `src/pages/about.astro` para un `BreadcrumbList` y `examples/page-with-faq.example.astro` para `FAQPage`).
- `robots.txt` y [`llms.txt`](https://llmstxt.org) producidos en la compilación a partir de `src/site.config.mjs` (endpoints estáticos).
- Un sitemap con la integración oficial `@astrojs/sitemap`.
- Un presupuesto de [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci) (`lighthouserc.json`): rendimiento y buenas prácticas de al menos 0.9, accesibilidad y SEO de al menos 0.95.
- Pruebas que compilan el sitio y revisan la salida (`tests/build.test.js`), y un flujo de CI que además ejecuta Lighthouse.

## Cómo usarla

```sh
git clone <este repositorio> my-site && cd my-site
npm ci
# edita src/site.config.mjs (url, name, summary, lang)
npm run dev          # servidor local
npm test             # compila y revisa dist/
npm run lighthouse   # revisión del presupuesto (necesita Chrome; define CHROME_PATH si no lo encuentra)
```

Node 22.23.4 o superior (Astro 7). Añade cada página nueva a `PAGES` en `src/pages/llms.txt.ts`.

## Reglas y fuentes

Las comprobaciones siguen documentación pública: el formato de llms.txt de <https://llmstxt.org>, los datos estructurados de <https://schema.org> y Google Search Central (datos estructurados, URL canónicas, robots.txt, sitemaps), y la documentación de Astro para endpoints y la integración del sitemap. Las pruebas verifican que el marcado esté **bien formado**; no predicen posicionamiento ni citas. Para un conjunto más amplio de comprobaciones sobre cualquier sitio construido, mira el repositorio hermano `web-release-gates`.

## Licencia

MIT, ver [LICENSE](LICENSE).

---

¿Lo quieres montado en tu equipo o negocio? → [Lo instalamos por ti](https://github.com/mateopinto56-go/agent-ops-toolkit/blob/main/docs/lo-instalamos.md?utm_source=github&utm_medium=readme&utm_campaign=astro-seo-starter)
