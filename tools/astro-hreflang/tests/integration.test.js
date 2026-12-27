import { test } from 'node:test';
import assert from 'node:assert/strict';
import hreflang from '../src/index.js';
import { hreflangLinks } from '../src/links.js';

const options = { locales: ['en', 'es'], defaultLocale: 'en', slugs: { contact: { es: 'contacto' } } };

// What Astro does with the integration: give it the resolved config and load the virtual module.
function links(config, pathname, extra = {}) {
  let plugin;
  hreflang({ ...options, ...extra }).hooks['astro:config:setup']({
    config: { site: 'https://example.com', base: '/', trailingSlash: 'ignore', build: { format: 'directory' }, ...config },
    updateConfig: (c) => { [plugin] = c.vite.plugins; },
  });
  const resolved = JSON.parse(plugin.load(plugin.resolveId('virtual:astro-hreflang')).replace('export default ', ''));
  return hreflangLinks({ ...resolved, pathname }).map((l) => l.href);
}

test('with the default Astro config the links end in a slash, like the built pages', () => {
  assert.deepEqual(links({}, '/es/contacto/'), ['https://example.com/contact/', 'https://example.com/es/contacto/', 'https://example.com/contact/']);
  assert.equal(links({ trailingSlash: 'never' }, '/contact')[0], 'https://example.com/contact');
  assert.equal(links({}, '/contact/', { trailingSlash: 'never' })[0], 'https://example.com/contact');
});

test('the Astro base path is part of the links', () => {
  for (const base of ['/docs', '/docs/']) {
    assert.deepEqual(links({ base }, '/docs/es/contacto/').slice(0, 2), ['https://example.com/docs/contact/', 'https://example.com/docs/es/contacto/']);
  }
  assert.equal(links({ base: '/docs', site: 'https://example.com/docs/' }, '/docs/contact/')[0], 'https://example.com/docs/contact/');
});
