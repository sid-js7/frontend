import { LOGO_IMAGE, SHARE_IMAGE } from '@/shared/config/seo.config';
import { SITE } from '@/shared/config/site.config';
import { absoluteUrl } from '@/shared/lib/pageMeta';

const HOME = absoluteUrl('/');
const ORG_ID = `${HOME}#organization`;
const SITE_ID = `${HOME}#website`;

const image = ({ path, width, height }) => ({ '@type': 'ImageObject', url: absoluteUrl(path), width, height });

/**
 * schema.org data for a page (JSON-LD). The home page tells Google the site's
 * name and logo; the other pages add their place in the site.
 */
export function structuredData(page) {
  const url = absoluteUrl(page.path);
  const webPage = {
    '@type': 'WebPage',
    '@id': url,
    url,
    name: page.title,
    description: page.description,
    inLanguage: 'en-IN',
    isPartOf: { '@id': SITE_ID },
    primaryImageOfPage: image(SHARE_IMAGE)
  };

  const graph =
    page.path === '/'
      ? [
          {
            '@type': 'Organization',
            '@id': ORG_ID,
            name: SITE.name,
            url: HOME,
            logo: image(LOGO_IMAGE),
            email: SITE.supportEmail,
            sameAs: [SITE.telegramBotUrl]
          },
          { '@type': 'WebSite', '@id': SITE_ID, url: HOME, name: SITE.name, alternateName: 'Grax Arena', publisher: { '@id': ORG_ID } },
          webPage
        ]
      : [
          webPage,
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: SITE.name, item: HOME },
              { '@type': 'ListItem', position: 2, name: page.name, item: url }
            ]
          }
        ];

  return { '@context': 'https://schema.org', '@graph': graph };
}
