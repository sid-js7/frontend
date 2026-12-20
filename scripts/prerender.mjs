/*
 * Last step of `npm run build`: turns dist/index.html (an empty page that needs
 * JavaScript) into real HTML files that Google and link previews can read.
 *
 *   index.html, terms.html, contact.html …   one per page in seo.config.js
 *   app.html                                 the empty page, noindex: /admin, one-time links, 404s
 *   sitemap.xml
 *
 * The Caddyfile maps URLs to these files.
 */
import { readFile, rm, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
const ssr = new URL('dist-ssr/', root);

const HEAD = /<!-- page-meta:start[\s\S]*?page-meta:end -->/;
const ROOT = '<div id="root"></div>';
// Kept on the empty page only: prerendered pages can be read without JavaScript.
const NOSCRIPT = /<noscript>[\s\S]*?<\/noscript>\s*/;

const template = await readFile(new URL('index.html', dist), 'utf8');
if (!HEAD.test(template) || !template.includes(ROOT)) {
  throw new Error('index.html lost its page-meta markers or its empty <div id="root">; prerendering needs both.');
}

const { renderPages, shellHead, sitemapXml } = await import(new URL('entry-prerender.js', ssr));

// Replacer functions, so a "$" in the text is never read as a pattern.
const page = (head, body = ROOT) => template.replace(HEAD, () => head).replace(ROOT, () => body);

await writeFile(new URL('app.html', dist), page(shellHead));
await writeFile(new URL('sitemap.xml', dist), sitemapXml);

for (const { path, head, body } of await renderPages()) {
  if (!/<h1[\s>]/.test(body)) throw new Error(`${path} rendered without its content.`);
  // email_off: stops Cloudflare rewriting the support address, which would no longer match what React expects.
  const html = page(head, `<!--email_off--><div id="root" data-page="${path}">${body}</div><!--/email_off-->`).replace(NOSCRIPT, '');
  const file = path === '/' ? 'index.html' : `${path.slice(1)}.html`;
  await writeFile(new URL(file, dist), html);
  console.log(`prerendered ${path} → dist/${file} (${Math.round(html.length / 1024)} kB)`);
}

await rm(ssr, { recursive: true, force: true });
// The app opens a BroadcastChannel on import, which would keep Node running.
process.exit(0);
