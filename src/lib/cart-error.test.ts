import { describe, expect, it, vi } from 'vitest';
import { cartErrorText, notifyCartError } from '@/lib/cart-error';
import { toast } from 'sonner';
import { en } from '@/i18n/en';

const errors = en.cart.errors;

describe('cartErrorText', () => {
  it('says the mixed-cart refusal in words a shopper can act on', () => {
    const text = cartErrorText(errors, 'mixed_fulfillment', 'A cart holds one mode');

    expect(text).toBe(errors.mixedFulfillment);
    expect(text).toContain('empty the cart');
    expect(text).not.toContain('Ready Order items');

  });

  it('translates the refusal the plugin actually sends for a priceless catalog', () => {
    // The plugin names it `product_not_purchasable`; matching only the short
    // form left the API's English sentence on a Bengali page.
    expect(cartErrorText(errors, 'product_not_purchasable', 'WooCommerce will not sell it')).toBe(
      errors.notPurchasable,
    );
  });

  it('names a sold-out item instead of leaving the API sentence', () => {
    expect(cartErrorText(errors, 'out_of_stock', 'Out of stock.')).toBe(errors.outOfStock);
  });

  it('explains a minimum quantity', () => {
    expect(cartErrorText(errors, 'moq_not_met', 'Needs 2 sets.')).toBe(errors.minQuantity);
  });

  it('falls back to the API message for a code it does not know', () => {
    expect(cartErrorText(errors, 'something_new', 'Server said no.')).toBe('Server said no.');
  });

  it('still says something when the API sent no message', () => {
    expect(cartErrorText(errors, null, '')).toBe(errors.generic);
  });
});

describe('notifyCartError', () => {
  it('shows the refusal in a corner toast, reusing one id', () => {
    const error = vi.spyOn(toast, 'error').mockImplementation(() => '' as never);

    notifyCartError(errors, 'mixed_fulfillment', 'A cart holds one mode');

    expect(error).toHaveBeenCalledWith(errors.mixedFulfillment, {
      id: 'cart-refusal',
      duration: 7000,
    });

    error.mockRestore();
  });
});
