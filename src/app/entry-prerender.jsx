import { StrictMode } from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import { Provider } from 'react-redux';
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router-dom';

import { APP_SHELL, PAGES } from '@/shared/config/seo.config';
import { absoluteUrl, pageMeta } from '@/shared/lib/pageMeta';

import { routes } from './router';
import { store } from './store';
import { structuredData } from './structuredData';

/*
 * Build-time entry, run by scripts/prerender.mjs (never shipped to the browser).
 * Renders the public pages to HTML that main.jsx then hydrates, so keep the tree
 * here the same as the one there.
 */

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function headHtml(page) {
  const { title, canonical, meta } = pageMeta(page);
  const lines = [`<title>${escapeHtml(title)}</title>`];
  for (const [attr, key, content] of meta) lines.push(`<meta ${attr}="${key}" content="${escapeHtml(content)}" />`);
  if (canonical) {
    lines.push(`<link rel="canonical" href="${escapeHtml(canonical)}" />`);
    // `<` is escaped so no text can close the script tag.
    lines.push(`<script type="application/ld+json">${JSON.stringify(structuredData(page)).replace(/</g, '\\u003c')}</script>`);
  }
  return lines.join('\n    ');
}

async function bodyHtml(path) {
  const handler = createStaticHandler(routes);
  const context = await handler.query(new Request(absoluteUrl(path)));
  let failed = null;
  const { prelude } = await prerenderToNodeStream(
    <StrictMode>
      <Provider store={store}>
        {/* hydrate={false}: no inline script, the CSP would block it. */}
        <StaticRouterProvider router={createStaticRouter(handler.dataRoutes, context)} context={context} hydrate={false} />
      </Provider>
    </StrictMode>,
    {
      // One plain document: by default React moves large parts into inline scripts.
      progressiveChunkSize: Infinity,
      onError(error) {
        failed ??= error;
      }
    }
  );
  // React would fall back to the loading bars here and carry on.
  if (failed) throw failed;
  let html = '';
  for await (const chunk of prelude) html += chunk;
  return html;
}

/** Every public page as `{ path, head, body }`. */
export function renderPages() {
  return Promise.all(Object.values(PAGES).map(async (page) => ({ path: page.path, head: headHtml(page), body: await bodyHtml(page.path) })));
}

export const shellHead = headHtml(APP_SHELL);

export const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.values(PAGES)
  .map((p) => `  <url><loc>${escapeHtml(absoluteUrl(p.path))}</loc></url>`)
  .join('\n')}
</urlset>
`;

