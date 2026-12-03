import { describe, expect, it } from 'vitest';
import type { Product } from '@/lib/api/products';
import {
  selectPreOrderPage,
  selectReadyOrderPage,
  shouldShowReadyStockFallback,
} from '@/lib/ready-stock-page';
import { product, tag, variation } from '@/lib/__fixtures__/product';

function readyStock(overrides: Partial<Product> = {}): Product {
  return product({ fulfillment_type: 'ready-order', ...overrides });
}

describe('ready stock collection page', () => {
  const soldOut = readyStock({ id: 2, stock_status: 'outofstock' });
  const variableWithOne = readyStock({
    id: 3,
    type: 'variable',
    stock_status: 'outofstock',
    variations: [variation(1, 'instock'), variation(2, 'outofstock')],
  });
  const variableWithIds = readyStock({
    id: 4,
    type: 'variable',
    stock_status: 'instock',
    variations: [1, 2],
  });
  const preOrderWithoutStock = readyStock({
    id: 5,
    stock_status: 'outofstock',
    fulfillment_type: 'pre-order',
  });

  it('paginates only purchasable ready-stock products', () => {
    const products = Array.from({ length: 10 }, (_, index) => readyStock({ id: index + 1 }));

    const first = selectReadyOrderPage(products, 1, 9);
    expect(first.items).toHaveLength(9);
    expect(first.meta).toEqual({ page: 1, per_page: 9, total: 10, total_pages: 2 });

    const second = selectReadyOrderPage(products, 2, 9);
    expect(second.items).toHaveLength(1);
    expect(second.meta.total).toBe(10);
  });

  it('excludes sold-out products and keeps a variable product with one purchasable variation', () => {
    const result = selectReadyOrderPage([readyStock(), soldOut, variableWithOne], 1, 9);
    expect(result.items.map((entry) => entry.id)).toEqual([1, 3]);
    expect(result.meta.total).toBe(2);
  });

  it('keeps a list-shape variable product when the aggregate says in stock', () => {
    const result = selectReadyOrderPage([variableWithIds], 1, 9);
    expect(result.items.map((entry) => entry.id)).toEqual([4]);
  });

  it('excludes an out-of-stock pre-order product tagged ready stock', () => {
    const result = selectReadyOrderPage([preOrderWithoutStock], 1, 9);
    expect(result.items).toHaveLength(0);
    expect(result.meta.total).toBe(0);
  });

  it('clamps an out-of-range page to the last page', () => {
    const products = Array.from({ length: 10 }, (_, index) => readyStock({ id: index + 1 }));

    const result = selectReadyOrderPage(products, 99, 9);
    expect(result.meta.page).toBe(2);
    expect(result.items).toHaveLength(1);
  });
});

describe('ready stock empty fallback', () => {
  it('shows only for the unfiltered Ready Stock collection with no products', () => {
    expect(
      shouldShowReadyStockFallback({ query: { fulfillment: 'ready-order' }, productCount: 0 }),
    ).toBe(true);
  });

  it('does not show for a filtered empty result', () => {
    expect(
      shouldShowReadyStockFallback({
        query: { fulfillment: 'ready-order', search: 'nothing' },
        productCount: 0,
      }),
    ).toBe(false);
    expect(
      shouldShowReadyStockFallback({
        query: { fulfillment: 'ready-order', category: 'women' },
        productCount: 0,
      }),
    ).toBe(false);
    expect(
      shouldShowReadyStockFallback({
        query: { fulfillment: 'ready-order', brand: 'najifa' },
        productCount: 0,
      }),
    ).toBe(false);
  });

  it('does not show for another collection or a non-empty result', () => {
    expect(
      shouldShowReadyStockFallback({ query: { tag: 'pre-order' }, productCount: 0 }),
    ).toBe(false);
    expect(
      shouldShowReadyStockFallback({ query: { fulfillment: 'ready-order' }, productCount: 1 }),
    ).toBe(false);
  });
});

describe('the pre-order collection', () => {
  it('keeps every pre-order product regardless of stock', () => {
    const result = selectPreOrderPage(
      [product({ fulfillment_type: 'pre-order', stock_status: 'outofstock' }), product({ id: 2 })],
      1,
      9,
    );

    expect(result.items).toHaveLength(1);
    expect(result.meta.total).toBe(1);
  });

  it('falls back to the legacy tag when the field is still null', () => {
    const result = selectPreOrderPage([product({ fulfillment_type: null, tags: [tag('pre-order')] })], 1, 9);

    expect(result.items).toHaveLength(1);
  });
});
