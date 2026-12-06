import { config } from '@/lib/config';
import { ApiError } from '@/lib/errors';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ProductImage {
  id: number;
  /** Primary image URL — matches the `src` field returned by the API. */
  src: string;
  alt: string;
}

export interface ProductCategory {
  id: number;
  name: string;
  slug: string;
}

export interface ProductTag {
  id: number;
  name: string;
  slug: string;
}

export interface ProductAttribute {
  id: number;
  name: string;
  slug: string;
  position: number;
  visible: boolean;
  variation: boolean;
  options: string[];
}

export interface ProductVariation {
  id: number;
  sku: string;
  price: string;
  regular_price: string;
  sale_price: string;
  on_sale: boolean;
  stock_status: 'instock' | 'outofstock' | 'onbackorder';
  stock_quantity: number | null;
  manage_stock: boolean;
  /** Keyed by attribute slug (e.g. `{ pa_size: "M", pa_color: "Red" }`). */
  attributes: Record<string, string>;
  /** Primary image URL for this variation. */
  image: string;
}

export interface CatalogPdf {
  url: string;
  filename: string;
  size_bytes: number;
}

export interface ProductDetailSpec {
  label: string;
  value: string;
}

export interface ProductIncludedItem {
  qty: number;
  name: string;
}

/**
 * Optional structured product details returned by the backend. When present,
 * the product detail accordion renders a spec table + "What's Included" card
 * instead of the raw `description` HTML.
 */
export interface ProductDetails {
  specs?: ProductDetailSpec[];
  included?: ProductIncludedItem[];
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  permalink?: string;
  type: 'simple' | 'variable' | 'catalog';
  status?: string;
  description?: string;
  short_description?: string;
  sku?: string;
  /** Null when `price_visible` is false: there is no figure to show. */
  price: string | null;
  regular_price: string;
  sale_price: string;
  on_sale: boolean;
  stock_status: 'instock' | 'outofstock' | 'onbackorder';
  stock_quantity: number | null;
  manage_stock?: boolean;
  average_rating?: string;
  rating_count?: number;
  categories: ProductCategory[];
  tags: ProductTag[];
  images: ProductImage[];
  attributes: ProductAttribute[];
  /** List endpoint returns variation IDs; detail endpoint returns full objects. */
  variations: number[] | ProductVariation[];
  /** Optional structured product details (specs + included items). */
  product_details?: ProductDetails;
  /** `ready-order` or `pre-order`; always present from 1.9.0. */
  /** `null` when nobody has classified the product yet; read the tags then. */
  fulfillment_type?: 'ready-order' | 'pre-order' | null;
  /** False when the product has no price to show (priced-less pre-order catalog). */
  price_visible?: boolean;
  /**
   * Whether WooCommerce will let the product into the cart at all. The server
   * decides, so a storefront cannot disagree with what the cart then refuses.
   */
  purchasable?: boolean;
  /** Pieces in one set, catalog only. */
  set_size?: number | null;
  /** Minimum sets per order, catalog only. */
  moq?: number | null;
  /** Downloadable catalog, catalog only. */
  catalog_pdf?: CatalogPdf | null;
}

export interface PaginationMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

// ---------------------------------------------------------------------------
// Internal raw types (API shape before normalization)
// ---------------------------------------------------------------------------

/** Raw image shape — API may return `src` OR `url` depending on plugin version. */
interface RawImage {
  id: number;
  src?: string;
  url?: string;
  alt?: string;
  [key: string]: unknown;
}

interface RawVariationAttribute {
  id: number;
  name: string;
  option: string;
}

interface RawVariation {
  id: number;
  sku: string;
  price: string;
  regular_price: string;
  sale_price: string;
  on_sale: boolean;
  stock_status: string;
  stock_quantity: number | null;
  manage_stock: boolean;
  image: { id: number; src?: string; url?: string; name: string; alt: string } | null;
  attributes: RawVariationAttribute[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const base = () => `${config.apiBase}/${config.productsNs}`;

/**
 * Normalizes a raw image object so `src` is always populated.
 * The API may return either `src` or `url` depending on the plugin version.
 */
function normalizeImage(raw: RawImage): ProductImage {
  return {
    id: raw.id ?? 0,
    src: raw.src || raw.url || '',
    alt: raw.alt ?? '',
  };
}

async function wpFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const json = await res.json();
  if (!res.ok || json?.success === false) {
    throw new ApiError(json?.code ?? 'api_error', json?.message ?? `HTTP ${res.status}`);
  }
  return json as T;
}

/**
 * Normalizes a raw API variation into the shape components expect.
 * - `attributes`: `[{ id, name, option }]` → `Record<slug, option>`
 * - `image`: `{ src }` object → URL string
 */
function normalizeVariation(
  raw: RawVariation,
  attrSlugMap: Map<number, string>,
): ProductVariation {
  const attributes: Record<string, string> = {};
  // Guard: API may return `{}` (empty object) instead of `[]` when no attributes exist
  const attrsArr = Array.isArray(raw.attributes) ? raw.attributes : [];
  for (const attr of attrsArr) {
    const slug =
      attrSlugMap.get(attr.id) ??
      `pa_${attr.name.toLowerCase().replace(/\s+/g, '_')}`;
    attributes[slug] = attr.option;
  }
  return {
    id: raw.id,
    sku: raw.sku ?? '',
    price: raw.price ?? '',
    regular_price: raw.regular_price ?? '',
    sale_price: raw.sale_price ?? '',
    on_sale: raw.on_sale ?? false,
    stock_status: (raw.stock_status as ProductVariation['stock_status']) ?? 'instock',
    stock_quantity: raw.stock_quantity ?? null,
    manage_stock: raw.manage_stock ?? false,
    attributes,
    image: raw.image?.src || raw.image?.url || '',
  };
}

// ---------------------------------------------------------------------------
// API functions
// ---------------------------------------------------------------------------

export const MAX_PER_PAGE = 100;

export interface ProductsQuery {
  page?: number;
  per_page?: number;
  category?: string;
  brand?: string;
  tag?: string;
  search?: string;
  /** `ready-order` or `pre-order` */
  fulfillment?: string;
  /** `simple`, `variable` or `catalog` */
  productType?: string;
  /** `instock`, `outofstock` or `onbackorder`; the Ready Order collection asks for `instock`. */
  stockStatus?: string;
}

export type ProductCollectionQuery = Omit<ProductsQuery, 'page' | 'per_page'>;

export async function getProducts(params: ProductsQuery): Promise<{ items: Product[]; meta: PaginationMeta }> {
  const {
    page = 1,
    per_page = 12,
    category,
    brand,
    tag,
    search,
    fulfillment,
    productType,
    stockStatus,
  } = params;
  const qs = new URLSearchParams({
    page: String(page),
    per_page: String(Math.min(per_page, MAX_PER_PAGE)),
    ...(category ? { category } : {}),
    ...(brand ? { brand } : {}),
    ...(tag ? { tag } : {}),
    ...(search ? { search } : {}),
    ...(fulfillment ? { fulfillment } : {}),
    ...(productType ? { type: productType } : {}),
    ...(stockStatus ? { stock_status: stockStatus } : {}),
  });
  const json = await wpFetch<{ success: boolean; data: Product[]; meta: PaginationMeta }>(
    `${base()}/products?${qs}`,
    { next: { revalidate: 60 } },
  );
  // Normalize per-product array fields — the API may return `{}` instead of
  // `[]` for empty collections (e.g. images, categories) on some products.
  // Also normalize images: the API may return `url` instead of `src` depending
  // on the plugin version, so we always ensure `src` is populated.
  const items = (Array.isArray(json.data) ? json.data : []).map((p) => ({
    ...p,
    images: (Array.isArray(p.images) ? p.images : []).map((img) =>
      normalizeImage(img as RawImage),
    ),
    categories: Array.isArray(p.categories) ? p.categories : [],
    tags: Array.isArray(p.tags) ? p.tags : [],
    attributes: Array.isArray(p.attributes) ? p.attributes : [],
    variations: Array.isArray(p.variations) ? p.variations : [],
  }));
  return { items, meta: json.meta };
}

/** Fetches every page of a product collection. */
export async function getAllProducts(
  params: ProductCollectionQuery = {},
): Promise<Product[]> {
  const first = await getProducts({ ...params, page: 1, per_page: MAX_PER_PAGE });
  if (first.meta.total_pages <= 1) return first.items;

  const remaining = await Promise.all(
    Array.from({ length: first.meta.total_pages - 1 }, (_, index) =>
      getProducts({ ...params, page: index + 2, per_page: MAX_PER_PAGE }),
    ),
  );

  return [...first.items, ...remaining.flatMap((result) => result.items)];
}

export async function getProduct(slug: string): Promise<Product> {
  const json = await wpFetch<{
    success: boolean;
    data: Omit<Product, 'variations'> & {
      attributes: ProductAttribute[];
      variations: (number | RawVariation)[];
    };
  }>(
    `${base()}/products/${slug}`,
    { next: { revalidate: 60 } },
  );
  const raw = json.data;

  // Build attribute id → slug map for variation normalisation
  // Guard: API may return `{}` instead of `[]` for empty arrays
  const attrSlugMap = new Map<number, string>(
    (Array.isArray(raw.attributes) ? raw.attributes : []).map((a) => [a.id, a.slug]),
  );

  const rawVariations = Array.isArray(raw.variations) ? raw.variations : [];
  const variations = rawVariations.map((v) =>
    typeof v === 'number' ? v : normalizeVariation(v, attrSlugMap),
  );

  return {
    ...raw,
    categories: Array.isArray(raw.categories) ? raw.categories : [],
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    images: (Array.isArray(raw.images) ? raw.images : []).map((img) =>
      normalizeImage(img as RawImage),
    ),
    attributes: Array.isArray(raw.attributes) ? raw.attributes : [],
    variations,
  } as Product;
}

/** Fetches all product slugs across all pages — used for generateStaticParams. */
export async function getAllProductSlugs(): Promise<string[]> {
  // Skip static pre-generation if the API URL is not configured (e.g. fresh Vercel deploy)
  if (!process.env.NEXT_PUBLIC_WP_URL) return [];
  const slugs: string[] = [];
  let page = 1;
  while (true) {
    const { items, meta } = await getProducts({ page, per_page: MAX_PER_PAGE });
    slugs.push(...items.map((p) => p.slug));
    if (page >= meta.total_pages) break;
    page++;
  }
  return slugs;
}
