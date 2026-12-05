import { useEffect } from 'react';

export const SITE_NAME = 'Be The Change';

const setMeta = (attr, key, content) => {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (content == null) {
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

/** Sets the page title and robots meta for the current route. */
export function useSeo({ title, noindex = false } = {}) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | Premium Skincare`;
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : null);
  }, [title, noindex]);
}
