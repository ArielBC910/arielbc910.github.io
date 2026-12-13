import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  site: 'https://arielbc910.github.io',
  base: process.env.SITE_BASE || '/',
});
