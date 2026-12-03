'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { FilterTag, FilterBrand, FilterAttributeTerm } from '@/lib/api/filters';
import { useFormatPrice } from '@/lib/utils/currency';
import { buildShopFilterHref } from '@/lib/navigation';
import { useDictionary, useLocale } from '@/i18n/LocaleProvider';
import { taxonomyLabel } from '@/i18n/taxonomy';
import { interpolate } from '@/i18n/interpolate';

interface ShopSidebarProps {
  categories: Array<{ id: number; name: string; slug: string }>;
  tags: FilterTag[];
  brands: FilterBrand[];
  colorTerms: FilterAttributeTerm[];
  sizeTerms: FilterAttributeTerm[];
  selectedCategory: string;
  selectedTag?: string;
  selectedBrand?: string;
  /** `ready-order` or `pre-order` */
  selectedFulfillment?: string;
  /** `catalog` shows only catalog sets */
  selectedProductType?: string;
  priceRange: [number, number];
  activePriceRange: [number, number];
  onPriceRangeChange: (range: [number, number]) => void;
  selectedColors: string[];
  onColorToggle: (slug: string) => void;
  selectedSizes: string[];
  onSizeToggle: (slug: string) => void;
  onClearAll: () => void;
  activeFilterCount: number;
  currentSearch?: string;
}

const COLOR_HEX_MAP: Record<string, string> = {
  black:   '#18181b',
  white:   '#ffffff',
  gray:    '#71717a',
  grey:    '#71717a',
  red:     '#ef4444',
  blue:    '#3b82f6',
  green:   '#22c55e',
  pink:    '#ec4899',
  beige:   '#d4a96a',
  yellow:  '#eab308',
  orange:  '#f97316',
  purple:  '#a855f7',
  brown:   '#92400e',
  navy:    '#1e3a5f',
  maroon:  '#7f1d1d',
  gold:    '#f59e0b',
  silver:  '#9ca3af',
  cream:   '#fef3c7',
  olive:   '#65a30d',
  teal:    '#0d9488',
  sky:     '#0ea5e9',
  indigo:  '#6366f1',
  rose:    '#f43f5e',
  fuchsia: '#d946ef',
};

function getColorHex(slug: string): string {
  return COLOR_HEX_MAP[slug.toLowerCase()] ?? '#9ca3af';
}

function FilterSection({
  title,
  defaultOpen = true,
  badge,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div className="border-b border-brand-border last:border-b-0">
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="flex min-h-11 w-full items-center justify-between rounded-lg px-2 py-3 text-left transition-colors hover:bg-brand-card/60 focus-brand"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-brand-text">{title}</span>
          {badge}
        </div>
        <ChevronDown
          className={cn(
            'h-4 w-4 text-brand-text-muted transition-transform duration-200',
            isOpen && 'rotate-180',
          )}
        />
      </button>
      <div
        id={panelId}
        role="region"
        aria-label={title}
        className={cn(
          'overflow-hidden transition-all duration-200',
          isOpen ? 'max-h-[600px] pb-4' : 'max-h-0',
        )}
      >
        {children}
      </div>
    </div>
  );
}

function ActiveFilterPill({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <button
      onClick={onRemove}
      className="inline-flex items-center gap-1 rounded-full bg-brand-accent-light px-2.5 py-1 text-xs font-medium text-brand-wine hover:bg-brand-accent/20 transition-colors"
    >
      {label}
      <X className="h-3 w-3" />
    </button>
  );
}

export function ShopSidebar({
  categories,
  tags,
  brands,
  colorTerms,
  sizeTerms,
  selectedCategory,
  selectedTag,
  selectedBrand,
  selectedFulfillment = '',
  selectedProductType = '',
  priceRange,
  activePriceRange,
  onPriceRangeChange,
  selectedColors,
  onColorToggle,
  selectedSizes,
  onSizeToggle,
  onClearAll,
  activeFilterCount,
  currentSearch,
}: ShopSidebarProps) {
  const fmt = useFormatPrice();
  const copy = useDictionary().shop;
  const locale = useLocale();
  const isAllProducts =
    !selectedCategory &&
    !selectedTag &&
    !selectedBrand &&
    !selectedFulfillment &&
    !selectedProductType &&
    !currentSearch;

  // The two mode/type choices are links, not checkboxes: they are one value,
  // and the URL is what the server filters on.
  const modeChoices = [
    { value: 'ready-order', label: copy.filterReadyOrder },
    { value: 'pre-order', label: copy.filterPreOrder },
  ];
  const typeChoices = [{ value: 'catalog', label: copy.filterCatalog }];

  return (
    <div className="space-y-1">
      {/* Active Filters Summary */}
      {activeFilterCount > 0 && (
        <div className="mb-4 p-3 rounded-xl bg-brand-card border border-brand-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-brand-text-muted uppercase tracking-wider">
              {copy.activeFilters}
            </span>
            <button
              onClick={onClearAll}
              className="text-xs text-brand-wine hover:text-brand-accent-strong-hover font-medium transition-colors"
            >
              {copy.clearAll}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {currentSearch && (
              <ActiveFilterPill
                label={interpolate(copy.searchPill, { value: currentSearch })}
                onRemove={() => {
                  window.location.href = buildShopFilterHref({
                    category: selectedCategory,
                    tag: selectedTag,
                    brand: selectedBrand,
                    search: '',
                  });
                }}
              />
            )}
            {selectedCategory && (
              <ActiveFilterPill
                label={interpolate(copy.categoryPill, {
                  value: selectedCategory.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
                })}
                onRemove={() => {
                  window.location.href = buildShopFilterHref({
                    category: null,
                    tag: selectedTag,
                    brand: selectedBrand,
                    search: currentSearch,
                  });
                }}
              />
            )}
            {selectedTag && (
              <ActiveFilterPill
                label={interpolate(copy.tagPill, { value: selectedTag })}
                onRemove={() => {
                  window.location.href = buildShopFilterHref({
                    category: selectedCategory,
                    tag: null,
                    brand: selectedBrand,
                    search: currentSearch,
                  });
                }}
              />
            )}
            {selectedBrand && (
              <ActiveFilterPill
                label={interpolate(copy.brandPill, { value: selectedBrand })}
                onRemove={() => {
                  window.location.href = buildShopFilterHref({
                    category: selectedCategory,
                    tag: selectedTag,
                    brand: null,
                    search: currentSearch,
                  });
                }}
              />
            )}
            {selectedColors.map((color) => (
              <ActiveFilterPill
                key={color}
                label={interpolate(copy.colorPill, { value: color })}
                onRemove={() => onColorToggle(color)}
              />
            ))}
            {selectedSizes.map((size) => (
              <ActiveFilterPill
                key={size}
                label={interpolate(copy.sizeFilterLabel, { size })}
                onRemove={() => onSizeToggle(size)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Categories */}
      <FilterSection
        title={copy.categories}
        defaultOpen={true}
        badge={selectedCategory ? (
          <span className="h-2 w-2 rounded-full bg-brand-wine" />
        ) : null}
      >
        <ul className="space-y-0.5">
          <li>
            <Link
              href="/products"
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                onClearAll();
              }}
              className={cn(
                'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-all duration-150',
                isAllProducts
                  ? 'bg-brand-accent-light font-semibold text-brand-wine'
                  : 'text-brand-text-muted hover:text-brand-text hover:bg-brand-card',
              )}
            >
              {isAllProducts && <ChevronRight className="h-3 w-3" />}
              <span className={isAllProducts ? 'ml-1' : 'ml-5'}>{copy.allProducts}</span>
            </Link>
          </li>
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.slug;
            return (
              <li key={cat.id}>
                <Link
                  href={buildShopFilterHref({ category: cat.slug, tag: selectedTag, brand: selectedBrand, search: currentSearch })}
                  className={cn(
                    'flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm transition-all duration-150',
                    isActive
                      ? 'bg-brand-accent-light font-semibold text-brand-wine'
                      : 'text-brand-text-muted hover:text-brand-text hover:bg-brand-card',
                  )}
                >
                  {isActive && <ChevronRight className="h-3 w-3" />}
                  <span className={isActive ? 'ml-1' : 'ml-5'}>
                    {taxonomyLabel(locale, cat.slug, cat.name)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </FilterSection>

      {/* Fulfilment mode */}
      <FilterSection
        title={copy.filterFulfillment}
        defaultOpen={false}
        badge={
          selectedFulfillment ? <span className="h-2 w-2 rounded-full bg-brand-wine" /> : null
        }
      >
        <div className="flex flex-col gap-1 px-2">
          {modeChoices.map((choice) => {
            const isActive = selectedFulfillment === choice.value;
            return (
              <Link
                key={choice.value}
                href={buildShopFilterHref({
                  category: selectedCategory,
                  tag: selectedTag,
                  brand: selectedBrand,
                  search: currentSearch,
                  fulfillment: isActive ? null : choice.value,
                  productType: selectedProductType,
                })}
                aria-current={isActive ? 'true' : undefined}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'bg-brand-wine text-white'
                    : 'text-brand-text-muted hover:bg-brand-accent-light',
                )}
              >
                {choice.label}
              </Link>
            );
          })}
        </div>
      </FilterSection>

      {/* Product type */}
      <FilterSection
        title={copy.filterType}
        defaultOpen={false}
        badge={
          selectedProductType ? <span className="h-2 w-2 rounded-full bg-brand-wine" /> : null
        }
      >
        <div className="flex flex-col gap-1 px-2">
          {typeChoices.map((choice) => {
            const isActive = selectedProductType === choice.value;
            return (
              <Link
                key={choice.value}
                href={buildShopFilterHref({
                  category: selectedCategory,
                  tag: selectedTag,
                  brand: selectedBrand,
                  search: currentSearch,
                  fulfillment: selectedFulfillment,
                  productType: isActive ? null : choice.value,
                })}
                aria-current={isActive ? 'true' : undefined}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'bg-brand-wine text-white'
                    : 'text-brand-text-muted hover:bg-brand-accent-light',
                )}
              >
                {choice.label}
              </Link>
            );
          })}
        </div>
      </FilterSection>

      {/* Tags */}
      {tags.length > 0 && (
        <FilterSection
          title={copy.tags}
          defaultOpen={false}
          badge={selectedTag ? (
            <span className="h-2 w-2 rounded-full bg-brand-wine" />
          ) : null}
        >
          <div className="flex flex-wrap gap-1.5 px-2">
            {tags.map(({ name, slug }) => {
              const isActive = selectedTag === slug;
              return (
                <Link
                  key={slug}
                  href={buildShopFilterHref({
                    category: selectedCategory,
                    tag: isActive ? null : slug,
                    brand: selectedBrand,
                    search: currentSearch,
                    fulfillment: selectedFulfillment,
                    productType: selectedProductType,
                  })}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium transition-all duration-150',
                    isActive
                      ? 'bg-brand-wine text-white'
                      : 'bg-brand-card text-brand-text-muted hover:bg-brand-accent-light',
                  )}
                >
                  {taxonomyLabel(locale, slug, name)}
                </Link>
              );
            })}
          </div>
        </FilterSection>
      )}

      {/* Brands */}
      {brands.length > 0 && (
        <FilterSection
          title={copy.brands}
          defaultOpen={false}
          badge={selectedBrand ? (
            <span className="h-2 w-2 rounded-full bg-brand-wine" />
          ) : null}
        >
          <ul className="space-y-0.5 px-2">
            {brands.map(({ name, slug }) => {
              const isActive = selectedBrand === slug;
              return (
                <li key={slug}>
                  <Link
                    href={buildShopFilterHref({ category: selectedCategory, tag: selectedTag, brand: isActive ? null : slug, search: currentSearch })}
                    className={cn(
                      'flex items-center gap-2 py-1.5 text-sm transition-all duration-150',
                      isActive
                        ? 'font-semibold text-brand-wine'
                        : 'text-brand-text-muted hover:text-brand-text',
                    )}
                  >
                    <span className={cn(
                      'h-1.5 w-1.5 rounded-full transition-colors',
                      isActive ? 'bg-brand-wine' : 'bg-brand-border',
                    )} />
                    {taxonomyLabel(locale, slug, name)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </FilterSection>
      )}

      {/* Price Range */}
      <FilterSection
        title={copy.priceRange}
        defaultOpen={false}
        badge={activePriceRange && (activePriceRange[0] !== priceRange[0] || activePriceRange[1] !== priceRange[1]) ? (
          <span className="h-2 w-2 rounded-full bg-brand-wine" />
        ) : null}
      >
        <div className="space-y-3 px-2">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <label className="text-xs text-brand-text-muted mb-1 block">{copy.minPrice}</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-brand-text-muted">
                  {fmt(0).replace(/[0-9.,\s]/g, '')}
                </span>
                <input
                  type="number"
                  min={priceRange[0]}
                  max={activePriceRange[1]}
                  value={activePriceRange[0]}
                  onChange={(e) =>
                    onPriceRangeChange([
                      Math.max(priceRange[0], Number(e.target.value)),
                      activePriceRange[1],
                    ])
                  }
                  className="w-full rounded-lg border border-brand-border pl-6 pr-3 py-2 text-sm transition-all focus-brand focus:border-brand-accent-strong"
                />
              </div>
            </div>
            <div className="flex-1">
              <label className="text-xs text-brand-text-muted mb-1 block">{copy.maxPrice}</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-brand-text-muted">
                  {fmt(0).replace(/[0-9.,\s]/g, '')}
                </span>
                <input
                  type="number"
                  min={activePriceRange[0]}
                  max={priceRange[1]}
                  value={activePriceRange[1]}
                  onChange={(e) =>
                    onPriceRangeChange([
                      activePriceRange[0],
                      Math.min(priceRange[1], Number(e.target.value)),
                    ])
                  }
                  className="w-full rounded-lg border border-brand-border pl-6 pr-3 py-2 text-sm transition-all focus-brand focus:border-brand-accent-strong"
                />
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-brand-text-muted">
            <span>{fmt(activePriceRange[0])}</span>
            <span>—</span>
            <span>{fmt(activePriceRange[1])}</span>
          </div>
        </div>
      </FilterSection>

      {/* Colors */}
      {colorTerms.length > 0 && (
        <FilterSection
          title={copy.colors}
          defaultOpen={false}
          badge={selectedColors.length > 0 ? (
            <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-wine px-1 text-[10px] font-bold text-white">
              {selectedColors.length}
            </span>
          ) : null}
        >
          <div className="flex flex-wrap gap-2 px-2">
            {colorTerms.map((color) => {
              const hex = getColorHex(color.slug);
              const isActive = selectedColors.includes(color.slug);
              const isWhite = color.slug === 'white';
              return (
                <button
                  key={color.slug}
                  onClick={() => onColorToggle(color.slug)}
                  title={taxonomyLabel(locale, color.slug, color.name)}
                  aria-label={interpolate(copy.colorFilterAria, {
                    action: isActive ? copy.removeFilter : copy.addFilter,
                    name: taxonomyLabel(locale, color.slug, color.name),
                  })}
                  aria-pressed={isActive}
                  className={cn(
                    'group relative flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all duration-150 focus-brand after:absolute after:-inset-1.5 after:content-[""]',
                    isActive
                      ? 'scale-110 border-brand-wine ring-2 ring-brand-wine/20'
                      : isWhite
                        ? 'border-brand-border group-hover:border-brand-accent-strong'
                        : 'border-transparent group-hover:border-brand-accent-strong',
                  )}
                  style={{ backgroundColor: hex }}
                >
                  {isActive && (
                    <span
                      className={cn(
                        'text-[10px] font-bold leading-none',
                        isWhite ? 'text-brand-text' : 'text-white',
                      )}
                    >
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </FilterSection>
      )}

      {/* Sizes */}
      {sizeTerms.length > 0 && (
        <FilterSection
          title={copy.sizes}
          defaultOpen={false}
          badge={selectedSizes.length > 0 ? (
            <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-wine px-1 text-[10px] font-bold text-white">
              {selectedSizes.length}
            </span>
          ) : null}
        >
          <div className="flex flex-wrap gap-2 px-2">
            {sizeTerms.map((size) => {
              const isActive = selectedSizes.includes(size.slug);
              return (
                <button
                  key={size.slug}
                  onClick={() => onSizeToggle(size.slug)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-medium transition-all duration-150',
                    isActive
                      ? 'bg-brand-wine text-white border-brand-wine'
                      : 'border-brand-border text-brand-text-muted hover:border-brand-accent-strong hover:text-brand-text',
                  )}
                >
                  {taxonomyLabel(locale, size.slug, size.name)}
                </button>
              );
            })}
          </div>
        </FilterSection>
      )}
    </div>
  );
}
