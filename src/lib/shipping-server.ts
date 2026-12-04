/**
 * The shop's shipping numbers, read on the server.
 *
 * `/shipping` and the home page quote rates; both must show what checkout will
 * charge. They read the same `/store-settings` payload the cart does, so a rate
 * change in wp-admin needs no deploy. Nothing here holds a rate of its own.
 */

import { config } from '@/lib/config';
import { readShippingSettings, type ShippingSettings, FALLBACK_SHIPPING } from '@/lib/shipping';

/** Read the shipping block from the API, falling back to the plugin defaults. */
export async function getShippingSettings(): Promise<ShippingSettings> {
  try {
    const res = await fetch(`${config.apiBase}/${config.productsNs}/store-settings`, {
      next: { revalidate: 3600 },
    });

    if (!res.ok) return FALLBACK_SHIPPING;

    return readShippingSettings(await res.json());
  } catch {
    return FALLBACK_SHIPPING;
  }
}
