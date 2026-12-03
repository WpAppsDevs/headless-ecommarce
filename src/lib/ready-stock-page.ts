import type { PaginationMeta, Product, ProductCollectionQuery } from '@/lib/api/products';
import { isPreOrder, isReadyStock } from '@/lib/product-availability';

/**
 * Selects one page of the stock-backed Ready Order collection.
 *
 * The API filters by `fulfillment=ready-order` and paginates, but a Ready
 * Order product can be sold out and still be published, and the collection
 * should show only what can be bought. So the collection is fetched in one pass
 * and paginated here. Everything else keeps the server's own pagination.
 */
export function selectReadyOrderPage(
  products: Product[],
  page: number,
  perPage: number,
): { items: Product[]; meta: PaginationMeta } {
  const readyStock = products.filter(isReadyStock);
  const total = readyStock.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * perPage;

  return {
    items: readyStock.slice(start, start + perPage),
    meta: {
      page: safePage,
      per_page: perPage,
      total,
      total_pages: totalPages,
    },
  };
}

/**
 * Selects one page of the Pre-order collection.
 *
 * Filtered here rather than by `?fulfillment=pre-order` for the same reason as
 * the Ready Order collection: an unclassified product — one whose fulfilment
 * field is still null — is a Pre-order product by its legacy tag, and the API
 * filter would not find it. The filter moves back to the server once every
 * product carries a term.
 */
export function selectPreOrderPage(
  products: Product[],
  page: number,
  perPage: number,
): { items: Product[]; meta: PaginationMeta } {
  const preOrder = products.filter(isPreOrder);
  const total = preOrder.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * perPage;

  return {
    items: preOrder.slice(start, start + perPage),
    meta: {
      page: safePage,
      per_page: perPage,
      total,
      total_pages: totalPages,
    },
  };
}

/**
 * The collection-wide fallback is only right for the unfiltered Ready Stock
 * page. A search or category with no matches is a normal empty result.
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
