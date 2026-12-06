/**
 * The shop's shipping rules, read from the API and nowhere else.
 *
 * Shipping used to be a WooCommerce zone the storefront never saw: the cart
 * listed rates the shop had not configured for the customer's district, and
 * checkout posted its own cost. Since plugin 1.10.0 the shop owns the numbers,
 * `/store-settings` publishes them, and `/cart/shipping-quote` turns a district
 * into the exact charge.
 *
 * This module holds no rates of its own. Every figure below comes from the
 * server, so a price change needs no deploy.
 */

export interface ShippingSettings {
  /** WooCommerce state code of the district the shop ships from, e.g. `BD-09`. */
  shop_district: string;
  /** That district's name, for prose. */
  shop_district_name: string;
  inside_base: number;
  outside_base: number;
  extra_kg_charge: number;
  /** Kilos the base charge covers before the per-kilo charge applies. */
  included_kg: number;
  /** Pakistan → Bangladesh rate per kilo, shown until the goods are weighed. */
  preorder_per_kg: number;
  /** Weight used for a product whose WooCommerce weight is empty. */
  weight_fallback_kg: number;
  weight_unit: string;
}

/** The cart's view of shipping: a range, because a cart row carries no address. */
export interface ShippingRange {
  mode: 'ready-order' | 'pre-order' | null;
  from: number;
  to: number;
  weight_kg: number;
  /** Pre-order only: nothing is charged at checkout. */
  deferred?: boolean;
  /** Pre-order only: the rate that will apply once the goods are weighed. */
  per_kg?: number;
}

/** One quoted shipment, from `POST /cart/shipping-quote`. */
export interface ShippingQuote {
  mode: 'ready-order' | 'pre-order' | null;
  total: number;
  deferred?: boolean;
  breakdown: {
    inside?: boolean;
    shop_district?: string;
    weight_kg?: number;
    included_kg?: number;
    base?: number;
    extra_kg?: number;
    extra_kg_charge?: number;
    extra_fee?: number;
    per_kg?: number;
  };
  state?: string;
}

/**
 * Fallback settings, used only before the API answers.
 *
 * They match the plugin's own defaults, so a first paint does not show ৳0
 * shipping; the real numbers replace them on the next render.
 */
export const FALLBACK_SHIPPING: ShippingSettings = {
  shop_district: 'BD-09',
  shop_district_name: 'Chandpur',
  inside_base: 90,
  outside_base: 150,
  extra_kg_charge: 20,
  included_kg: 1,
  preorder_per_kg: 1850,
  weight_fallback_kg: 0.5,
  weight_unit: 'kg',
};

/**
 * Pull the shipping block out of a store-settings payload.
 *
 * The payload is untrusted, so every number is read as a number and every
 * string as a string: a JSON `"90"` reaching `formatTaka` printed `৳NaN`, which
 * is worse than the fallback. A field the API leaves out keeps the fallback, so
 * a partial payload never quotes nothing.
 */
export function readShippingSettings(payload: unknown): ShippingSettings {
  const block = (payload as { data?: { shipping?: unknown } } | null)?.data?.shipping;

  if (!block || typeof block !== 'object') return FALLBACK_SHIPPING;

  const shipping = block as Record<string, unknown>;

  const num = (key: keyof ShippingSettings, fallback: number): number => {
    const raw = shipping[key];

    // `Number(null)` and `Number('')` are both 0, which would quote free
    // shipping for a field the API simply did not fill in.
    if (raw === null || raw === undefined || raw === '') return fallback;

    const value = Number(raw);

    return Number.isFinite(value) ? value : fallback;
  };

  const str = (key: keyof ShippingSettings, fallback: string): string => {
    const value = shipping[key];

    return typeof value === 'string' && value !== '' ? value : fallback;
  };

  return {
    shop_district: str('shop_district', FALLBACK_SHIPPING.shop_district),
    shop_district_name: str('shop_district_name', FALLBACK_SHIPPING.shop_district_name),
    inside_base: num('inside_base', FALLBACK_SHIPPING.inside_base),
    outside_base: num('outside_base', FALLBACK_SHIPPING.outside_base),
    extra_kg_charge: num('extra_kg_charge', FALLBACK_SHIPPING.extra_kg_charge),
    included_kg: num('included_kg', FALLBACK_SHIPPING.included_kg),
    preorder_per_kg: num('preorder_per_kg', FALLBACK_SHIPPING.preorder_per_kg),
    weight_fallback_kg: num('weight_fallback_kg', FALLBACK_SHIPPING.weight_fallback_kg),
    weight_unit: str('weight_unit', FALLBACK_SHIPPING.weight_unit),
  };
}


