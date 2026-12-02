import { describe, expect, it } from 'vitest';
import { legacyTagFulfillment } from '@/lib/legacy-filters';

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
