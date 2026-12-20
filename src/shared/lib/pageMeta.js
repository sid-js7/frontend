import { SHARE_IMAGE } from '@/shared/config/seo.config';
import { SITE } from '@/shared/config/site.config';

export const absoluteUrl = (path) => new URL(path, SITE.url).href;

/**
 * Head tags of a page from seo.config.js, as plain data: the prerender script
 * writes them into the HTML and applyPageMeta keeps them right while the
 * visitor moves between pages.
 */
export function pageMeta({ path, title, description, noindex = false }) {
  if (noindex) return { title, canonical: null, meta: [['name', 'robots', 'noindex']] };

  const url = absoluteUrl(path);
  return {
    title,
    canonical: url,
    meta: [
      ['name', 'description', description],
      ['name', 'robots', 'index, follow, max-image-preview:large'],
      ['property', 'og:type', 'website'],
      ['property', 'og:site_name', SITE.name],
      ['property', 'og:locale', 'en_IN'],
      ['property', 'og:title', title],
      ['property', 'og:description', description],
      ['property', 'og:url', url],
      ['property', 'og:image', absoluteUrl(SHARE_IMAGE.path)],
      ['property', 'og:image:width', String(SHARE_IMAGE.width)],
      ['property', 'og:image:height', String(SHARE_IMAGE.height)],
      ['property', 'og:image:alt', SHARE_IMAGE.alt],
      ['name', 'twitter:card', 'summary']
    ]
  };
}

/** Puts a page's tags into the live <head>, reusing the ones already there. */
export function applyPageMeta(page) {
  const { title, canonical, meta } = pageMeta(page);
  document.title = title;

  for (const [attr, key, content] of meta) {
    let el = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.append(el);
    }
    el.content = content;
  }

  let link = document.head.querySelector('link[rel="canonical"]');
  if (!canonical) {
    link?.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.append(link);
  }
  link.href = canonical;
}
