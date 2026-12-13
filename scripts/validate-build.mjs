import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const dist = new URL('../dist/', import.meta.url);
const read = file => readFile(new URL(file, dist), 'utf8');
const html = await read('index.html');
const canonical = new URL(html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]);
assert.equal(canonical.origin, 'https://arielbc910.github.io');
assert.match(html, /<html lang="es"/);
assert.match(html, /<title>Ariel Baldeón · Espacio personal<\/title>/);
assert.match(html, /name="twitter:card" content="summary_large_image"/);

const assets = new Set(['qr.svg', 'contacto.vcf', 'sitemap.xml', 'robots.txt', 'og-portafolio-v2.jpg']);
for (const [, reference] of html.matchAll(/\b(?:href|src|data-src)="(\/[^"]+)"/g)) {
  const { pathname } = new URL(reference, canonical);
  assert.ok(pathname.startsWith(canonical.pathname), `Ruta fuera del sitio: ${reference}`);
  assets.add(pathname.slice(canonical.pathname.length));
}
for (const path of assets) {
  const info = await stat(new URL(path, dist));
  assert.ok(info.isFile() && info.size > 0, `Archivo vacío o ausente: ${path}`);
}
assert.ok(html.includes(new URL('og-portafolio-v2.jpg', canonical).href));
assert.ok((await read('robots.txt')).includes(new URL('sitemap.xml', canonical).href));
assert.ok((await read('sitemap.xml')).includes(`<loc>${canonical.href}</loc>`));
assert.ok((await read('contacto.vcf')).includes(`\r\nURL:${canonical.href}\r\n`));
assert.match(await read('qr.svg'), /<svg\b/);
console.log(`Compilación verificada. ${assets.size} recursos locales, metadatos, sitemap, QR y vCard.`);
