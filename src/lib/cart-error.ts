import type { Dictionary } from '@/i18n/get-dictionary';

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
    case 'not_purchasable':
      return copy.notPurchasable;
    default:
      return fallback || copy.generic;
  }
}
