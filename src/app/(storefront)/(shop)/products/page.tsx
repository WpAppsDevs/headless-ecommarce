import { redirect } from 'next/navigation';
import { getAllProducts, getProducts } from '@/lib/api/products';
import { getProductFilters } from '@/lib/api/filters';
import { ShopClient } from '@/components/shop/ShopClient';
import { PageHeader } from '@/components/ui/PageHeader';
import type { BreadcrumbItem } from '@/components/ui/PageHeader';
import {
  selectPreOrderPage,
  selectReadyOrderPage,
  shouldShowReadyStockFallback,
} from '@/lib/ready-stock-page';
import { legacyTagFulfillment } from '@/lib/legacy-filters';
import { getDictionary } from '@/i18n/get-dictionary';
import { getLocale } from '@/i18n/server';

export const revalidate = 60;

const PAGE_SIZE = 9;

interface PageProps {
  searchParams: Promise<{
    page?: string;
    category?: string;
    search?: string;
    tag?: string;
    brand?: string;
    fulfillment?: string;
    type?: string;
  }>;
}



export default async function ProductsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? '1', 10) || 1);
  const category = params.category?.trim() || undefined;
  const search = params.search?.trim() || undefined;
  const tag = params.tag?.trim() || undefined;
  const brand = params.brand?.trim() || undefined;
  const fulfillment = params.fulfillment?.trim() || undefined;
  const productType = params.type?.trim() || undefined;

  // `src/proxy.ts` answers this with a 301 before the page renders. This is the
  // fallback for a render that bypassed the proxy.
  const legacyFulfillment = legacyTagFulfillment(tag);

  if (legacyFulfillment) {
    const next = new URLSearchParams({ fulfillment: legacyFulfillment });

    if (page > 1) next.set('page', String(page));
    if (category) next.set('category', category);
    if (search) next.set('search', search);
    if (brand) next.set('brand', brand);
    if (productType) next.set('type', productType);

    redirect(`/products?${next.toString()}`);
  }

  // Both availability collections are fetched in one pass and paginated here.
  //
  // A Ready Order product can be sold out and still published, so the server
  // would page over products the storefront is about to drop. And while the
  // fulfilment migration has not run, every product's `fulfillment_type` is
  // still null, which the API filter cannot match; the helpers read the legacy
  // tags then, so the collection stays complete through the transition.
  const isAvailabilityCollection =
    fulfillment === 'ready-order' || fulfillment === 'pre-order';

  const productRequest = isAvailabilityCollection
    ? getAllProducts({ category, search, tag, brand, productType }).then((products) =>
        fulfillment === 'ready-order'
          ? selectReadyOrderPage(products, page, PAGE_SIZE)
          : selectPreOrderPage(products, page, PAGE_SIZE),
      )
    : getProducts({
        page,
        per_page: PAGE_SIZE,
        category,
        search,
        tag,
        brand,
        fulfillment,
        productType,
      });

  const [result, filters] = await Promise.all([
    productRequest.catch(
      () => ({ items: [], meta: { page: 1, per_page: PAGE_SIZE, total: 0, total_pages: 1 } }),
    ),
    getProductFilters().catch(() => ({
      categories: [],
      tags: [],
      brands: [],
      colorTerms: [],
      sizeTerms: [],
    })),
  ]);

  const { items, meta } = result;
  const showReadyStockFallback = shouldShowReadyStockFallback({
    query: { fulfillment, category, search, brand },
    productCount: items.length,
  });

  const categoryLabel = category
    ? category.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : null;

  const copy = getDictionary(await getLocale()).shop;

  const breadcrumbs: BreadcrumbItem[] = [
    { label: getDictionary(await getLocale()).common.home, href: '/' },
    ...(categoryLabel
      ? [{ label: copy.title, href: '/products' }, { label: categoryLabel }]
      : [{ label: copy.title }]),
  ];

  return (
    <>
      <PageHeader title={categoryLabel ?? copy.title} breadcrumbs={breadcrumbs} />
      <ShopClient
        initialProducts={items}
        meta={meta}
        initialCategory={category}
        initialSearch={search}
        initialTag={tag}
        initialBrand={brand}
        initialFulfillment={fulfillment}
        initialProductType={productType}
        serverPage={meta.page}
        filters={filters}
        showReadyStockFallback={showReadyStockFallback}
      />
    </>
  );
}
