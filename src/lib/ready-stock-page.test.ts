import { describe, expect, it } from 'vitest';
import { shouldShowReadyStockFallback } from '@/lib/ready-stock-page';

/**
 * Both availability collections are filtered and paginated by the server now
 * (`?fulfillment=`), so the only decision left here is whether an empty page
 * should offer the other collection.
 */
describe('ready stock empty fallback', () => {
  it('shows only for the unfiltered Ready Stock collection with no products', () => {
    expect(
      shouldShowReadyStockFallback({ query: { fulfillment: 'ready-order' }, productCount: 0 }),
    ).toBe(true);
  });

  it('does not show for a filtered empty result', () => {
    expect(
      shouldShowReadyStockFallback({
        query: { fulfillment: 'ready-order', search: 'nothing' },
        productCount: 0,
      }),
    ).toBe(false);
    expect(
      shouldShowReadyStockFallback({
        query: { fulfillment: 'ready-order', category: 'women' },
        productCount: 0,
      }),
    ).toBe(false);
    expect(
      shouldShowReadyStockFallback({
        query: { fulfillment: 'ready-order', brand: 'najifa' },
        productCount: 0,
      }),
    ).toBe(false);
  });

  it('does not show for another collection or a non-empty result', () => {
    expect(shouldShowReadyStockFallback({ query: { tag: 'pre-order' }, productCount: 0 })).toBe(
      false,
    );
    expect(
      shouldShowReadyStockFallback({ query: { fulfillment: 'ready-order' }, productCount: 1 }),
    ).toBe(false);
  });
});
