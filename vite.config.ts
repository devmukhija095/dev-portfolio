import { defineConfig } from 'vite';
import { CONTENT } from './src/content';
import { renderJsonLd, renderPageMarkup } from './src/render';

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'observatory-content-html',
      transformIndexHtml(html) {
        return html
          .replaceAll('<!--__SITE_TITLE__-->', CONTENT.meta.siteTitle)
          .replaceAll('<!--__SITE_DESC__-->', CONTENT.meta.description)
          .replaceAll('<!--__LIVE_URL__-->', CONTENT.meta.liveUrl)
          .replaceAll('<!--__OG_IMAGE__-->', `${CONTENT.meta.liveUrl}og-image.png`)
          .replaceAll('<!--__JSON_LD__-->', renderJsonLd())
          .replaceAll('<!--__APP_BODY__-->', renderPageMarkup());
      },
    },
  ],
  build: {
    target: 'es2022',
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) {
            return 'three-vendor';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
  },
});
