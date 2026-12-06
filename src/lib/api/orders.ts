import { tokenCache } from './client';
import { ApiError } from '@/lib/errors';
import { config } from '@/lib/config';
import { filterCheckoutDrafts } from '@/lib/order-utils';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface OrderLineItem {
  id: number;
  name: string;
  product_id: number;
  variation_id: number;
  quantity: number;
  subtotal: string;
  /** Line total (after discounts). Matches the `total` field in the API response. */
  total: string;
  sku: string;
  price: number;
  image: string;
}

export interface OrderBilling {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address_1: string;
  address_2: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
  company: string;
}

export interface OrderShipping {
  first_name: string;
  last_name: string;
  address_1: string;
  address_2: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
}

export interface OrderRefund {
  id: number;
  reason: string;
  /** Always a negative string value, e.g. "-10.00" */
  total: string;
}

export interface Order {
  id: number;
  status: string;
  currency: string;
  total: string;
  date_created: string | null;
  line_items: OrderLineItem[];
  billing?: OrderBilling;
  shipping?: OrderShipping;
  payment_method_title?: string;
  discount_total?: string;
  shipping_total?: string;
  /**
   * Every shipping line on the order. A Pre-order carries a line at ৳0 whose
   * `deferred` is true: the freight is added after the goods are weighed, so
   * the reader must see that it is still owed.
   */
  shipping_lines?: OrderShippingLine[];
  refunds?: OrderRefund[];
}

export interface OrderShippingLine {
  id: number;
  method_title: string;
  method_id: string;
  total: string;
  total_tax: string;
  /**
   * A Pre-order's line: ৳0 until the goods arrive and are weighed, then the
   * freight replaces it. Read this, never `method_title`, which is translated.
   */
  deferred?: boolean;
}

export interface OrdersMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface OrdersResult {
  orders: Order[];
  meta: OrdersMeta;
}

// ---------------------------------------------------------------------------
// API function
// ---------------------------------------------------------------------------

/**
 * GET /wp-json/api/orders — paginated order history.
 * Uses raw fetch (not apiClient) to preserve the `meta` pagination field.
 * Throws ApiError on 401 so the caller can redirect to /login.
 *
 * `status` is one WooCommerce status (`pending`, `processing`, `delivery`,
 * `completed`, `cancelled`, …). WordPress filters server-side, so the counts
 * and pages stay honest past the first page; omit it for every order.
 */
export async function getOrders(
  page = 1,
  perPage = 10,
  status?: string,
): Promise<OrdersResult> {
  const token = tokenCache.get();
  const isClient = typeof window !== 'undefined';
  const query = new URLSearchParams({ page: String(page), per_page: String(perPage) });
  if (status) query.set('status', status);

  // Browser: proxy through /api/account/orders to avoid CORS with external API
  const url = isClient
    ? `/api/account/orders?${query.toString()}`
    : `${config.apiBase}/${config.apiNs}/orders?${query.toString()}`;

  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    cache: 'no-store',
  });

  const json = (await res.json()) as {
    success: boolean;
    data?: Order[];
    meta?: OrdersMeta;
    code?: string;
    message?: string;
  };

  if (!json.success) {
    throw new ApiError(json.code ?? 'api_error', json.message ?? 'Failed to load orders');
  }

  const rawOrders = json.data ?? [];
  const orders = filterCheckoutDrafts(rawOrders);
  const removed = rawOrders.length - orders.length;

  const rawMeta = json.meta ?? { page, per_page: perPage, total: 0, total_pages: 0 };
  const total = Math.max(0, rawMeta.total - removed);
  const perPageValue = rawMeta.per_page || perPage;

  return {
    orders,
    meta: {
      page: rawMeta.page ?? page,
      per_page: perPageValue,
      total,
      total_pages: Math.max(1, Math.ceil(total / perPageValue)),
    },
  };
}
