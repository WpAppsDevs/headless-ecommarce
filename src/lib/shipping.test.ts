import { describe, expect, it } from 'vitest';
import { readShippingSettings, FALLBACK_SHIPPING } from './shipping';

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

describe('readShippingSettings with a hostile payload', () => {
  it('reads numbers given as strings rather than passing them to the formatter', () => {
    const settings = readShippingSettings({
      data: { shipping: { inside_base: '120', outside_base: 200, included_kg: '1.5' } },
    });

    expect(settings.inside_base).toBe(120);
    expect(settings.outside_base).toBe(200);
    expect(settings.included_kg).toBe(1.5);
  });

  it('keeps the fallback for a field that is not a number at all', () => {
    const settings = readShippingSettings({
      data: { shipping: { inside_base: 'free', outside_base: null, preorder_per_kg: {} } },
    });

    expect(settings.inside_base).toBe(FALLBACK_SHIPPING.inside_base);
    expect(settings.outside_base).toBe(FALLBACK_SHIPPING.outside_base);
    expect(settings.preorder_per_kg).toBe(FALLBACK_SHIPPING.preorder_per_kg);
  });

  it('ignores a payload whose block is not an object', () => {
    expect(readShippingSettings({ data: { shipping: 'none' } })).toEqual(FALLBACK_SHIPPING);
  });
});
