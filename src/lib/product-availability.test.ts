import { describe, expect, it } from 'vitest';
import type { Product } from '@/lib/api/products';
import {
  catalogPdf,
  getHeroPrimaryAction,
  getProductBadge,
  isCatalog,
  isPreOrder,
  isPriceVisible,
  isPurchasable,
  isReadyStock,
  isVariationPurchasable,
  minQuantity,
  setSize,
  type HeroPrimaryAction,
  type ProductBadge,
} from '@/lib/product-availability';
import { product, tag, variation } from '@/lib/__fixtures__/product';

describe('product availability', () => {
  const cases: Array<{
    name: string;
    product: Product;
    purchasable: boolean;
    readyStock: boolean;
    badge: ProductBadge;
    hero: HeroPrimaryAction;
  }> = [
    {
      name: 'a simple product in stock and ready order',
      product: product({ fulfillment_type: 'ready-order' }),
      purchasable: true,
      readyStock: true,
      badge: 'in-stock',
      hero: 'ready-stock',
    },
    {
      name: 'a simple product that is sold out',
      product: product({ fulfillment_type: 'ready-order', stock_status: 'outofstock' }),
      purchasable: false,
      readyStock: false,
      badge: 'sold-out',
      hero: 'contact',
    },
    {
      name: 'a simple product in stock but pre-order',
      product: product({ fulfillment_type: 'pre-order' }),
      purchasable: true,
      readyStock: false,
      badge: 'pre-order',
      hero: 'pre-order',
    },
    {
      name: 'a variable product with one purchasable variation',
      product: product({
        type: 'variable',
        fulfillment_type: 'ready-order',
        stock_status: 'outofstock',
        variations: [variation(1, 'instock'), variation(2, 'outofstock')],
      }),
      purchasable: true,
      readyStock: true,
      badge: 'in-stock',
      hero: 'ready-stock',
    },
    {
      name: 'a variable product with every variation sold out',
      product: product({
        type: 'variable',
        fulfillment_type: 'ready-order',
        stock_status: 'instock',
        variations: [variation(1, 'outofstock'), variation(2, 'outofstock')],
      }),
      purchasable: false,
      readyStock: false,
      badge: 'sold-out',
      hero: 'contact',
    },
    {
      name: 'a pre-order product whose stock status is out of stock',
      product: product({ fulfillment_type: 'pre-order', stock_status: 'outofstock' }),
      purchasable: true,
      readyStock: false,
      badge: 'pre-order',
      hero: 'pre-order',
    },
    {
      name: 'a product with no fulfilment answer falls back to its tags',
      product: product({ stock_status: 'instock', tags: [tag('ready-stock')] }),
      purchasable: true,
      readyStock: true,
      badge: 'in-stock',
      hero: 'ready-stock',
    },
    {
      name: 'a legacy ready-stock tag with a pre-order tag reads as pre-order',
      product: product({ stock_status: 'instock', tags: [tag('pre-order'), tag('ready-stock')] }),
      purchasable: true,
      readyStock: true,
      badge: 'pre-order',
      hero: 'ready-stock',
    },
    {
      name: 'a product with missing stock status',
      product: product({ stock_status: undefined as unknown as Product['stock_status'] }),
      purchasable: false,
      readyStock: false,
      badge: 'sold-out',
      hero: 'contact',
    },
    {
      name: 'a variable product with no variations falls back to product stock',
      product: product({ type: 'variable', fulfillment_type: 'ready-order' }),
      purchasable: true,
      readyStock: true,
      badge: 'in-stock',
      hero: 'ready-stock',
    },
  ];

  it.each(cases)('$name', ({ product: entry, purchasable, readyStock, badge, hero }) => {
    expect(isPurchasable(entry)).toBe(purchasable);
    expect(isReadyStock(entry)).toBe(readyStock);
    expect(getProductBadge(entry)).toBe(badge);
    expect(getHeroPrimaryAction([entry])).toBe(hero);
  });

  it('treats a backordered variation as purchasable', () => {
    expect(isVariationPurchasable(variation(1, 'onbackorder'))).toBe(true);
    expect(isVariationPurchasable(variation(2, 'outofstock'))).toBe(false);
  });

  it('detects the pre-order purchase mode from the server answer', () => {
    expect(isPreOrder(product({ fulfillment_type: 'pre-order' }))).toBe(true);
    expect(isPreOrder(product({ fulfillment_type: 'ready-order' }))).toBe(false);
  });

  it('does not offer a cart button for a catalog with no price', () => {
    const priceless = product({
      type: 'catalog',
      fulfillment_type: 'pre-order',
      price: null,
      price_visible: false,
      set_size: 12,
      moq: 2,
    });

    expect(isPriceVisible(priceless)).toBe(false);
    expect(isPurchasable(priceless)).toBe(false);
  });

  it('lets a priced pre-order catalog be bought', () => {
    const priced = product({
      type: 'catalog',
      fulfillment_type: 'pre-order',
      price: '1800',
      price_visible: true,
      set_size: 6,
    });

    expect(isPurchasable(priced)).toBe(true);
  });

  it('reads the catalog fields only for a catalog', () => {
    const catalog = product({
      type: 'catalog',
      set_size: 10,
      moq: 3,
      catalog_pdf: { url: 'https://example.test/a.pdf', filename: 'a.pdf', size_bytes: 4200 },
    });

    expect(isCatalog(catalog)).toBe(true);
    expect(setSize(catalog)).toBe(10);
    expect(minQuantity(catalog)).toBe(3);
    expect(catalogPdf(catalog)?.filename).toBe('a.pdf');

    const simple = product({ set_size: 12, moq: 2 });
    expect(isCatalog(simple)).toBe(false);
    expect(setSize(simple)).toBeNull();
    expect(minQuantity(simple)).toBe(1);
    expect(catalogPdf(simple)).toBeNull();
  });
});

describe("the server's purchasable", () => {
  it('wins over the storefront re-deriving it', () => {
    // A priced-less pre-order catalog: the plugin's `is_purchasable()` says no.
    const pricedless = product({
      type: 'catalog',
      fulfillment_type: 'pre-order',
      price: null,
      price_visible: false,
      purchasable: false,
    });

    expect(isPurchasable(pricedless)).toBe(false);

    const saleable = product({ purchasable: true, stock_status: 'outofstock' });

    // Stock says sold out, yet the server sells it: the server is what the cart
    // will honour, so the page must not disagree.
    expect(isPurchasable(saleable)).toBe(true);
  });
});
