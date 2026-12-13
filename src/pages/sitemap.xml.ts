import type { APIRoute } from 'astro';
import { publicAddress } from '../public-address';

export const GET: APIRoute = ({ site }) => {
  const address = publicAddress(site).replaceAll('&', '&amp;');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${address}</loc></url>\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
