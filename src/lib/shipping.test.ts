import { describe, expect, it } from 'vitest';
import { readShippingSettings, formatRange, FALLBACK_SHIPPING } from './shipping';

describe('readShippingSettings', () => {
  it('reads the shipping block out of a store-settings payload', () => {
    const settings = readShippingSettings({
      success: true,
      data: {
        shipping: {
          shop_district: 'BD-13',
          shop_district_name: 'Dhaka',
          inside_base: 60,
          outside_base: 200,
          extra_kg_charge: 25,
          included_kg: 1,
          preorder_per_kg: 2000,
          weight_fallback_kg: 0.75,
          weight_unit: 'kg',
        },
      },
    });

    expect(settings.inside_base).toBe(60);
    expect(settings.shop_district_name).toBe('Dhaka');
    expect(settings.preorder_per_kg).toBe(2000);
  });

  it('falls back to the plugin defaults when the block is missing', () => {
    expect(readShippingSettings({ success: true, data: {} })).toEqual(FALLBACK_SHIPPING);
    expect(readShippingSettings(undefined)).toEqual(FALLBACK_SHIPPING);
  });

  it('fills a field a payload leaves out rather than quoting nothing', () => {
    const settings = readShippingSettings({ data: { shipping: { inside_base: 120 } } });

    expect(settings.inside_base).toBe(120);
    expect(settings.outside_base).toBe(FALLBACK_SHIPPING.outside_base);
  });
});

describe('formatRange', () => {
  it('shows one figure when both ends match', () => {
    expect(formatRange(100, 100)).toBe('100');
  });

  it('shows both ends when they differ', () => {
    expect(formatRange(110, 170)).toBe('110–170');
  });
});
