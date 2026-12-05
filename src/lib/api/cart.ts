import { apiClient, tokenCache } from './client';
import { config } from '@/lib/config';
import { ApiError } from '@/lib/errors';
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

function saveGuestToken( token?: string ): void {
  if ( ! token || typeof window === 'undefined' ) return;
  localStorage.setItem( 'cart_token', token );
}

/**
 * Errors that mean "this guest cart credential is no longer usable".
 *
 * The browser client turns a 401 into `session_expired` after trying the
 * refresh cookie, which a guest never has; the JWT codes are what the API
 * names before that. Either way the token is dead, not the shopper's session.
 */
const DEAD_GUEST_TOKEN = new Set( [
  'session_expired',
  'jwt_expired',
  'jwt_invalid',
  'jwt_invalid_signature',
  'invalid_guest_token',
  'invalid_token',
  'malformed_authorization',
] );

function isDeadGuestToken( error: unknown ): boolean {
  return (
    error instanceof ApiError &&
    DEAD_GUEST_TOKEN.has( error.code ) &&
    // A logged-in user has an access token in the cache; that is a real
    // session problem and is handled by authStore, not by minting a new guest.
    ! tokenCache.get()
  );
}

/**
 * Call a cart endpoint with the guest token, recovering from one that expired.
 *
 * A guest token lasts a month; a shopper who returns after that would send a
 * dead one, the API would answer 401, and the add would fail even though the
 * only thing wrong is the credential. Dropping it and calling once more as a
 * fresh guest mints a new cart — the old one is unreachable anyway — so the
 * shopper's add still works. Exactly one retry: a second rejection is real.
 *
 * Any `guest_token` in a reply is stored, so a cart started here survives the
 * next page load.
 */
function forgetGuestToken(): void {
  if ( typeof window !== 'undefined' ) localStorage.removeItem( 'cart_token' );
}

async function withGuestToken<T>(
  call: ( token?: string ) => Promise<T>,
  /** Whether a dead token may be replaced by starting a fresh cart. */
  allowFreshCart = true,
): Promise<T> {
  const token = getGuestToken();
  const keep = ( data: T ): T => {
    saveGuestToken( ( data as { guest_token?: string } | null )?.guest_token );
    return data;
  };

  try {
    return keep( await call( token ) );
  } catch ( error ) {
    if ( ! token || ! isDeadGuestToken( error ) ) throw error;

    forgetGuestToken();

    if ( ! allowFreshCart ) {
      // Updating or removing a line needs the cart it belongs to. A new guest
      // cart cannot hold it, so a retry would answer "success" with an empty
      // cart and the line would vanish with no explanation.
      throw new ApiError(
        'cart_expired',
        'This cart is no longer available. Add the items again to continue.',
      );
    }

    return keep( await call( undefined ) );
  }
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
  return withGuestToken( ( token ) =>
    apiClient<CartData>( `${ns}/cart/add`, {
      method: 'POST',
      token,
      body: JSON.stringify( {
        product_id: productId,
        variation_id: variationId,
        quantity,
        ...( meta ? { meta } : {} ),
      } ),
    } ),
  );
}

/** GET /wpadhlwrapi/v1/cart */
export async function apiGetCart(): Promise<CartData> {
  return withGuestToken( ( token ) =>
    apiClient<CartData>( `${ns}/cart`, { token } ),
  );
}

/** PUT /wpadhlwrapi/v1/cart/update */
export async function apiUpdateCartItem(
  itemId: number,
  quantity: number,
): Promise<CartData> {
  return withGuestToken( ( token ) =>
    apiClient<CartData>( `${ns}/cart/update`, {
      method: 'PUT',
      token,
      body: JSON.stringify( { item_id: itemId, quantity } ),
    } ),
    false,
  );
}

/** DELETE /wpadhlwrapi/v1/cart/remove */
export async function apiRemoveCartItem(itemId: number): Promise<CartData> {
  return withGuestToken( ( token ) =>
    apiClient<CartData>( `${ns}/cart/remove`, {
      method: 'DELETE',
      token,
      body: JSON.stringify( { item_id: itemId } ),
    } ),
    false,
  );
}

/**
 * POST /wpadhlwrapi/v1/cart/shipping-quote
 *
 * The exact shipping for a district. The cart can only show a range; this is
 * how checkout shows the number the order will be charged. The order itself
 * recalculates it, so this is for display, never for authority.
 */
export async function apiShippingQuote(state: string): Promise<ShippingQuote> {
  return withGuestToken( ( token ) =>
    apiClient<ShippingQuote>( `${ns}/cart/shipping-quote`, {
      method: 'POST',
      token,
      body: JSON.stringify( { state } ),
    } ),
  );
}
