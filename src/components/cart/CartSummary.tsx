'use client';

import { useRouter } from 'next/navigation';
import { useCartStore } from '@/stores/cartStore';
import { useDictionary } from '@/i18n/LocaleProvider';
import { useFormatPrice } from '@/lib/utils/currency';

/**
 * The cart's money, with shipping as a range.
 *
 * A cart row carries no address, so the honest figure is "from ৳110": the
 * cheapest delivery could be for this weight. Checkout replaces it with the
 * exact charge once the customer's district is known, and the order is priced
 * on the server either way.
 */
export function CartSummary() {
  const copy = useDictionary().cart;
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const shipping = useCartStore((s) => s.shipping);

  const subtotal = items.reduce(
    (sum, item) => sum + parseFloat(item.price || '0') * Number(item.quantity),
    0,
  );
  const fmt = useFormatPrice();

  return (
    <div className="sticky top-24 rounded-2xl border border-zinc-100 bg-white p-6 shadow-sm space-y-5">
      <h2 className="text-lg font-bold text-zinc-900">{copy.summaryTitle}</h2>

      {/* Subtotal */}
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-zinc-600">{copy.subtotal}</span>
        <span className="font-semibold text-zinc-900">{fmt(subtotal)}</span>
      </div>

      {/* Discounts */}
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-zinc-600">{copy.discounts}</span>
        <span className="font-semibold text-zinc-400 italic text-xs">—</span>
      </div>

      <div className="border-t border-zinc-100" />

      {/* Shipping: a range, or the pre-order promise. */}
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-3 text-sm">
          <span className="font-medium text-zinc-600">{copy.shipping}</span>
          {shipping?.deferred ? (
            <span className="text-right text-xs font-medium text-zinc-500">
              {copy.shippingDeferred}
            </span>
          ) : shipping && shipping.mode ? (
            <span className="text-right font-semibold text-zinc-900">
              {copy.shippingFrom.replace(
                '{range}',
                fmt(shipping.from) === fmt(shipping.to)
                  ? fmt(shipping.from)
                  : `${fmt(shipping.from)}–${fmt(shipping.to)}`,
              )}
            </span>
          ) : (
            <span className="text-right text-xs text-zinc-400">{copy.estimatedTotal}</span>
          )}
        </div>
        {shipping?.deferred && shipping.per_kg ? (
          <p className="text-xs leading-snug text-zinc-400">
            {copy.preOrderRate.replace('{rate}', fmt(shipping.per_kg))}
          </p>
        ) : null}
      </div>

      <div className="border-t border-zinc-100" />

      {/* Total: goods only. Shipping is added at checkout. */}
      <div className="flex items-center justify-between">
        <span className="text-base font-bold text-zinc-900">{copy.estimatedTotal}</span>
        <span className="text-base font-bold text-zinc-900">{fmt(subtotal)}</span>
      </div>

      {/* CTA */}
      <button
        onClick={() => router.push('/checkout')}
        disabled={items.length === 0}
        className="w-full rounded-xl bg-zinc-900 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {copy.checkout}
      </button>
    </div>
  );
}
