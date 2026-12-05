// Display order for categories, by slug: matches the header nav.
// Categories not listed here (e.g. ones added later in admin) follow, alphabetically.
export const CATEGORY_ORDER = ['skin-care-products', 'lip-care', 'hair-care-products', 'cold-process-soaps', 'glycerin-soaps', 'household-products', 'kids'];

// Retired or shorthand category URLs → canonical category slugs.
export const LEGACY_CATEGORY_REDIRECTS = {
  'skincare': 'skin-care-products',
  'hair-care': 'hair-care-products',
  'household': 'household-products',
  'kids-category': 'kids',
};

const rank = (slug) => {
  const i = CATEGORY_ORDER.indexOf(slug);
  return i === -1 ? CATEGORY_ORDER.length : i;
};

export const sortCategories = (list) =>
  [...list].sort((a, b) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name));
