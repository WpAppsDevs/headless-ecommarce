import type { Dictionary } from '@/i18n/get-dictionary';
import { toast } from 'sonner';

/**
 * The cart API answers with a code and an English message. A shopper reading a
 * Bengali page needs the reason in their own words, so the codes we know are
 * said in the dictionary's language and anything unknown falls back to the
 * API's sentence.
 *
 * The mixed-cart refusal is the one that matters most: without it the drawer
 * simply refuses to open and nothing explains why.
 */
export function cartErrorText(
  copy: Dictionary['cart']['errors'],
  code: string | null,
  fallback: string,
): string {
  switch (code) {
    case 'mixed_fulfillment':
      return copy.mixedFulfillment;
    case 'out_of_stock':
      return copy.outOfStock;
    case 'moq_not_met':
      return copy.minQuantity;
    case 'product_not_found':
      return copy.productNotFound;
    // The plugin's code is `product_not_purchasable`; the short form is kept
    // because a cached storefront may still answer with it.
    case 'product_not_purchasable':
    case 'not_purchasable':
      return copy.notPurchasable;
    case 'cart_expired':
      return copy.cartExpired;
    default:
      return fallback || copy.generic;
  }
}

/**
 * Tell the shopper why a product did not go into the cart.
 *
 * A refusal is not tied to one card or one page — the cart is one cart, and the
 * reason (another fulfilment mode is already in it, the stock ran out) applies
 * wherever the shopper tries next. A corner toast says it without disturbing
 * the layout, and the fixed id keeps repeated attempts from stacking up.
 */
/**
 * A cart-level failure the store reported through `errorCode`.
 *
 * The update and remove paths set the store's error rather than returning a
 * value, so their callers need one place that turns that into words.
 */
export function cartStoreErrorText(
  copy: Dictionary['cart']['errors'],
  error: string | null,
  code: string | null,
): string | null {
  if ( ! error ) return null;
  return cartErrorText( copy, code, error );
}

export function notifyCartError(
  copy: Dictionary['cart']['errors'],
  code: string | null,
  fallback: string,
): void {
  toast.error(cartErrorText(copy, code, fallback), {
    id: 'cart-refusal',
    duration: 7000,
  });
}
