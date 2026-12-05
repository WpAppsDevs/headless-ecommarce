import { create } from 'zustand';
import {
  apiAddToCart,
  apiGetCart,
  apiUpdateCartItem,
  apiRemoveCartItem,
  type CartItem,
} from '@/lib/api/cart';
import type { ShippingRange } from '@/lib/shipping';
import { ApiError } from '@/lib/errors';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CartState {
  items: CartItem[];
  /** UUID cart identifier returned by every cart endpoint. */
  cartToken: string | null;
  /** Guest JWT stored in localStorage['cart_token']. Null for logged-in users. */
  guestToken: string | null;
  /** What the shipment could cost, as a range: the cart has no address. */
  shipping?: ShippingRange;
  loading: boolean;
  error: string | null;
  /** The API's error code for `error`, so the UI can say it in its own words. */
  errorCode: string | null;
  cartDrawerOpen: boolean;
  /** Timestamp of the last successful cart read, used to avoid double fetches. */
  lastFetchedAt: number | null;
  /**
   * Whether the cart has been read once (or there was nothing to read).
   *
   * `items: []` means two very different things before and after the first
   * read: "not loaded yet" and "genuinely empty". Pages that redirect on an
   * empty cart — checkout — must wait for this flag, or a full page load
   * bounces them to /cart before the cart arrives.
   */
  hydrated: boolean;
}

interface CartActions {
  /** Fetch the current cart (guest or user). */
  fetchCart: () => Promise<void>;
  /** Record that the cart is settled — used when there is nothing to fetch. */
  markHydrated: () => void;
  /** Add a product to the cart. Saves guest_token on the very first add. */
  addItem: (productId: number, variationId: number, quantity: number, attributes?: Record<string, string>) => Promise<void>;
  /** Set a new absolute quantity for an existing line item. */
  updateItem: (itemId: number, quantity: number) => Promise<void>;
  /** Remove a line item from the cart. */
  removeItem: (itemId: number) => Promise<void>;
  /** Clear guest JWT from localStorage and state (called on login/register). */
  clearGuestToken: () => void;
  /** Reset items to [] — call after successful order confirmation. */
  clearCart: () => void;
  setCartDrawerOpen: (open: boolean) => void;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toError(e: unknown, fallback: string): { message: string; code: string | null } {
  if (e instanceof ApiError) {
    return { message: e.message || fallback, code: e.code ?? null };
  }
  return { message: fallback, code: null };
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useCartStore = create<CartState & CartActions>((set, get) => ({
  // ── Initial state ─────────────────────────────────────────────────────────
  items: [],
  cartToken: null,
  // Restore guestToken from localStorage on first client-side render.
  guestToken:
    typeof window !== 'undefined' ? localStorage.getItem('cart_token') : null,
  shipping: undefined,
  loading: false,
  error: null,
  errorCode: null,
  cartDrawerOpen: false,
  lastFetchedAt: null,
  hydrated: false,

  // ── Actions ───────────────────────────────────────────────────────────────

  fetchCart: async () => {
    // CartHydrator and the cart page can mount in the same tick. Let the
    // in-flight request stand in for both instead of issuing a second GET.
    if (get().loading) return;

    set({ loading: true, error: null, errorCode: null });
    try {
      const data = await apiGetCart();
      set({ 
        items: data.items, 
        cartToken: data.cart_token,
        shipping: data.shipping,
        loading: false,
        lastFetchedAt: Date.now(),
        hydrated: true,
      });
    } catch (e) {
      const failure = toError(e, 'Failed to fetch cart');
      set({
        error: failure.message,
        errorCode: failure.code,
        loading: false,
        hydrated: true,
      });
    }
  },

  markHydrated: () => set({ hydrated: true }),

  addItem: async (productId, variationId, quantity, attributes) => {
    // Optimistic update — immediately add a placeholder item so the cart
    // drawer shows activity without waiting for the network round-trip.
    const tempId = `temp-${Date.now()}`;
    const optimisticItem: CartItem = {
      id: tempId,
      cart_token: '',
      user_id: null,
      product_id: String(productId),
      variation_id: String(variationId),
      quantity: String(quantity),
      meta: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      product_name: 'Adding…',
      product_image: null,
      price: '0',
    };
    set((state) => ({ items: [...state.items, optimisticItem], error: null, errorCode: null }));
    try {
      const data = await apiAddToCart(productId, variationId, quantity, attributes);

      // The API layer stores any guest_token it receives — the first add for a
      // new guest, and also the fresh one minted after an expired token — so
      // the store only mirrors whatever is stored now. It is deliberately not
      // "only if missing": that let an expired token linger and the next add
      // served an empty cart under a token nobody read.
      const storedToken =
        typeof window !== 'undefined' ? localStorage.getItem('cart_token') : null;
      if (storedToken) set({ guestToken: storedToken });

      set({ 
        items: data.items, 
        cartToken: data.cart_token,
        shipping: data.shipping,
      });
    } catch (e) {
      // Revert the optimistic item on failure
      const failure = toError(e, 'Failed to add item to cart');
      set((state) => ({
        items: state.items.filter((i) => i.id !== tempId),
        error: failure.message,
        errorCode: failure.code,
      }));
    }
  },

  updateItem: async (itemId, quantity) => {
    set({ loading: true, error: null, errorCode: null });
    try {
      const data = await apiUpdateCartItem(itemId, quantity);
      set({ 
        items: data.items, 
        cartToken: data.cart_token, 
        shipping: data.shipping,
        loading: false 
      });
    } catch (e) {
      const failure = toError(e, 'Failed to update cart');
      set({ error: failure.message, errorCode: failure.code, loading: false });
    }
  },

  removeItem: async (itemId) => {
    set({ loading: true, error: null, errorCode: null });
    try {
      const data = await apiRemoveCartItem(itemId);
      set({ 
        items: data.items, 
        cartToken: data.cart_token, 
        shipping: data.shipping,
        loading: false 
      });
    } catch (e) {
      const failure = toError(e, 'Failed to remove item from cart');
      set({ error: failure.message, errorCode: failure.code, loading: false });
    }
  },

  clearGuestToken: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('cart_token');
    }
    set({ guestToken: null });
  },

  clearCart: () => {
    set({ 
      items: [], 
      cartToken: null,
      shipping: undefined,
      lastFetchedAt: null,
    });
  },

  setCartDrawerOpen: (open) => {
    set({ cartDrawerOpen: open });
  },
}));
