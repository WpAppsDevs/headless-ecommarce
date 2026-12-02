import { describe, expect, it } from 'vitest';
import {
  buildStaffProductSchema,
  parsePrice,
  skuFromName,
  toStaffProductPayload,
  type StaffProductFormValues,
} from '@/lib/staff-product-schema';

const copy = {
  nameRequired: 'name',
  priceInvalid: 'price',
  sellInvalid: 'sell',
  sellAboveRegular: 'sell',
  resellInvalid: 'resell',
  resellAboveRegular: 'resell',
  pkrInvalid: 'pkr',
  categoryRequired: 'category',
  imageRequired: 'image',
  galleryLimit: 'gallery',
  quantityInvalid: 'quantity',
  setSizeRequired: 'setSize',
  moqInvalid: 'moq',
  priceRequiredForCatalog: 'price',
  pdfInvalid: 'pdf',
};

const schema = buildStaffProductSchema(copy);

function values(overrides: Partial<StaffProductFormValues> = {}): StaffProductFormValues {
  return {
    name: 'Cotton shirt',
    description: '',
    regularPrice: '1200',
    sellPrice: '1000',
    resellPrice: '900',
    pkrPrice: '3100',
    sku: '',
    stockMode: 'managed',
    stockQuantity: '4',
    backorders: 'no',
    stockStatus: 'instock',
    categoryIds: [18],
    brandIds: [],
    availability: 'ready-order',
    productType: 'simple',
    setSize: '',
    moq: '',
    catalogPdfId: 0,
    imageId: 101,
    galleryIds: [],
    status: 'draft',
    ...overrides,
  };
}

function issuePaths(input: StaffProductFormValues): string[] {
  const result = schema.safeParse(input);

  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]));
}

describe('staff product schema', () => {
  it('accepts a complete product', () => {
    expect(schema.safeParse(values()).success).toBe(true);
  });

  it('rejects a sell price above the regular price', () => {
    expect(issuePaths(values({ sellPrice: '1300' }))).toContain('sellPrice');
  });

  it('accepts a sell price equal to the regular price', () => {
    expect(schema.safeParse(values({ sellPrice: '1200' })).success).toBe(true);
  });

  it('rejects a zero sell price', () => {
    // This shipped once: 0 was read as "no discount" and the product went live
    // at ৳0.00 while its regular price still read 2500.
    expect(issuePaths(values({ sellPrice: '0' }))).toContain('sellPrice');
  });

  it('accepts an empty sell price as no discount', () => {
    expect(schema.safeParse(values({ sellPrice: '' })).success).toBe(true);
  });

  it('sends no sale price when the sell price is empty', () => {
    const payload = toStaffProductPayload(values({ sellPrice: '' }));

    expect(payload.sell_price).toBe('');
  });

  it('always sends an empty tag list', () => {
    // The form has no tag picker; availability is its own choice.
    expect(toStaffProductPayload(values()).tag_ids).toEqual([]);
  });

  it('rejects a zero regular price', () => {
    expect(issuePaths(values({ regularPrice: '0' }))).toContain('regularPrice');
  });

  it('rejects a malformed price', () => {
    expect(issuePaths(values({ regularPrice: '12,00' }))).toContain('regularPrice');
  });

  it('requires a category', () => {
    expect(issuePaths(values({ categoryIds: [] }))).toContain('categoryIds');
  });

  it('requires a featured image', () => {
    expect(issuePaths(values({ imageId: 0 }))).toContain('imageId');
  });

  it('caps the gallery at six images', () => {
    expect(issuePaths(values({ galleryIds: [1, 2, 3, 4, 5, 6, 7] }))).toContain('galleryIds');
  });

  it('requires a reseller price', () => {
    expect(issuePaths(values({ resellPrice: '' }))).toContain('resellPrice');
    expect(issuePaths(values({ resellPrice: '0' }))).toContain('resellPrice');
  });

  it('refuses a reseller price above the regular price', () => {
    expect(issuePaths(values({ resellPrice: '1300' }))).toContain('resellPrice');
  });

  it('accepts a reseller price equal to the regular price', () => {
    expect(schema.safeParse(values({ resellPrice: '1200' })).success).toBe(true);
  });

  it('sends the reseller price in the payload', () => {
    expect(toStaffProductPayload(values({ resellPrice: ' 900 ' })).resell_price).toBe('900');
  });

  it('requires a PKR price', () => {
    expect(issuePaths(values({ pkrPrice: '' }))).toContain('pkrPrice');
    expect(issuePaths(values({ pkrPrice: '0' }))).toContain('pkrPrice');
  });

  it('lets the PKR price exceed the taka price', () => {
    // A converted rupee figure is not comparable to the taka amount.
    expect(schema.safeParse(values({ pkrPrice: '9000' })).success).toBe(true);
  });

  it('sends the PKR price in the payload', () => {
    expect(toStaffProductPayload(values({ pkrPrice: ' 3100 ' })).pkr_price).toBe('3100');
  });

  it('rejects a negative quantity in managed mode', () => {
    expect(issuePaths(values({ stockQuantity: '-1' }))).toContain('stockQuantity');
  });

  it('ignores the quantity when stock is not tracked', () => {
    expect(schema.safeParse(values({ stockMode: 'status', stockQuantity: '-1' })).success).toBe(true);
  });

  it('builds the payload the plugin expects', () => {
    const payload = toStaffProductPayload(values({ sku: ' SH-1 ', name: ' Cotton shirt ' }));

    expect(payload.name).toBe('Cotton shirt');
    expect(payload.sku).toBe('SH-1');
    expect(payload.regular_price).toBe('1200');
    expect(payload.sell_price).toBe('1000');
    expect(payload.stock_quantity).toBe(4);
    expect(payload.category_ids).toEqual([18]);
    expect(payload.image_id).toBe(101);
  });

  it('parses prices without accepting grouped digits', () => {
    expect(parsePrice('1200')).toBe(1200);
    expect(parsePrice('1200.50')).toBe(1200.5);
    expect(parsePrice('1,200')).toBeNull();
    expect(parsePrice('')).toBeNull();
  });

  it('suggests a SKU from the name, lowercased and dashed', () => {
    expect(skuFromName('Cotton Shirt')).toBe('cotton-shirt');
    expect(skuFromName("  Men's  Panjabi — Blue  ")).toBe('men-s-panjabi-blue');
  });

  it('suggests nothing for a name with no latin characters', () => {
    expect(skuFromName('পাঞ্জাবি')).toBe('');
  });
});

describe('catalog rules', () => {
  it('requires a set size for a catalog', () => {
    expect(issuePaths(values({ productType: 'catalog' }))).toContain('setSize');
  });

  it('accepts a catalog with one of the sold sizes', () => {
    expect(schema.safeParse(values({ productType: 'catalog', setSize: '12' })).success).toBe(true);
  });

  it('rejects a set size the shop does not sell', () => {
    expect(issuePaths(values({ productType: 'catalog', setSize: '7' }))).toContain('setSize');
  });

  it('rejects a minimum order below one set', () => {
    expect(issuePaths(values({ productType: 'catalog', setSize: '10', moq: '0' }))).toContain('moq');
  });

  it('lets a pre-order catalog have no price at all', () => {
    const result = schema.safeParse(
      values({
        productType: 'catalog',
        setSize: '12',
        availability: 'pre-order',
        regularPrice: '',
        sellPrice: '',
        resellPrice: '',
        pkrPrice: '',
      }),
    );

    expect(result.success).toBe(true);
  });

  it('still refuses a priceless ready catalog', () => {
    expect(
      issuePaths(values({ productType: 'catalog', setSize: '12', regularPrice: '' })),
    ).toContain('regularPrice');
  });

  it('sends the catalog fields only for a catalog', () => {
    const payload = toStaffProductPayload(
      values({ productType: 'catalog', setSize: '12', moq: '2', catalogPdfId: 55 }),
    );

    expect(payload.product_type).toBe('catalog');
    expect(payload.set_size).toBe(12);
    expect(payload.moq).toBe(2);
    expect(payload.catalog_pdf_id).toBe(55);

    const simple = toStaffProductPayload(values());
    expect(simple.set_size).toBeNull();
    expect(simple.moq).toBeNull();
    expect(simple.catalog_pdf_id).toBe(0);
  });
});
