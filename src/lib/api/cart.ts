import { apiClient } from './client';
import { config } from '@/lib/config';
import type { ShippingQuote, ShippingRange } from '@/lib/shipping';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CartItem {
  id: string;
  cart_token: string;
  user_id: string | null;
  product_id: string;
  variation_id: string;
  quantity: string;
  meta: string | null;
  created_at: string;
  updated_at: string;
  product_name: string;
  product_image: string | null;
  /** Unit price returned by the API (e.g. "99.99"; "0" if unavailable). */
  price: string;
}

export interface CartData {
  items: CartItem[];
  /** UUID identifying the cart row in the DB. */
  cart_token: string | null;
  /** JWT — only present on the FIRST successful add for a new guest session. */
  guest_token?: string;
  /**
   * What the shipment could cost: a range, because a cart row carries no
   * address. Checkout asks for the exact figure with `apiShippingQuote`.
   */
  shipping?: ShippingRange;
  /** Always empty since plugin 1.10.0; kept so an older API still parses. */
  shipping_methods?: Array<{
    id: string;
    label: string;
    cost: string;
    description?: string;
  }>;
  /** @deprecated Nothing writes it since plugin 1.10.0. */
  chosen_shipping_method?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const ns = config.productsNs; // 'wpadhlwrapi/v1'

/**
 * Returns the guest cart JWT from localStorage (if present).
 * When undefined, apiClient falls back to tokenCache (access_token for
 * logged-in users) or sends no Authorization header at all (new guest).
 */
function getGuestToken(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  return localStorage.getItem('cart_token') ?? undefined;
}

// ---------------------------------------------------------------------------
// Cart API functions
// ---------------------------------------------------------------------------

/** POST /wpadhlwrapi/v1/cart/add */
export async function apiAddToCart(
  productId: number,
  variationId = 0,
  quantity = 1,
  /** Variation attribute map, e.g. `{ pa_color: "blue", pa_size: "xl" }` */
  attributes?: Record<string, string>,
): Promise<CartData> {
  const meta = attributes && Object.keys(attributes).length > 0
    ? JSON.stringify({ attributes })
    : undefined;
  return apiClient<CartData>(`${ns}/cart/add`, {
    method: 'POST',
    token: getGuestToken(),
    body: JSON.stringify({
      product_id: productId,
      variation_id: variationId,
      quantity,
      ...(meta ? { meta } : {}),
    }),
  });
}

/** GET /wpadhlwrapi/v1/cart */
export async function apiGetCart(): Promise<CartData> {
  return apiClient<CartData>(`${ns}/cart`, {
    token: getGuestToken(),
  });
}

/** PUT /wpadhlwrapi/v1/cart/update */
export async function apiUpdateCartItem(
  itemId: number,
  quantity: number,
): Promise<CartData> {
  return apiClient<CartData>(`${ns}/cart/update`, {
    method: 'PUT',
    token: getGuestToken(),
    body: JSON.stringify({ item_id: itemId, quantity }),
  });
}

/** DELETE /wpadhlwrapi/v1/cart/remove */
export async function apiRemoveCartItem(itemId: number): Promise<CartData> {
  return apiClient<CartData>(`${ns}/cart/remove`, {
    method: 'DELETE',
    token: getGuestToken(),
    body: JSON.stringify({ item_id: itemId }),
  });
}

/**
 * POST /wpadhlwrapi/v1/cart/shipping-quote
 *
 * The exact shipping for a district. The cart can only show a range; this is
 * how checkout shows the number the order will be charged. The order itself
 * recalculates it, so this is for display, never for authority.
 */
export async function apiShippingQuote(state: string): Promise<ShippingQuote> {
  return apiClient<ShippingQuote>(`${ns}/cart/shipping-quote`, {
    method: 'POST',
    token: getGuestToken(),
    body: JSON.stringify({ state }),
  });
}
