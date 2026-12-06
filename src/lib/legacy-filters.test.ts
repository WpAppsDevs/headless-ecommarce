import { describe, expect, it } from 'vitest';
import { legacyTagFulfillment, legacyTagProductType } from '@/lib/legacy-filters';

describe('legacy shop filter redirects', () => {
  it('maps the two availability tags to their fulfilment value', () => {
    expect(legacyTagFulfillment('ready-stock')).toBe('ready-order');
    expect(legacyTagFulfillment('pre-order')).toBe('pre-order');
  });

  it('leaves a free tag alone', () => {
    expect(legacyTagFulfillment('cotton')).toBeNull();
    expect(legacyTagFulfillment('')).toBeNull();
    expect(legacyTagFulfillment(null)).toBeNull();
  });
});

describe('the catalog tag that became a product type', () => {
  it('maps the old catalog tag to the type filter', () => {
    expect(legacyTagProductType('catalog')).toBe('catalog');
    expect(legacyTagFulfillment('catalog')).toBeNull();
  });

  it('leaves every other tag alone', () => {
    expect(legacyTagProductType('ready-stock')).toBeNull();
    expect(legacyTagProductType(null)).toBeNull();
  });
});
