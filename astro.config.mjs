import {defineConfig} from 'astro/config';

export default defineConfig({
  site: 'https://bartolucci-digital.de',
  output: 'static',
  // /faq -> dist/faq.html: Cloudflare serves it as /faq and redirects /faq/ (same URLs as before Astro)
  build: {format: 'file'},
  trailingSlash: 'never',
  // keep the whitespace between inline elements as written
  compressHTML: false,
  devToolbar: {enabled: false},
});
