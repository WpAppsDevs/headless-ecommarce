# Glossary

Terms used across this storefront, the WordPress wrapper API, and the docs in `docs/`.

## Storefront

**Headless storefront** — this Next.js app. It renders the shop and talks to WordPress over HTTP; WordPress does not render these pages.

**Wrapper API** — the WordPress plugin that exposes WooCommerce data under `/wp-json`. Two namespaces matter:
- `wpadhlwrapi/v1` — catalog, cart, reviews, tracking, menus, store settings. Base is `config.productsNs`.
- `api` — auth, user profile, checkout, orders. Base is `config.apiNs`.

**Storefront checkout** — a checkout session where the browser collects addresses and chooses a gateway. The order is created by WordPress through `POST /wp-json/api/checkout`.

**Staging checkout** — this working copy at `Local Sites/headlessecf/app/public`. It points at a WordPress site through `NEXT_PUBLIC_WP_URL`. The WordPress install is a separate repository and is not covered by these docs.

**ISR** — Incremental Static Regeneration. Pages export `revalidate = 60` or call `fetch(..., { next: { revalidate } })` so a cached page refreshes in the background.

**RSC** — React Server Component. A component with no `'use client'` directive that runs on the server and can read the API directly.

**Hydration** — the client-side pass that restores a Zustand store after a page load. `AuthHydrator`, `CartHydrator`, `WishlistHydrator`, and `CurrencyHydrator` each run one hydration function inside a `useEffect`.

**Hydrator** — a client component that renders nothing and calls one store's hydration action once per page load.

## Identity and sessions

**Access token** — short-lived JWT returned by WordPress. It lives in module memory in `src/lib/api/client.ts` (`tokenCache`) and in an httpOnly `access_token` cookie. Client code sends it as `Authorization: Bearer <token>`.

**Refresh token** — 14-day token stored in the httpOnly `refresh_token` cookie. `POST /api/auth/refresh` exchanges it for a new access token.

**Token cache** — the module-scoped variable behind `tokenCache`. It is not persisted. On a reload, `authStore.hydrate()` can recover an access token through the refresh flow when it sees a guest cart token, a cached token, or the `session_hint` cookie.

**Guest cart token** — a JWT returned only on the first successful add for a new guest session. It is stored in `localStorage['cart_token']` and sent as the bearer token for guest cart calls. It is not the same thing as the **cart token**.

**Cart token** — a UUID identifying the cart row. It is returned as `cart_token` by every cart endpoint and is not an auth credential.

**`cart_token`** — the localStorage key that holds the guest cart JWT. The name collides with the cart UUID above; read the context.

**Session expiry** — a 401 that survives one refresh attempt. The API client calls the callback registered by `authStore`, clears auth, cart, and wishlist state, and redirects to `/login` only if a real user session existed.

## Catalog

**Product** — a WooCommerce product, normalized in `src/lib/api/products.ts` to `Product`.

**Variable product** — a product with variations. Its attributes (`pa_color`, `pa_size`, …) select a **variation**.

**Variation** — a concrete SKU with its own price, stock status, and image. The API returns variation IDs in list responses and full variation objects in detail responses; the client normalizes both.

**Attribute slug** — the key used for variation matching, for example `pa_color`. `ProductAttribute` carries the ID-to-slug map used to build `ProductVariation.attributes`.

**Filter set** — the categories, tags, brands, and `pa_color`/`pa_size` terms fetched by `getProductFilters()` for the shop sidebar.

**Purchasable variation** — a variation a customer can add to the cart right now.

**Fulfilment type** — the one answer a product carries about how it is bought: `ready-order` or `pre-order`. It is a `fulfillment_type` taxonomy term the plugin stores, and the API sends it on every product. It replaced the two availability tags in 1.9.0.
_Avoid_: Availability tag, stock mode

**Ready Order** — the stock-backed fulfilment type. Stock is tracked, backorders are off, and a product at zero stock reads out of stock. The Ready Stock collection is the Ready Order products that still have something purchasable.
_Avoid_: Ready Stock (the collection), in stock, available now

**Ready Stock** — the merchandising collection of Ready Order products with at least one purchasable variation. A product that sells out leaves the collection but stays in the general catalog.
_Avoid_: In stock, available now

**Pre-Order** — the fulfilment type for a product bought before the 15–25 day import window. Stock is not tracked and the product is always buyable, except an unpriced catalog. The window is `PRE_ORDER_WINDOW_DAYS` in `src/lib/delivery.ts`; every surface that quotes it renders those numbers, and 15–25 is final.
_Avoid_: Backorder (unless the API field literally says `onbackorder`), pre-sale, pre-order tag

**Sold out** — a product with no purchasable variation right now. It is not Ready Stock, but it stays visible in the general catalog with a sold-out state and its product page stays reachable.
_Avoid_: Unavailable

**Catalog product** — a WooCommerce product of type `catalog`, sold in **sets**: one stock unit is one set of `set_size` pieces (6, 10 or 12), and the price is the set's. It carries a minimum order quantity (`moq`) and may carry a downloadable PDF. It can be Ready Order or Pre-Order; an unpriced Pre-Order catalog has `price_visible: false` and shows the WhatsApp enquiry instead of a cart button.
_Avoid_: Wholesale, line sheet

**Catalog PDF** — the downloadable file a catalog product carries, sent as `catalog_pdf: { url, filename, size_bytes }`. Public: no login.

**Price visible** — the API flag that says whether a figure exists. `false` means `price` is `null`, and a surface must show the enquiry rather than a formatted zero.

**Set size** — how many pieces one catalog set holds. **MOQ** — the minimum number of sets a customer may order; the cart refuses less and the quantity input starts there.

**Catalog** — the B2B line sheet or product list used for wholesale buying. It is not a storefront product collection.
_Avoid_: Wholesale

**Wholesale** — the B2B buying programme — pricing, MOQ, and terms — offered to resellers. It is not the catalog asset.
_Avoid_: Catalog

**Checkout draft** — a WooCommerce order with status `checkout-draft`. These are incomplete records and are filtered out of every order-facing view by `src/lib/order-utils.ts`.

**Regular price** — the list price of a product, shown struck through when the product is discounted.

**Sell price** — the price a customer actually pays. It equals the regular price when there is no discount.
_Avoid_: Selling price, discounted price

**Reseller price** — the B2B figure the wholesale channel quotes from (resellers, bulk buyers). Required on every product, greater than zero, and never above the regular price. It is product metadata, not a WooCommerce sale price, and the storefront never reads it: staff and administrators only.
_Avoid_: Wholesale price, dealer price, resell rate

**PKR price** — the same product priced in Pakistani rupees, for resellers who buy in that currency. Required, greater than zero, and not bounded by the taka regular price: a converted figure is not comparable to it. Like the reseller price it is product metadata the storefront never reads.
_Avoid_: Rupee price, Pakistan price

**Product brand** — the maker or label a product belongs to. A brand is always chosen from the existing list; staff never invent one per product.
_Avoid_: Band

## Staff dashboard

**Staff member** — a WordPress user with the `ns_staff` role ("NS Shop Staff"), allowed to add products and manage the ones they created. Administrators reach the dashboard too. Not a shop manager, and a shop manager is not staff.
_Avoid_: Product Uploader (the old role name), admin, shop manager, editor

**Product uploader** — the staff member's job: creating and correcting simple products from the staff dashboard. A description of the work, not a role name.

**NS Studio** — the name the staff dashboard shows for its own surface, under the signed-in staff member's identity.

**Staff dashboard** — the chrome-free staff surface under `/studio`. It is not part of the storefront and shows no cart, wishlist or announcement bar.

## Cart and orders

**Cart line** — one row in the cart API response (`CartItem`). IDs are strings in the API type but numeric in update/remove calls; callers convert.

**Shipping method** — an option returned by the cart API (`free_shipping`, `local_pickup`, `flat_rate`). `getShippingMethods()` falls back to hardcoded defaults when the API omits them.

**Order** — a WooCommerce order returned by `GET /wp-json/api/orders`, with line items, billing, shipping, totals, and refunds.

**BACS** — bank transfer. The default gateway in the checkout form. The order is created as pending and payment details arrive by email.

**Stripe gateway** — card payment. `StripeForm` creates a PaymentMethod in the browser; `CheckoutForm` sends its ID to `/api/checkout` as `payment_data.payment_method_id`.

**Order confirmation** — `/order-confirmation/[id]`. It reads a small `OrderResult` from `sessionStorage` (`order_<id>`) and, when that is missing, looks up a recent order for a signed-in user.

## Reviews

**Review** — a product review with rating, title, content, author, optional media, and moderation status (`pending`, `approved`, `rejected`).

**Review aggregate** — rating total, average, and per-star distribution for one product, used by the rating summary and JSON-LD.

**Review eligibility** — the rules that decide whether the "Write Review" action appears on an order card: the order is paid (`completed` or `processing`), it is not fully refunded, and the product has not already been reviewed in this session.

## Tracking

**Tracking entry** — one order plus its carrier info and timeline. `normalizeTrackingResult()` accepts three backend response shapes and always returns `{ entries: TrackingOrderEntry[] }`.

**Tracking timeline** — ordered shipping events. If the backend returns no events, the normalizer builds an "Order Placed" event from `order.created_at`.

## State and data

**Store** — a Zustand store in `src/stores/`. There is one store per domain: auth, cart, wishlist, reviews, currency.

**Proxy route** — a Next.js route handler under `src/app/api/` that forwards a request to WordPress. It exists for CORS, cookie handling, caching, or response normalization.

**Direct call** — a browser `fetch` to the WordPress base URL that bypasses a proxy. Catalog reads and cart writes currently use this path.

**Optimistic update** — the store changes local state before the network call resolves, then reconciles or rolls back. Cart add and wishlist toggle use it.

## Localization

**Locale** — the display language a visitor is reading: `en` or `bn`. It is a UI preference, not commerce data. WordPress owns product, order, and account language and does not participate.

**Default locale** — `en`. The answer for a visitor with no locale cookie, which also means the answer every search crawler receives.
_Avoid_: Fallback locale (it implies a per-string fallback, which this does not do)

**Locale cookie** — the `locale` cookie, read in the root layout, written by the language switcher. It is the single source of truth for the locale; there is no store, no `localStorage` copy, and no URL segment.

**Translation dictionary** — the message map for one locale (`src/i18n/en.ts`, `src/i18n/bn.ts`), grouped by surface. Chrome strings live here, flat and keyed; support-page bodies live as JSX beside their page.

**Bilingual surface** — a part of the UI that has copy in both dictionaries. Phase 1's bilingual surfaces are the announcement bar, the header, the footer, and the five pages under সহায়তা.

## Design

**Brand token** — a CSS variable in `src/app/globals.css` (`--brand-accent`, `--brand-text`, …) exposed as a Tailwind utility (`bg-brand-accent`). Change the token, not the component.

**Design variant** — the project mixes two visual languages: the maroon/cream product-detail style (`#9E2F45`, `#1F2A3C`, Playfair) and the shadcn base-nova style used by auth and account pages. Docs call out which one a screen follows.
