import { hreflangLinks, normalizeLocales } from './links.js';

export { hreflangLinks, isValidBcp47, normalizeLocales } from './links.js';

const VIRTUAL = 'virtual:astro-hreflang';

/**
 * hreflang({ locales, defaultLocale, site, slugs? })
 * Validates the options at startup and hands them to <Hreflang /> through a
 * virtual module. Astro itself does not write hreflang in the <head>.
 */
export default function hreflang(options = {}) {
  return {
    name: 'astro-hreflang',
    hooks: {
      'astro:config:setup': ({ config, updateConfig }) => {
        let site = options.site ?? config.site;
        const base = config.base ?? '/';
        if (base !== '/' && URL.canParse(site) && new URL(site).pathname === '/') site = new URL(base, site).href;
        // 'ignore' with the default build format writes /page/index.html, so the real address ends in a slash.
        const trailing = config.trailingSlash === 'ignore' && config.build?.format === 'directory' ? 'always' : config.trailingSlash;
        const resolved = {
          slugs: {},
          xDefault: true,
          ...options,
          site,
          trailingSlash: options.trailingSlash ?? trailing ?? 'always',
          prefixDefaultLocale: options.prefixDefaultLocale ?? config.i18n?.routing?.prefixDefaultLocale ?? false,
        };
        normalizeLocales(resolved.locales);
        hreflangLinks({ ...resolved, pathname: '/' }); // fail early on bad options
        updateConfig({
          vite: {
            plugins: [
              {
                name: 'astro-hreflang-config',
                resolveId: (id) => (id === VIRTUAL ? `\0${VIRTUAL}` : undefined),
                load: (id) => (id === `\0${VIRTUAL}` ? `export default ${JSON.stringify(resolved)}` : undefined),
              },
            ],
          },
        });
      },
    },
  };
}
