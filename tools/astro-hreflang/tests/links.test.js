import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hreflangLinks, isValidBcp47, normalizeLocales } from '../src/links.js';

const base = {
  site: 'https://example.com',
  locales: { en: 'en-US', es: 'es-ES', fr: 'fr-CA' },
  defaultLocale: 'en',
  slugs: { contact: { es: 'contacto', fr: 'nous-contacter' } },
};
const get = (links, tag) => links.find((l) => l.hreflang === tag)?.href;

test('links are reciprocal: every version of a page emits the same set', () => {
  const pages = ['/contact/', '/es/contacto/', '/fr/nous-contacter/'];
  const sets = pages.map((pathname) => hreflangLinks({ ...base, pathname }));
  assert.deepEqual(sets[1], sets[0]);
  assert.deepEqual(sets[2], sets[0]);
  // and each emitted href leads back to the same set
  for (const { href } of sets[0]) {
    const back = hreflangLinks({ ...base, pathname: new URL(href).pathname });
    assert.deepEqual(back, sets[0]);
  }
});

test('self-reference is included', () => {
  const links = hreflangLinks({ ...base, pathname: '/es/contacto/' });
  assert.equal(get(links, 'es-ES'), 'https://example.com/es/contacto/');
});

test('x-default points to the default locale and can be turned off', () => {
  const links = hreflangLinks({ ...base, pathname: '/es/contacto/' });
  assert.equal(get(links, 'x-default'), 'https://example.com/contact/');
  assert.equal(links.at(-1).hreflang, 'x-default');
  const off = hreflangLinks({ ...base, pathname: '/', xDefault: false });
  assert.equal(get(off, 'x-default'), undefined);
});

test('x-default follows prefixDefaultLocale', () => {
  const links = hreflangLinks({ ...base, pathname: '/en/contact/', prefixDefaultLocale: true });
  assert.equal(get(links, 'x-default'), 'https://example.com/en/contact/');
  assert.equal(get(links, 'es-ES'), 'https://example.com/es/contacto/');
});

test('localized slugs are used per locale', () => {
  const links = hreflangLinks({ ...base, pathname: '/contact/' });
  assert.equal(get(links, 'en-US'), 'https://example.com/contact/');
  assert.equal(get(links, 'es-ES'), 'https://example.com/es/contacto/');
  assert.equal(get(links, 'fr-CA'), 'https://example.com/fr/nous-contacter/');
});

test('pages without a slug entry reuse the same slug in every locale', () => {
  const links = hreflangLinks({ ...base, pathname: '/es/blog/post/' });
  assert.equal(get(links, 'en-US'), 'https://example.com/blog/post/');
  assert.equal(get(links, 'fr-CA'), 'https://example.com/fr/blog/post/');
});

test('home page', () => {
  const links = hreflangLinks({ ...base, pathname: '/' });
  assert.equal(get(links, 'en-US'), 'https://example.com/');
  assert.equal(get(links, 'es-ES'), 'https://example.com/es/');
});

test('trailingSlash always / never / ignore', () => {
  const never = hreflangLinks({ ...base, pathname: '/es/contacto', trailingSlash: 'never' });
  assert.equal(get(never, 'es-ES'), 'https://example.com/es/contacto');
  assert.equal(get(never, 'en-US'), 'https://example.com/contact');
  assert.equal(hreflangLinks({ ...base, pathname: '/', trailingSlash: 'never' })[0].href, 'https://example.com/');
  const ignore = hreflangLinks({ ...base, pathname: '/contact', trailingSlash: 'ignore' });
  assert.equal(get(ignore, 'fr-CA'), 'https://example.com/fr/nous-contacter');
  const always = hreflangLinks({ ...base, pathname: '/contact' });
  assert.equal(get(always, 'fr-CA'), 'https://example.com/fr/nous-contacter/');
});

test('site with a base path and a trailing slash', () => {
  const links = hreflangLinks({ ...base, site: 'https://example.com/docs/', pathname: '/docs/es/contacto/' });
  assert.equal(get(links, 'en-US'), 'https://example.com/docs/contact/');
  assert.equal(get(links, 'es-ES'), 'https://example.com/docs/es/contacto/');
});

test('BCP 47 validation', () => {
  for (const ok of ['en', 'es-ES', 'pt-BR', 'zh-Hant-TW', 'es-419', 'fr-CA']) assert.ok(isValidBcp47(ok), ok);
  for (const bad of ['', 'en_US', 'english', 'e', 'x-default', 'es--ES', 'und', 'en-US-', null, 42]) {
    assert.equal(isValidBcp47(bad), false, String(bad));
  }
});

test('hreflang values come out canonical and invalid tags throw', () => {
  assert.equal(normalizeLocales({ 'pt-br': 'pt-br' })['pt-br'], 'pt-BR');
  assert.throws(() => normalizeLocales({ es: 'es_ES' }), /BCP 47/);
  assert.throws(() => normalizeLocales([]), /empty/);
  assert.throws(() => normalizeLocales({ 'a/b': 'es' }), /invalid locale path/);
});

test('bad options throw clear errors', () => {
  assert.throws(() => hreflangLinks({ ...base, pathname: '/', defaultLocale: 'de' }), /not in locales/);
  assert.throws(() => hreflangLinks({ ...base, pathname: '/', site: 'example.com' }), /absolute/);
  assert.throws(() => hreflangLinks({ ...base, pathname: '/', site: 'ftp://example.com' }), /http/);
  assert.throws(() => hreflangLinks({ ...base, pathname: '/', trailingSlash: 'x' }), /trailingSlash/);
});

test('slugs with accents are reciprocal, encoded or not', () => {
  const accents = { ...base, slugs: { services: { es: 'atención/niños', fr: 'santé' } } };
  const first = hreflangLinks({ ...accents, pathname: '/services/' });
  assert.equal(get(first, 'es-ES'), 'https://example.com/es/atenci%C3%B3n/ni%C3%B1os/');
  for (const pathname of ['/es/atención/niños/', new URL(get(first, 'es-ES')).pathname, new URL(get(first, 'fr-CA')).pathname]) {
    assert.deepEqual(hreflangLinks({ ...accents, pathname }), first, pathname);
  }
});

test('a page named like something every object has is a page, not a language', () => {
  for (const page of ['constructor', 'toString', '__proto__']) {
    const links = hreflangLinks({ ...base, pathname: `/${page}/` });
    assert.equal(get(links, 'en-US'), `https://example.com/${page}/`);
    assert.deepEqual(hreflangLinks({ ...base, pathname: `/es/${page}/` }), links);
  }
  // Object.is exists, and "is" is Icelandic
  assert.equal(get(hreflangLinks({ ...base, locales: ['en', 'is'], pathname: '/constructor/' }), 'is'), 'https://example.com/is/constructor/');
  assert.throws(() => hreflangLinks({ ...base, pathname: '/', defaultLocale: 'constructor' }), /not in locales/);
});

test('a base path is dropped only when it is the whole first folder', () => {
  const docs = (pathname) => get(hreflangLinks({ ...base, site: 'https://example.com/docs', pathname }), 'es-ES');
  assert.equal(docs('/docs'), 'https://example.com/docs/es/');
  assert.equal(docs('/docs/a/'), 'https://example.com/docs/es/a/');
  assert.equal(docs('/docsify/'), 'https://example.com/docs/es/docsify/');
});

test('locale paths and tags of the wrong kind throw', () => {
  for (const locales of [{ '': 'es' }, [''], [5], { es: '' }, { es: 'x-private' }, { es: 'root' }, { es: 'engl' }]) assert.throws(() => normalizeLocales(locales), /^Error: hreflang: /);
  assert.ok(isValidBcp47('fil')); // three letters
});
