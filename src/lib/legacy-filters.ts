/**
 * Shop filters that changed shape, and what they became.
 *
 * Availability moved from two product tags to `fulfillment_type` in 1.9.0. The
 * WordPress menu, the home page's old links and any bookmark still point at
 * `?tag=ready-stock`. A free tag with one of these slugs keeps working through
 * the ordinary `tag` parameter: only these two names are redirected.
 *
 * Shared by `src/proxy.ts` (a real 301 before render) and the products page (a
 * fallback when the proxy does not run, such as a static export).
 */
const LEGACY_TAG_FILTERS: Record<string, string> = {
  'ready-stock': 'ready-order',
  'pre-order': 'pre-order',
};

/**
 * A free tag that became a product *type* rather than a fulfilment mode.
 *
 * Catalog was a `product_tag` link until 1.9.0 made it a WooCommerce product
 * type, so its redirect goes to `?type=catalog` instead of `?fulfillment=`.
 */
const LEGACY_TAG_TYPES: Record<string, string> = {
  catalog: 'catalog',
};

/** The `?fulfillment=` value an old `?tag=` link should become, or null. */
export function legacyTagFulfillment(tag: string | null | undefined): string | null {
  if (!tag) return null;

  return LEGACY_TAG_FILTERS[tag] ?? null;
}

/** The `?type=` value an old `?tag=` link should become, or null. */
export function legacyTagProductType(tag: string | null | undefined): string | null {
  if (!tag) return null;

  return LEGACY_TAG_TYPES[tag] ?? null;
}
