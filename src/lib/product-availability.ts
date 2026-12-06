import type { CatalogPdf, Product, ProductVariation } from '@/lib/api/products';

export type ProductBadge = 'pre-order' | 'in-stock' | 'sold-out' | null;
export type HeroPrimaryAction = 'ready-stock' | 'pre-order' | 'contact';

/**
 * The tag slugs the shop used for availability before 1.9.0.
 *
 * They are still exported because the tag picker hides them, and because a
 * product saved by an older build can still carry one. Nothing in the
 * storefront decides availability from them any more: the server sends
 * `fulfillment_type`.
 */
const PRE_ORDER_TAG = 'pre-order';
const READY_STOCK_TAG = 'ready-stock';

export { PRE_ORDER_TAG, READY_STOCK_TAG };

/** Full variation objects; the list endpoint only returns IDs. */
export function asVariationObjects(variations: Product['variations']): ProductVariation[] {
  return (variations as ProductVariation[]).filter(
    (variation): variation is ProductVariation => typeof variation === 'object',
  );
}

/** A variation can be bought when it is not out of stock. */
export function isVariationPurchasable(variation: ProductVariation): boolean {
  return variation.stock_status !== 'outofstock';
}

/**
 * A pre-order product is bought ahead of the import window, not from ready stock.
 *
 * The server's answer wins. A product fetched before 1.9.0 has no
 * `fulfillment_type`, and only then does the legacy tag decide — which keeps a
 * cached page honest during the deploy that changes the answer.
 */
export function isPreOrder(product: Product): boolean {
  if (product.fulfillment_type) return product.fulfillment_type === 'pre-order';

  return Array.isArray(product.tags) && product.tags.some((tag) => tag.slug === PRE_ORDER_TAG);
}

/**
 * Whether the product has stock a customer can buy right now.
 * The product-level stock status is the aggregate; full variation detail,
 * when present, is authoritative.
 */
export function hasPurchasableStock(product: Product): boolean {
  const variations = asVariationObjects(product.variations);
  if (product.type === 'variable' && variations.length > 0) {
    return variations.some(isVariationPurchasable);
  }

  if (!product.stock_status) return false;
  return product.stock_status !== 'outofstock';
}

/**
 * Whether a price can be shown.
 *
 * A pre-order catalog may have no price at all; the server says so with
 * `price_visible: false` and the page offers WhatsApp instead. Guessing from
 * an empty price would show "৳0" the day a sale price is briefly missing.
 */
export function isPriceVisible(product: Product): boolean {
  if (typeof product.price_visible === 'boolean') return product.price_visible;

  return product.price !== null && product.price !== '';
}

/** Whether the product is a catalog, bought in sets. */
export function isCatalog(product: Product): boolean {
  return product.type === 'catalog';
}

/** Pieces in one set, when the product is a catalog that declares one. */
export function setSize(product: Product): number | null {
  return isCatalog(product) && product.set_size ? product.set_size : null;
}

/** The minimum number of sets a customer may order. */
export function minQuantity(product: Product): number {
  if (!isCatalog(product)) return 1;

  return product.moq && product.moq > 1 ? product.moq : 1;
}

/** The downloadable catalog, when the product carries one. */
export function catalogPdf(product: Product): CatalogPdf | null {
  return isCatalog(product) && product.catalog_pdf ? product.catalog_pdf : null;
}

/**
 * Whether a customer can buy the product right now.
 *
 * Pre-Order is a purchase mode, so it stays buyable regardless of stock status —
 * except a catalog with no price, which WooCommerce itself will not sell.
 */
export function isPurchasable(product: Product): boolean {
  // The server's answer wins: it is the one the cart enforces. The rules below
  // are the same ones, kept for a page cached before 1.9.0 sent the field.
  if (typeof product.purchasable === 'boolean') return product.purchasable;

  if (isCatalog(product) && !isPriceVisible(product)) return false;
  if (isPreOrder(product)) return true;

  return hasPurchasableStock(product);
}

/** Ready Order is the stock-backed mode: in the collection while stock lasts. */
export function isReadyStock(product: Product): boolean {
  if (product.fulfillment_type) {
    return product.fulfillment_type === 'ready-order' && hasPurchasableStock(product);
  }

  return (
    Array.isArray(product.tags) &&
    product.tags.some((tag) => tag.slug === READY_STOCK_TAG) &&
    hasPurchasableStock(product)
  );
}

export function getProductBadge(product: Product): ProductBadge {
  if (isPreOrder(product)) return 'pre-order';
  if (!isPurchasable(product)) return 'sold-out';
  if (hasPurchasableStock(product)) return 'in-stock';

  return null;
}

/**
 * What the home hero should offer when the Ready Stock collection is empty.
 * Pass the combined product set, or both collections together, so the
 * Pre-Order fallback can be seen.
 */
export function getHeroPrimaryAction(products: Product[]): HeroPrimaryAction {
  if (products.some(isReadyStock)) return 'ready-stock';
  if (products.some(isPreOrder)) return 'pre-order';
  return 'contact';
}
