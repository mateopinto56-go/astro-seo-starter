import { hreflangLinks } from "astro-hreflang/links";

const links = hreflangLinks({
  site: "https://example.com",
  locales: { en: "en-US", es: "es-ES", fr: "fr-CA" },
  defaultLocale: "en",
  slugs: { contact: { es: "contacto", fr: "nous-contacter" } },
  pathname: "/es/contacto/",
});
for (const l of links) console.log(l.hreflang.padEnd(10), l.href);
