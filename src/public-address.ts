export function publicAddress(site: URL | undefined) {
  if (!site) throw new Error('Configura la URL pública del sitio en astro.config.mjs.');
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
  return new URL(base, site).href;
}
