'use client';

import { useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { X, Filter } from 'lucide-react';
import type { Product, PaginationMeta } from '@/lib/api/products';
import type { ProductFilters } from '@/lib/api/filters';
import { ProductCard } from '@/components/product/ProductCard';
import { ShopSidebar } from '@/components/shop/ShopSidebar';
import { ShopTopBar, type SortOrder } from '@/components/shop/ShopTopBar';
import { ShopPagination } from '@/components/shop/ShopPagination';
import { ReadyStockEmptyState } from '@/components/shop/ReadyStockEmptyState';
import { ShopEmptyState } from '@/components/shop/ShopEmptyState';
import { buildShopFilterHref, buildShopHref, clearShopFilters } from '@/lib/navigation';
import { shopGridClass } from '@/lib/shop-grid';
import { useDictionary } from '@/i18n/LocaleProvider';

interface ShopClientProps {
  initialProducts: Product[];
  meta: PaginationMeta;
  initialCategory?: string;
  initialSearch?: string;
  initialTag?: string;
  initialBrand?: string;
  /** `ready-order` or `pre-order` */
  initialFulfillment?: string;
  /** `simple`, `variable` or `catalog` */
  initialProductType?: string;
  serverPage: number;
  filters: ProductFilters;
  showReadyStockFallback: boolean;
}

export function ShopClient({
  initialProducts,
  meta,
  initialCategory,
  initialSearch,
  initialTag,
  initialBrand,
  initialFulfillment,
  initialProductType,
  serverPage,
  filters,
  showReadyStockFallback,
}: ShopClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [sortOrder, setSortOrder] = useState<SortOrder>('default');
  const [activePriceRange, setActivePriceRange] = useState<[number, number] | null>(null);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [viewCols, setViewCols] = useState<2 | 3 | 4>(3);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const copy = useDictionary().shop;

  const priceRange = useMemo<[number, number]>(() => {
    // A priced-less catalog has no figure to sort or filter by; it sorts last.
    const prices = initialProducts
      .map((p) => parseFloat(p.price ?? '') || 0)
      .filter((price) => price > 0);

    // All priced-less: `Math.min(...[])` is Infinity, an unusable slider min.
    if (!prices.length) return [0, 9999];
    return [Math.floor(Math.min(...prices)), Math.ceil(Math.max(...prices))];
  }, [initialProducts]);
  const derivedCategories = useMemo(() => {
    const seen = new Set<number>();
    const result: Array<{ id: number; name: string; slug: string; count?: number }> = [];
    for (const product of initialProducts) {
      for (const cat of product.categories) {
        if (!seen.has(cat.id)) {
          seen.add(cat.id);
          result.push(cat);
        }
      }
    }
    return result;
  }, [initialProducts]);

  const categories = filters.categories.length > 0 ? filters.categories : derivedCategories;

  const filteredProducts = useMemo(() => {
    const effectivePriceRange = activePriceRange ?? priceRange;
    let list = initialProducts.filter((p) => {
      const price = parseFloat(p.price ?? '') || 0;
      // A product with no price cannot fall outside a price range the shopper
      // picked; hiding it would make the catalog disappear at random.
      if (price > 0 && (price < effectivePriceRange[0] || price > effectivePriceRange[1])) return false;

      if (selectedColors.length > 0) {
        const colorAttr = (Array.isArray(p.attributes) ? p.attributes : [])
          .find((a) => a.slug === 'pa_color');
        if (!colorAttr) return false;
        const hasColor = selectedColors.some((slug) =>
          colorAttr.options.some((o) => o.toLowerCase() === slug.toLowerCase()),
        );
        if (!hasColor) return false;
      }

      if (selectedSizes.length > 0) {
        const sizeAttr = (Array.isArray(p.attributes) ? p.attributes : [])
          .find((a) => a.slug === 'pa_size');
        if (!sizeAttr) return false;
        const hasSize = selectedSizes.some((slug) =>
          sizeAttr.options.some((o) => o.toLowerCase() === slug.toLowerCase()),
        );
        if (!hasSize) return false;
      }

      return true;
    });

    if (sortOrder === 'price-asc') {
      list = [...list].sort(
        (a, b) => (parseFloat(a.price ?? '') || 0) - (parseFloat(b.price ?? '') || 0),
      );
    } else if (sortOrder === 'price-desc') {
      list = [...list].sort(
        (a, b) => (parseFloat(b.price ?? '') || 0) - (parseFloat(a.price ?? '') || 0),
      );
    } else if (sortOrder === 'latest') {
      list = [...list].sort((a, b) => b.id - a.id);
    }

    return list;
  }, [initialProducts, activePriceRange, priceRange, selectedColors, selectedSizes, sortOrder]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (initialCategory) count += 1;
    if (initialTag) count += 1;
    if (initialFulfillment) count += 1;
    if (initialProductType) count += 1;
    if (initialBrand) count += 1;
    if (initialSearch) count += 1;
    if (activePriceRange !== null && (activePriceRange[0] !== priceRange[0] || activePriceRange[1] !== priceRange[1])) count += 1;
    count += selectedColors.length;
    count += selectedSizes.length;
    return count;
  }, [
    initialCategory,
    initialTag,
    initialBrand,
    initialFulfillment,
    initialProductType,
    initialSearch,
    activePriceRange,
    priceRange,
    selectedColors,
    selectedSizes,
  ]);

  function handleClearFilters() {
    setActivePriceRange(null);
    setSelectedColors([]);
    setSelectedSizes([]);
    setSortOrder('default');

    const cleared = clearShopFilters(new URLSearchParams(searchParams.toString()));
    router.push(buildShopHref(cleared));
  }

  function handleColorToggle(color: string) {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color],
    );
  }

  function handleSizeToggle(size: string) {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size],
    );
  }

  function pageHref(p: number) {
    return buildShopFilterHref({
      page: p,
      category: initialCategory,
      search: initialSearch,
      tag: initialTag,
      brand: initialBrand,
      fulfillment: initialFulfillment,
      productType: initialProductType,
    });
  }

  const sidebarProps = {
    categories,
    tags: filters.tags,
    brands: filters.brands,
    colorTerms: filters.colorTerms,
    sizeTerms: filters.sizeTerms,
    selectedCategory: initialCategory ?? '',
    selectedTag: initialTag ?? '',
    selectedFulfillment: initialFulfillment ?? '',
    selectedProductType: initialProductType ?? '',
    selectedBrand: initialBrand ?? '',
    priceRange,
    activePriceRange: activePriceRange ?? priceRange,
    onPriceRangeChange: setActivePriceRange,
    selectedColors,
    onColorToggle: handleColorToggle,
    selectedSizes,
    onSizeToggle: handleSizeToggle,
    onClearAll: handleClearFilters,
    activeFilterCount,
    currentSearch: initialSearch,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Mobile filter overlay */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label={copy.closeFilters}
            className="absolute inset-0 bg-brand-dark/40 backdrop-blur-sm"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={copy.filters}
            className="absolute inset-y-0 left-0 w-80 max-w-[85vw] overflow-y-auto bg-brand-section shadow-2xl"
          >
            <div className="sticky top-0 z-10 bg-brand-section border-b border-brand-border px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Filter className="h-5 w-5 text-brand-text" />
                <h2 className="text-lg font-semibold text-brand-text">{copy.filters}</h2>
              </div>
              <button
                onClick={() => setMobileFiltersOpen(false)}
                aria-label={copy.closeFilters}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-brand-text-muted transition-colors hover:bg-brand-card focus-brand"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5">
              <ShopSidebar {...sidebarProps} />
            </div>
          </div>
        </div>
      )}

      {/* Main layout */}
      <div className="flex gap-6 lg:gap-8">
        {/* Desktop sidebar */}
        <aside className="hidden lg:block w-72 shrink-0">
          <div className="sticky top-24">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-brand-border">
              <Filter className="h-4 w-4 text-brand-text-muted" />
              <h2 className="text-sm font-semibold text-brand-text uppercase tracking-wider">{copy.filters}</h2>
            </div>
            <ShopSidebar {...sidebarProps} />
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          <ShopTopBar
            total={meta.total}
            page={serverPage}
            perPage={meta.per_page}
            sortOrder={sortOrder}
            onSortChange={setSortOrder}
            viewCols={viewCols}
            onViewColsChange={setViewCols}
            mobileFiltersOpen={mobileFiltersOpen}
            onMobileFiltersToggle={() => setMobileFiltersOpen((v) => !v)}
            activeFilterCount={activeFilterCount}
          />

          {showReadyStockFallback ? (
            <ReadyStockEmptyState />
          ) : filteredProducts.length === 0 ? (
            <ShopEmptyState onClear={handleClearFilters} />
          ) : (
            <>
              <div className={shopGridClass(viewCols)}>
                {filteredProducts.map((p, i) => (
                  <ProductCard key={p.id} product={p} priority={i === 0} />
                ))}
              </div>

              <ShopPagination
                page={serverPage}
                totalPages={meta.total_pages}
                hrefForPage={pageHref}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
