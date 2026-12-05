'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { useCartStore } from '@/stores/cartStore';
import { WishlistButton } from '@/components/wishlist/WishlistButton';
import { AvailabilityBadge } from '@/components/product/AvailabilityBadge';
import { ProductRating } from '@/components/product/ProductRating';
import type { Product } from '@/lib/api/products';
import {
  getProductBadge,
  isCatalog,
  isPriceVisible,
  isPurchasable,
  minQuantity,
  setSize,
} from '@/lib/product-availability';
import { whatsappPriceLink } from '@/lib/whatsapp';
import { CardAction } from '@/components/product/CardAction';
import { useFormatPrice } from '@/lib/utils/currency';
import { useDictionary, useLocale } from '@/i18n/LocaleProvider';
import { taxonomyLabel } from '@/i18n/taxonomy';
import { interpolate } from '@/i18n/interpolate';
import { cartErrorText } from '@/lib/cart-error';

// The placeholder is an inline SVG data URI, which cannot read CSS variables;
// keep its fill in step with --brand-card. The card itself sets bg-brand-card.
const PLACEHOLDER =
  'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22500%22%3E%3Crect width=%22400%22 height=%22500%22 fill=%22%23F2F2EE%22/%3E%3C/svg%3E';

// ── Main Card ────────────────────────────────────────────────────────────────
export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const [qty, setQty] = useState(minQuantity(product));
  const [adding, setAdding] = useState(false);
  const [activeImg, setActiveImg] = useState(0);
  const addItem = useCartStore((s) => s.addItem);
  const [failure, setFailure] = useState<string | null>(null);
  const setCartDrawerOpen = useCartStore((s) => s.setCartDrawerOpen);
  const fmt = useFormatPrice();
  const copy = useDictionary().product;
  const cartCopy = useDictionary().cart;
  const locale = useLocale();

  const allImages = (Array.isArray(product.images) ? product.images : []).slice(0, 3);
  const isOnSale =
    product.on_sale && product.sale_price && product.sale_price !== product.regular_price;
  const badge = getProductBadge(product);
  const purchasable = isPurchasable(product);
  const isVariable = product.type === 'variable';
  const category = product.categories[0]
    ? taxonomyLabel(locale, product.categories[0].slug, product.categories[0].name)
    : undefined;
  const displayPrice = isOnSale ? product.sale_price : product.price;
  const priceVisible = isPriceVisible(product);
  const pieces = setSize(product);
  const minimum = minQuantity(product);
  const whatsappHref = isCatalog(product) && !priceVisible ? whatsappPriceLink(product) : null;

  const discount =
    isOnSale && product.regular_price
      ? Math.round(
          ((parseFloat(product.regular_price) - parseFloat(product.sale_price)) /
            parseFloat(product.regular_price)) *
            100,
        )
      : 0;

  // A catalog is bought in sets, so one click adds the minimum, not one unit.
  const initialQty = minimum;

  async function handleAddToCart() {
    if (adding || !purchasable) return;
    setAdding(true);
    setFailure(null);
    try {
      await addItem(product.id, 0, qty);
      // Only show the drawer when the item actually went in: a refusal (a cart
      // that already holds the other fulfilment mode, stock running out) says
      // nothing in an empty-looking drawer, so it is said on the card instead.
      const result = useCartStore.getState();
      if (result.error) {
        setFailure(cartErrorText(cartCopy.errors, result.errorCode, result.error));
      } else {
        setCartDrawerOpen(true);
      }
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-brand-border bg-brand-section transition-colors duration-300 hover:border-brand-accent-strong/40">

      {/* ── Image area ─────────────────────────────────────────────────────── */}
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[3/4] overflow-hidden bg-brand-card"
        aria-label={interpolate(copy.viewAria, { name: product.name })}
        tabIndex={-1}
      >
        {/* Image slider — show activeImg, fade between images */}
        {allImages.length > 0 ? allImages.map((img, i) => (
          <Image
            key={i}
            src={img?.src || PLACEHOLDER}
            alt={i === 0 ? (img?.alt || product.name) : ''}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={cn(
              'object-cover transition-all duration-500 group-hover:scale-105',
              i === activeImg ? 'opacity-100' : 'opacity-0',
            )}
            priority={priority && i === 0}
            aria-hidden={i !== activeImg}
          />
        )) : (
          <Image
            src={PLACEHOLDER}
            alt={product.name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 50vw, 25vw"
          />
        )}

        {/* Badges — top-left */}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          <AvailabilityBadge badge={badge} className="text-[10px] font-bold shadow-sm" />
          {isOnSale && discount > 0 && (
            <span className="rounded-full bg-brand-wine px-3 py-1 text-[10px] font-bold text-white shadow-sm">
              -{discount}%
            </span>
          )}
        </div>

        {/* Image carousel dots — 44px hit areas, always visible on touch */}
        {allImages.length > 1 && (
          <div
            className="absolute inset-x-0 bottom-0 flex justify-center opacity-100 transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
            aria-label={copy.imageNavigation}
          >
            {allImages.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => { e.preventDefault(); setActiveImg(i); }}
                aria-label={interpolate(copy.showImage, { index: i + 1 })}
                aria-pressed={i === activeImg}
                className="flex h-11 w-11 items-center justify-center"
              >
                <span
                  className={cn(
                    'block h-1.5 w-1.5 rounded-full transition-all duration-200',
                    i === activeImg ? 'bg-white scale-125' : 'bg-white/60',
                  )}
                />
              </button>
            ))}
          </div>
        )}
      </Link>

      {/* Wishlist button — always visible, positioned over image top-right */}
      <WishlistButton productId={product.id} productName={product.name} variant="card" />

      {/* ── Content area ───────────────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col gap-2.5 p-3 sm:p-4">

        {/* Title */}
        <Link href={`/products/${product.slug}`} className="group/name">
          <h3 className="line-clamp-1 text-sm font-bold text-brand-text transition-colors group-hover/name:text-brand-wine sm:text-base">
            {product.name}
          </h3>
        </Link>

        {/* Category subtitle */}
        {category && (
          <p className="text-xs text-brand-text-muted sm:text-sm">{category}</p>
        )}

        {/* Rating */}
        {(product.rating_count ?? 0) > 0 && product.average_rating && (
          <ProductRating
            score={parseFloat(product.average_rating)}
            count={product.rating_count}
            label={interpolate(copy.ratingAria, { score: parseFloat(product.average_rating) })}
          />
        )}

        {/* Price — or the enquiry, when there is no price to show */}
        {priceVisible ? (
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-brand-wine sm:text-xl">
              {fmt(Number(displayPrice))}
            </span>
            {isOnSale && product.regular_price && (
              <span className="text-xs text-brand-text-muted line-through">
                {fmt(Number(product.regular_price))}
              </span>
            )}
          </div>
        ) : (
          <p className="text-sm font-semibold text-brand-wine">{copy.askPrice}</p>
        )}

        {/* Catalog sets */}
        {pieces !== null && (
          <p className="text-xs text-brand-text-muted">
            {interpolate(copy.setSize, { count: pieces })}
            {minimum > 1 && ` · ${interpolate(copy.minimumSets, { count: minimum })}`}
          </p>
        )}

        {/* Variable: prompt to product page for option selection */}
        {isVariable && purchasable && (
          <p className="text-xs text-brand-text-muted">
            {copy.multipleOptions}
          </p>
        )}

        {/* Push action row to bottom */}
        <div className="flex-1" />

        {/* ── Qty + Action ──────────────────────────────────────────────── */}
        <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-center">
          {purchasable && (
            <div className="flex w-full items-center justify-center overflow-hidden rounded-lg border border-brand-border sm:w-auto">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(initialQty, q - 1))}
                aria-label={copy.decreaseQuantity}
                className="flex h-10 w-10 items-center justify-center text-brand-text-muted transition-colors hover:bg-brand-card hover:text-brand-text sm:h-9 sm:w-8"
              >
                −
              </button>
              <span
                className="w-8 select-none text-center text-sm font-semibold text-brand-text sm:w-7"
                aria-live="polite"
              >
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                aria-label={copy.increaseQuantity}
                className="flex h-10 w-10 items-center justify-center text-brand-text-muted transition-colors hover:bg-brand-card hover:text-brand-text sm:h-9 sm:w-8"
              >
                +
              </button>
            </div>
          )}

          <CardAction
            slug={product.slug}
            isVariable={isVariable}
            purchasable={purchasable}
            adding={adding}
            onAdd={handleAddToCart}
            whatsappHref={whatsappHref}
            productName={product.name}
          />
        </div>

        {failure && (
          <p role="alert" className="mt-2 text-xs font-medium text-brand-accent-strong">
            {failure}
          </p>
        )}
      </div>
    </article>
  );
}

