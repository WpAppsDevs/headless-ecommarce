# ADR-0009: Fulfilment and price visibility come from the server

## Status

Accepted. Supersedes the tag half of [ADR-0006](0006-ready-stock-is-stock-backed.md); the stock-reading half still stands.

## Context

Availability used to be two `product_tag` terms, `ready-stock` and `pre-order`. A tag is a public label an editor may retype, and it travelled in the same list as free tags, so "one answer per product" was enforced by whichever surface remembered to. The storefront also had to guess a price: an empty `price` string could mean "no discount", "not loaded yet", or "this product is quoted on WhatsApp".

Two new product kinds make the guesswork worse. A catalog is a set — one stock unit is 6, 10 or 12 pieces, and the price is the set's. A catalog bought ahead of the import window may have no price at all, and the shop asks on WhatsApp instead.

## Decision

- The answer is a term of the `fulfillment_type` taxonomy, `ready-order` or `pre-order`, exactly one per product. The plugin stores it and enforces the stock rules that follow from it. The storefront only reads it.
- Products carry `price_visible`. When it is `false`, `price` is `null`, not `""`.
- A catalog reports `set_size`, `moq` and a `catalog_pdf` object.
- The list API filters by `fulfillment` and `type`, so Ready Order, Pre-order and catalog pages are server-filtered instead of filtered in the browser.
- The cart refuses a product WooCommerce will not sell, a catalog line below its MOQ, and a cart holding two fulfilment modes.

## Consequences

- The storefront never infers availability or price from a tag or an empty string; `isPreOrder`, `isPriceVisible` and `isCatalog` read the server's answer.
- Old `?tag=ready-stock` and `?tag=pre-order` links redirect to `?fulfillment=…`, so bookmarks and the WordPress menu keep working. Free tags keep their own filter, untouched.
- `price: string | null` reaches components. A priced-less catalog shows the WhatsApp enquiry where a price would be, and the cart button never appears for it.
- A product saved by an older plugin build has no `fulfillment_type`; the helpers fall back to the legacy tag so a cached page stays honest during the deploy.
- Ready Stock still excludes sold-out products, because a product is `ready-order` and published with zero stock. The collection is fetched in one pass and paginated in the storefront, as ADR-0006 established.

## Related

- [GLOSSARY.md](../../GLOSSARY.md)
- [data-layer.md](../data-layer.md)
- [ADR-0006](0006-ready-stock-is-stock-backed.md)
