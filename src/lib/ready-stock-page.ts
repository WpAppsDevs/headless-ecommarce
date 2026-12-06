import type { ProductCollectionQuery } from '@/lib/api/products';

/**
 * Whether an empty Ready Stock page should offer the Pre-order collection.
 *
 * The server now filters and paginates both availability collections
 * (`?fulfillment=`), so there is nothing to select here any more — only this
 * one decision about an empty result.
 *
 * It is right only for the unfiltered Ready Stock page. A search or category
 * with no matches is a normal empty result, and pushing the shopper to
 * Pre-order there would hide what they asked for.
 */
export function shouldShowReadyStockFallback({
  query,
  productCount,
}: {
  query: ProductCollectionQuery;
  productCount: number;
}): boolean {
  const { fulfillment, category, search, brand } = query;

  return (
    fulfillment === 'ready-order' &&
    !category &&
    !search &&
    !brand &&
    productCount === 0
  );
}
