// Pure functions: no Astro, no I/O. Everything the tests cover lives here.

const TRAILING = ['always', 'never', 'ignore'];

/**
 * True for a well-formed BCP 47 tag such as "es", "pt-BR" or "zh-Hant-TW".
 * The language subtag must be 2-3 letters (ISO 639-1 or 639-2), as hreflang expects;
 * Intl alone would also accept 5-8 letter subtags such as "english".
 */
export function isValidBcp47(tag) {
  if (typeof tag !== 'string' || tag === '' || /^x-/i.test(tag) || /^(und|root)$/i.test(tag)) return false;
  if (!/^[a-z]{2,3}(?:-|$)/i.test(tag)) return false;
  try {
    return Intl.getCanonicalLocales(tag).length === 1;
  } catch {
    return false;
  }
}

/**
 * locales: ["en", "es"] or { en: "en-US", es: "es-ES" }.
 * Key = URL prefix (folder in src/pages), value = hreflang (BCP 47).
 */
export function normalizeLocales(locales) {
  const entries = Array.isArray(locales) ? locales.map((l) => [l, l]) : Object.entries(locales ?? {});
  if (entries.length === 0) throw new Error('hreflang: "locales" must not be empty');
  const map = {};
  for (const [prefix, tag] of entries) {
    if (typeof prefix !== 'string' || prefix === '' || prefix.includes('/')) {
      throw new Error(`hreflang: invalid locale path "${prefix}"`);
    }
    if (!isValidBcp47(tag)) throw new Error(`hreflang: "${tag}" is not a valid BCP 47 tag`);
    map[prefix] = Intl.getCanonicalLocales(tag)[0];
  }
  return map;
}

// Same form as Astro.url.pathname: percent-encoded and without empty segments.
const clean = (path) => new URL(`http://x/${path}`).pathname.split('/').filter(Boolean).join('/');

function formatPath(path, trailingSlash) {
  if (trailingSlash === 'always') return path.endsWith('/') ? path : `${path}/`;
  return path.length > 1 ? path.replace(/\/+$/, '') : path;
}

/**
 * Returns [{ hreflang, href }]: one per locale, plus x-default.
 * The same set comes out for every localized version of a page, so the
 * alternates are reciprocal by construction.
 *
 * pathname: current URL path, e.g. "/es/contacto/".
 * slugs: { "contact": { es: "contacto", fr: "nous-contacter" } }
 *   Key = path in the default locale. A locale with no entry reuses the key.
 */
export function hreflangLinks({
  site,
  locales,
  defaultLocale,
  pathname,
  slugs = {},
  trailingSlash = 'always',
  prefixDefaultLocale = false,
  xDefault = true,
}) {
  const map = normalizeLocales(locales);
  if (!Object.hasOwn(map, defaultLocale)) throw new Error(`hreflang: defaultLocale "${defaultLocale}" is not in locales`);
  if (!TRAILING.includes(trailingSlash)) throw new Error(`hreflang: invalid trailingSlash "${trailingSlash}"`);
  let base;
  try {
    base = new URL(site);
  } catch {
    throw new Error('hreflang: "site" must be an absolute http(s) URL');
  }
  if (!/^https?:$/.test(base.protocol)) throw new Error('hreflang: "site" must be an absolute http(s) URL');
  const basePath = base.pathname.replace(/\/+$/, '');

  // Astro.url.pathname includes the base path ("/docs/es/..."); drop it before matching locales.
  let local = `/${clean(pathname)}`;
  if (basePath && (local === basePath || local.startsWith(`${basePath}/`))) local = local.slice(basePath.length);
  const segments = local.split('/').filter(Boolean);
  const hasLocale = segments.length > 0 && Object.hasOwn(map, segments[0]); // not "in": /constructor/ is a page
  const current = hasLocale ? segments[0] : defaultLocale;
  const rest = (hasLocale ? segments.slice(1) : segments).join('/');
  const key = Object.keys(slugs).find((k) => clean(slugs[k][current] ?? k) === rest) ?? rest;

  const urlFor = (locale) => {
    const slug = (Object.hasOwn(slugs, key) ? slugs[key]?.[locale] : undefined) ?? key;
    const prefix = locale === defaultLocale && !prefixDefaultLocale ? '' : locale;
    const path = formatPath(`${basePath}/${clean([prefix, slug].filter(Boolean).join('/'))}`, trailingSlash);
    return base.origin + (path === '' ? '/' : path);
  };

  const links = Object.keys(map).map((locale) => ({ hreflang: map[locale], href: urlFor(locale) }));
  if (xDefault) links.push({ hreflang: 'x-default', href: urlFor(defaultLocale) });
  return links;
}
