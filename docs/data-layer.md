# Data layer

Everything that talks to WordPress lives in `src/lib/api/` or in a route handler under `src/app/api/`. Components should call those modules, not `fetch` WordPress directly.

## The two base namespaces

`config.apiBase` is `${NEXT_PUBLIC_WP_URL}/wp-json`. Two namespaces sit under it:

| Constant | Value | Used for |
| --- | --- | --- |
| `config.productsNs` | `wpadhlwrapi/v1` | products, cart, reviews, tracking, menus, store settings |
| `config.apiNs` | `api` | auth, user, checkout, orders, wishlist |

The names are historical. `productsNs` is not only products, and `apiNs` is not only account data.

## `apiClient`

`src/lib/api/client.ts` is the shared client for calls that should follow the standard response contract.

```ts
const cart = await apiClient<CartData>(`${config.productsNs}/cart`);
```

What it does:

1. Chooses the token: an explicit `token` option, otherwise `tokenCache` in the browser, otherwise none.
2. Resolves relative paths against `config.apiBase`.
3. Retries once after 500 ms on a network failure (not on an HTTP error).
4. On a browser 401, runs one shared refresh promise, retries with the new token, and calls the unauthorized callback if the retry is still 401.
5. Parses JSON. `{ success: false }` becomes an `ApiError` with the server code and message. A non-2xx response without that shape throws `http_error` with the status. A body-less response also throws. Otherwise returns `json.data` when present, or the whole body.

What it does not do:

- It does not refresh on the server. Server callers pass a token or let the request fail.
- It does not retry idempotently. The 500 ms retry is for network failure only; a failed HTTP request is returned or thrown immediately.

`tokenCache` is module memory. In the browser it survives route changes but not a reload. It is populated by `authStore.login()`, `authStore.register()`, and the refresh flow.

`setOnUnauthorized()` exists to avoid a circular import between the client and the auth store. `authStore` registers the callback at module load. The callback:

- reads whether a real access token existed,
- clears the token cache and auth state,
- clears the cart,
- for a guest token failure, drops the stale `cart_token` and does not redirect,
- for a real session, redirects to `/login` unless already there.

## Browser or server?

Several API modules choose a path at runtime:

```ts
const isClient = typeof window !== 'undefined';
const url = isClient
  ? `/api/reviews/product/${productId}`
  : `${config.apiBase}/${config.productsNs}/reviews/product/${productId}`;
```

This pattern exists because:

- The browser uses proxies for authenticated endpoints to avoid CORS.
- The server can call WordPress directly, and can use Next.js caching.
- The same function is imported by both server pages and client components.

When adding a function, keep both branches or document why only one runtime is supported.

## Module by module

### `products.ts`

- `getProducts(params)` calls `GET /wpadhlwrapi/v1/products` with `page`, `per_page`, `category`, `brand`, `tag`, `search`. `per_page` is clamped to 100.
- It normalizes missing arrays and image fields, then returns `{ items, meta }`.
- `getProduct(slug)` calls the detail endpoint and normalizes variations. List responses contain variation IDs; detail responses contain full variation objects.
- `getAllProductSlugs()` walks every page at 100 per page. It returns `[]` when `NEXT_PUBLIC_WP_URL` is unset, which keeps a fresh deployment buildable.
- Uses `next: { revalidate: 60 }`.

Raw API images may use `src` or `url`. Always run them through `normalizeImage()`.

### `cart.ts`

- All four operations (`add`, `get`, `update`, `remove`) use `apiClient`.
- The guest JWT is read from `localStorage['cart_token']` and passed as `token`. For a signed-in user there is no guest token, so `apiClient` falls back to the access token.
- `add` accepts an attribute map and serializes it as `{ attributes: {...} }` in `meta`.
- `apiShippingQuote(state)` asks `POST /cart/shipping-quote` for the exact figure a district's shipment will cost. It is display only: the order recalculates the charge on the server, so a stale page cannot set a price.
- The reply's `guest_token` is stored by a `withGuestToken` wrapper. A dead guest token (a month-old one, `jwt_expired` or `session_expired`) is dropped and the call is made once more as a fresh guest; `update` and `remove` refuse instead of retrying, because a new cart cannot hold the line they were asked to change.
- Types are string-heavy (`quantity`, `price`, IDs) because that is what the API returns.

### `checkout.ts`

- `getUser()` and `placeOrder()` use `/api/auth/me` and `/api/checkout` in the browser; on the server they use `apiClient`.
- `getCountries()` calls `wpadhlwrapi/v1/countries` directly.
- `placeOrder` sends `gateway`, optional `payment_data`, billing and optional shipping. There is no shipping method or cost in the payload: the server prices the delivery from the shop's own rate and the address. Both arguments are still declared by the plugin for compatibility, and ignored.

### `orders.ts`

- Uses raw `fetch`, not `apiClient`, because it needs the `meta` pagination object.
- Browser URL is `/api/account/orders`; server URL is the WordPress `api/orders`.
- `filterCheckoutDrafts()` removes `checkout-draft` orders and adjusts `total` and `total_pages`.
- Throws `ApiError` when `success` is false.

### `reviews.ts`

- Reads: `getProductReviews`, `getRatingAggregate`, `getRandomReviews`.
- Writes: `submitReview`, `uploadReviewMedia`, `deleteReview`.
- Writes always go through `/api/reviews/*` and use the in-memory token.
- `uploadReviewMedia` uploads one file per request. It must not set `Content-Type`; the browser adds the multipart boundary.
- Aggregate and random endpoints return `null`/`[]` on failure instead of throwing. The product page treats a missing aggregate as "no reviews".

### `staff-products.ts`

- `getStaffAccess()` asks WordPress whether this token may use the dashboard. The plugin decides by role (`ns_staff` or `administrator`), not by capability; the storefront also reads `roles` from the profile to route a sign-in, and asks WordPress again on every dashboard mount so a revoked role still closes the door. The client's copy is navigation, never authorization.
- `getStaffOptions()` returns categories, tags (availability tags excluded), brands, the two availability term ids and the form limits.
- Both go through `/api/staff/*` proxies, which forward the bearer token and return the upstream status. A 403 is a normal answer, not an error to retry.
- `resolveApiUrl()` in `client.ts` strips a leading slash before joining `config.apiBase`. Without it, `apiClient('/api/staff/access')` produced `…/wp-json//api/staff/access`, which WordPress answers with `404 rest_no_route` while its JWT middleware still 401s the bare path — a mismatch that looked exactly like "the plugin is not deployed".
- Payloads are normalized with guards (`normalizeAccess`, `normalizeOptions`, `normalizeStaffProduct`, `normalizeStaffImage`); nothing is cast.
- `uploadStaffImage(file)` posts multipart to `/api/staff/media` and must not set `Content-Type`; `deleteStaffImage(id)` and `updateStaffImageAlt(id, alt)` act on one attachment.
- `listStaffProducts`, `getStaffProduct`, `createStaffProduct`, `updateStaffProduct`, `trashStaffProduct` are the product calls. Create takes an `Idempotency-Key` derived from the form's `useId()`, so a double submit replays the first product.
- `src/lib/staff-product-schema.ts` holds the form schema and the payload builder; the plugin re-validates everything it receives.

### `tracking.ts`

- `searchTracking({ email, order_id })` posts to `/api/tracking/search`.
- `getTrackingByOrderId(id)` gets `/api/tracking/order/:id` and attaches the bearer token in the browser.
- `normalizeTrackingResult()` flattens three backend shapes into `{ entries }`.
- `normalizeTimeline()` keeps a backend "Order Placed" event, corrects its date to `order.created_at` when present, and creates one if the timeline is empty.
- `no_orders_found` and `not_found` become an empty result; other failures throw.

### `wishlist.ts`

- Every function calls a `/api/wishlist` proxy, because wishlist is authenticated.
- `apiGetWishlist` normalizes product images and arrays the same way `products.ts` does.
- A toggle returns `{ in_wishlist, count }`. The store reconciles optimistic state with that response.

### `filters.ts`

- Fetches categories, tags, brands, and attributes in parallel.
- Uses `safeFetchArray` / `safeFetchObject`: a 404, network error, or parse error becomes an empty collection.
- Caches for 6 hours.
- Extracts `pa_color` and `pa_size` terms from the attributes object.

### `menus.ts`

- Reads `GET /wpadhlwrapi/v1/menus/:location`.
- Keeps top-level items only, sorts by `order`, converts absolute WordPress URLs to relative paths.
- Caches for 5 minutes and returns `[]` on any failure.

## Route handlers

| Route | Upstream | Notes |
| --- | --- | --- |
| `POST /api/auth/login` | `api/auth/login` | Sets `access_token` (1 h), `refresh_token` (14 d), and readable `session_hint` cookies; returns user and access token. |
| `POST /api/auth/register` | `api/auth/register` | Same cookies; returns 201. |
| `POST /api/auth/refresh` | `api/auth/refresh` | Reads the refresh cookie; accepts `access_token` or `token` in the response; returns the profile the plugin includes with the new token (falling back to `api/user`); rotates the refresh cookie if the plugin returns one; expires cookies on failure. |
| `POST /api/auth/logout` | none | Expires the access, refresh, and session hint cookies. Does not call WordPress. |
| `GET /api/auth/me` | `api/user` | Requires an `Authorization` header. |
| `POST /api/auth/forgot-password` | `api/auth/forgot-password` | Pure proxy. |
| `POST /api/auth/reset-password` | `api/auth/reset-password` | Pure proxy. |
| `POST /api/checkout` | `api/checkout` | Requires a token; forwards the body. The body carries no shipping method or cost — the server prices delivery. |
| `POST /api/revalidate` | none | The plugin's on-demand revalidation for product pages and lists. Requires `x-revalidate-secret` to match `REVALIDATE_SECRET`; answers 503 `not_configured` when the secret is unset, so the one-minute cache simply stands. |
| `PUT /api/account/profile` | `api/user` | Requires a token; forwards the body to the plugin's profile update. |
| `GET /api/account/orders` | `api/orders` | Requires a token; filters drafts; repairs pagination. |
| `GET/POST /api/wishlist` | `api/wishlist` | Requires a token for meaningful results; forwards query. |
| `DELETE /api/wishlist/:id` | `api/wishlist/:id` | Requires a token. |
| `GET /api/wishlist/check/:id` | `api/wishlist/check/:id` | Requires a token. |
| `POST /api/reviews/create` | `api/reviews/create` | Requires a token. |
| `DELETE /api/reviews/:id` | `api/reviews/:id` | Requires a token. |
| `POST /api/reviews/media/upload` | `api/reviews/media/upload` | Requires a token; forwards multipart form data without setting `Content-Type`. |
| `GET /api/reviews/product/:id` | `wpadhlwrapi/v1/reviews/product/:id` | No cache. |
| `GET /api/reviews/aggregate/:id` | `wpadhlwrapi/v1/reviews/aggregate/:id` | 5-minute server cache. |
| `GET /api/reviews/random` | `wpadhlwrapi/v1/reviews/random` | 10-minute server cache. |
| `POST /api/tracking/search` | `api/tracking/search` | Public. Forwards the JSON body without an auth header. |
| `GET /api/tracking/order/:id` | `api/tracking/order/:id` | Requires a token. |
| `GET /api/store-settings` | `wpadhlwrapi/v1/store-settings` | 1-hour server cache and CDN headers. |
| `POST /api/newsletter` | Mailchimp | Secret stays server-side. Returns 503 when unconfigured, 422 on invalid email, and succeeds for an existing member. |
| `POST /api/errors` | optional webhook | Logs client error reports; caps the body at 16 KB; forwards to `ERROR_REPORT_WEBHOOK_URL` when set. |

Most handlers catch every error and return `{ success: false, code: 'server_error', message }` with status 500. They do not distinguish a WordPress timeout from a parse failure.

## Response shape

The wrapper usually returns:

```json
{ "success": true, "data": {}, "meta": {} }
```

Some endpoints return a bare array or wrap the array at the top level. `menus.ts` accepts both. `apiClient` unwraps `data`; raw fetchers do not.

## Invariants

- Treat array fields as untrusted. The API may return `{}` where an array is expected; normalizers guard products, wishlist, reviews, and tracking.
- Accept either image field name, `src` or `url`.
- Expect variation IDs in list responses and objects in detail responses.
- Keep the refresh token server-side; only the access token leaves the auth route.
- A guest cart failure must not force a login redirect.
- Hide `checkout-draft` from every customer view.

## Related

- [state-management.md](state-management.md)
- [flows/authentication.md](flows/authentication.md)
- [flows/cart-and-checkout.md](flows/cart-and-checkout.md)
- [ADR-0004](adr/0004-proxy-route-handlers.md)
