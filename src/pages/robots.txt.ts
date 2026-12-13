import type { APIRoute } from 'astro';
import { publicAddress } from '../public-address';

export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL('sitemap.xml', publicAddress(site));
  return new Response(`User-agent: *\nAllow: /\nSitemap: ${sitemap.href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
