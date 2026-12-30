# astro-hreflang

Integración de Astro que pone las etiquetas `<link rel="alternate" hreflang>` en el `<head>`, con slugs traducidos y `x-default`. Sin dependencias en tiempo de ejecución.

[Read in English](README.md)

## Míralo

![Terminal: para la página de contacto en español, imprime una dirección por idioma, con su nombre traducido, y la dirección por defecto](docs/demo.gif)

## Por qué

`@astrojs/sitemap` ya puede listar las alternativas hreflang **dentro del sitemap** (opción `i18n`), pero Astro no las escribe en el `<head>` de la página. En la discusión sobre rutas i18n ([withastro/roadmap#795](https://github.com/withastro/roadmap/discussions/795)) se pidió poder obtener las URL alternativas con slugs traducidos (`/about` y `/es/sobre-nosotros`) para generar esos enlaces; no viene incluido. Este paquete cubre solo ese hueco.

Fuentes: [opción i18n de @astrojs/sitemap](https://docs.astro.build/en/guides/integrations-guide/sitemap/#i18n), [Google: versiones localizadas de tus páginas](https://developers.google.com/search/docs/specialty/international/localized-versions).

## Instalación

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
      locales: { en: 'en-US', es: 'es-ES', fr: 'fr-CA' }, // prefijo de URL -> hreflang (BCP 47)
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

En `/es/contacto/` genera:

```html
<link rel="alternate" hreflang="en-US" href="https://example.com/contact/">
<link rel="alternate" hreflang="es-ES" href="https://example.com/es/contacto/">
<link rel="alternate" hreflang="fr-CA" href="https://example.com/fr/nous-contacter/">
<link rel="alternate" hreflang="x-default" href="https://example.com/contact/">
```

Todas las versiones de una página reciben el mismo conjunto, así que los enlaces son recíprocos y se incluyen a sí mismos, como pide Google.

## Opciones

| Opción | Por defecto | Notas |
|---|---|---|
| `locales` | obligatoria | Array (`['en', 'es']`) u objeto `{ prefijo: 'etiqueta-bcp47' }`. Las etiquetas se validan y se normalizan (`pt-br` pasa a `pt-BR`). |
| `defaultLocale` | obligatoria | Tiene que ser una clave de `locales`. Va sin prefijo salvo que `prefixDefaultLocale` sea true. |
| `site` | `config.site` | URL http(s) absoluta. Se le añade el `base` de Astro si no trae ruta propia. |
| `slugs` | `{}` | `{ rutaPorDefecto: { idioma: rutaTraducida } }`. Un idioma sin entrada reutiliza la ruta por defecto. |
| `trailingSlash` | `config.trailingSlash` o `'always'` | `'always'`, `'never'` o `'ignore'`. El `'ignore'` de Astro cuenta como `'always'` con el `build.format` de fábrica. |
| `prefixDefaultLocale` | `config.i18n.routing.prefixDefaultLocale` o `false` | |
| `xDefault` | `true` | `false` para no emitir `x-default`. |

La función pura `hreflangLinks({ ...opciones, pathname })` se exporta desde `astro-hreflang/links` por si quieres la lista sin el componente.

## Límites

- No comprueba que la página exista en cada idioma: una página sin traducir también recibe enlaces a todos.
- `build.format: 'file'` no funciona: los enlaces no coinciden con las direcciones de las páginas.

## Pruebas

Desde la raíz del repositorio, porque las pruebas construyen una página con Astro:

```sh
npm ci
node --test tools/astro-hreflang/tests/*.test.js
```

## Licencia

MIT, ver [LICENSE](../../LICENSE).
