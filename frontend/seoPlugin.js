import { metadataTags, pageMetadata } from './src/config/seo.js';

export function seoPlugin() {
  return {
    name: 'livreo-public-pages',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const domain = process.env.VITE_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
      const origin = domain ? new URL(domain.includes('://') ? domain : 'https://' + domain).origin : '';
      const html = bundle['index.html'].source;
      function render(path) {
        const page = pageMetadata(path);
        const tags = metadataTags(page, origin).map(([attr, name, content]) =>
          `<meta ${attr}="${name}" content="${content}" />`);
        if (origin && page.path) tags.push(`<link rel="canonical" href="${origin + page.path}" />`);
        if (path === '/') {
          const site = { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Livreo', inLanguage: 'fr', url: origin || undefined };
          tags.push(`<script type="application/ld+json">${JSON.stringify(site)}</script>`);
        }
        return html.replace(/<title>.*?<\/title>/, [`<title>${page.title}</title>`, ...tags].join('\n    '));
      }
      bundle['index.html'].source = render('/');
      const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source });
      emit('tracking.html', render('/tracking'));
      emit('account.html', render('/login'));
      emit('robots.txt', 'User-agent: *\nAllow: /\n' + (origin ? `Sitemap: ${origin}/sitemap.xml\n` : ''));
      if (origin) emit('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${origin}/</loc></url>
  <url><loc>${origin}/tracking</loc></url>
</urlset>`);
    },
  };
}
