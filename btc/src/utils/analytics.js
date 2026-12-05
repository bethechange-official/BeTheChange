/**
 * Google Analytics 4 and Meta Pixel, both optional. Nothing loads unless the IDs are set at build time:
 *   VITE_GA_MEASUREMENT_ID=G-XXXXXXX
 *   VITE_META_PIXEL_ID=1234567890
 * Events follow GA4's recommended e-commerce names (view_item, add_to_cart, begin_checkout, purchase…) and are
 * mapped to the Meta Pixel's standard events.
 */
const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID;
const PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID;

let initialised = false;

const loadScript = (src) => {
  const el = document.createElement('script');
  el.async = true;
  el.src = src;
  document.head.appendChild(el);
};

export function initAnalytics() {
  if (initialised || typeof window === 'undefined') return;
  initialised = true;

  if (GA_ID && /^G-[A-Z0-9]+$/i.test(GA_ID)) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    // Page views are sent on every route change by trackPageView (single-page app).
    window.gtag('config', GA_ID, { send_page_view: false, anonymize_ip: true });
    loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`);
  }

  if (PIXEL_ID && /^\d+$/.test(PIXEL_ID)) {
    const fbq = function fbq() {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
      else fbq.queue.push(arguments);
    };
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.queue = [];
    window.fbq = window.fbq || fbq;
    window._fbq = window._fbq || fbq;
    window.fbq('init', PIXEL_ID);
    loadScript('https://connect.facebook.net/en_US/fbevents.js');
  }
}

export function trackPageView(path) {
  window.gtag?.('event', 'page_view', { page_path: path, page_location: window.location.href, page_title: document.title });
  window.fbq?.('track', 'PageView');
}

const PIXEL_EVENTS = { view_item: 'ViewContent', add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout', purchase: 'Purchase', sign_up: 'Lead', add_to_wishlist: 'AddToWishlist' };

export function trackEvent(name, params = {}) {
  window.gtag?.('event', name, params);
  const pixelEvent = PIXEL_EVENTS[name];
  if (pixelEvent && window.fbq) {
    window.fbq('track', pixelEvent, {
      currency: params.currency,
      value: params.value,
      content_ids: params.items?.map((i) => i.item_id),
      content_type: params.items ? 'product' : undefined,
    });
  }
}

/** GA4 item shape from a storefront product (or cart line with qty). */
export const analyticsItem = (product, quantity = 1) => ({
  item_id: product.id,
  item_name: product.name,
  item_category: product.category,
  price: Number(product.price),
  quantity,
});
