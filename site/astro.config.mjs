import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Публикация на GitHub Pages: https://antonbychkow-beep.github.io/kassir-immersive/
export default defineConfig({
  site: 'https://antonbychkow-beep.github.io',
  base: '/kassir-immersive',
  trailingSlash: 'ignore',
  integrations: [sitemap()],
  build: { inlineStylesheets: 'auto', assets: '_astro' },
  compressHTML: true,
});
