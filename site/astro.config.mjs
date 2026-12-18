import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Две цели публикации:
//  - по умолчанию: GitHub Pages https://antonbychkow-beep.github.io/kassir-immersive/
//  - DEPLOY_TARGET=regru: боевой домен вашкассир.рф (корень, без префикса), сборка в dist-regru
const regru = process.env.DEPLOY_TARGET === 'regru';
export default defineConfig({
  site: regru ? 'https://xn--80aae0ai2bfa3d.xn--p1ai' : 'https://antonbychkow-beep.github.io',
  base: regru ? '/' : '/kassir-immersive',
  outDir: regru ? 'dist-regru' : 'dist',
  trailingSlash: 'ignore',
  integrations: [sitemap({ filter: (page) => !page.includes('/spasibo') })],
  build: { inlineStylesheets: 'auto', assets: '_astro' },
  compressHTML: true,
});
