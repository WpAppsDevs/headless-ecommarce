/**
 * The store's delivery windows, in one place.
 *
 * These are the only numbers left in code: how long delivery takes. Every
 * charge — inside and outside base, per extra kilo, the pre-order rate — comes
 * from the shop's settings through `/store-settings`, because a rate change must
 * not need a deploy. See `src/lib/shipping.ts`.
 *
 * English and Bangla format the same figures through `formatNumber`.
 */
export const PRE_ORDER_WINDOW_DAYS = { min: 15, max: 25 } as const;

/** Delivery window for products held in stock in Bangladesh. */
export const READY_STOCK_WINDOW_DAYS = { min: 2, max: 5 } as const;

/** Weight examples shown under the per-kg rate, in kilograms. */
export const WEIGHT_EXAMPLES = [1, 2, 5];
