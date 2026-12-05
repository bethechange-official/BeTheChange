import { useEffect } from 'react';

export const SITE_NAME = 'Be The Change';
export const DEFAULT_DESCRIPTION = 'Thoughtfully crafted botanical skincare, lip, hair and home care from Hyderabad, made in small batches for your everyday ritual.';
const DEFAULT_TITLE = `${SITE_NAME} | Premium Skincare`;

const absolute = (url) => {
  if (!url) return undefined;
  try {
    return new URL(url, window.location.origin).href;
  } catch {
    return undefined;
  }
};

const setMeta = (attr, key, content) => {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (content == null || content === '') {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const setCanonical = (href) => {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
};

const setJsonLd = (data) => {
  document.head.querySelectorAll('script[data-seo-jsonld]').forEach((el) => el.remove());
  if (!data) return;
  const el = document.createElement('script');
  el.type = 'application/ld+json';
  el.dataset.seoJsonld = 'true';
  el.textContent = JSON.stringify(data);
  document.head.appendChild(el);
};

/**
 * Per-page SEO: title, description, canonical URL, Open Graph / Twitter tags, robots and JSON-LD.
 * `path` defaults to the current path without query string (so filters and tracking params share one canonical URL).
 */
export function useSeo({ title, description, image, path, type = 'website', noindex = false, jsonLd } = {}) {
  const jsonLdKey = jsonLd ? JSON.stringify(jsonLd) : '';
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;
    const desc = (description || DEFAULT_DESCRIPTION).replace(/\s+/g, ' ').trim().slice(0, 300);
    const url = absolute(path ?? window.location.pathname);
    const img = absolute(image || '/logo.png');

    document.title = fullTitle;
    setMeta('name', 'description', desc);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : null);
    setCanonical(noindex ? null : url);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:image', img);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', desc);
    setMeta('name', 'twitter:image', img);
    setJsonLd(jsonLdKey ? JSON.parse(jsonLdKey) : null);
  }, [title, description, image, path, type, noindex, jsonLdKey]);

  // Leaving the page removes its structured data so it can't leak onto the next route.
  useEffect(() => () => setJsonLd(null), []);
}

/** schema.org Product with offer and (when present) aggregate rating. */
export const productJsonLd = (product) => {
  if (!product) return undefined;
  const url = absolute(`/product/${product.slug || product.id}`);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.shortDescription || product.description || undefined,
    image: (product.images || []).map(absolute).filter(Boolean),
    sku: product.id,
    category: product.category,
    brand: { '@type': 'Brand', name: SITE_NAME },
    url,
    // One offer per variant when the product has options, else a single offer.
    offers: product.variants?.length
      ? {
        '@type': 'AggregateOffer',
        priceCurrency: 'INR',
        lowPrice: Math.min(...product.variants.map((v) => Number(v.price))).toFixed(2),
        highPrice: Math.max(...product.variants.map((v) => Number(v.price))).toFixed(2),
        offerCount: product.variants.length,
        availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        offers: product.variants.map((v) => ({
          '@type': 'Offer',
          name: v.name,
          ...(v.sku ? { sku: v.sku } : {}),
          url,
          priceCurrency: 'INR',
          price: Number(v.price).toFixed(2),
          availability: v.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
        })),
      }
      : {
        '@type': 'Offer',
        url,
        priceCurrency: 'INR',
        price: Number(product.price).toFixed(2),
        availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition',
      },
    ...(product.ratingCount > 0 ? {
      aggregateRating: { '@type': 'AggregateRating', ratingValue: Number(product.ratingAverage).toFixed(1), reviewCount: product.ratingCount },
    } : {}),
  };
};

export const organizationJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE_NAME,
  url: window.location.origin,
  logo: absolute('/logo.png'),
});
