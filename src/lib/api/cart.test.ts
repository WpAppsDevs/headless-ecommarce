import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiAddToCart, apiRemoveCartItem } from '@/lib/api/cart';

/**
 * A guest token lasts a month. One left in localStorage after that made every
 * add fail with a 401 even though a fresh guest cart would have worked — and
 * the store only ever wrote a token when localStorage had none, so the dead one
 * stayed for good.
 *
 * These tests hold both halves of the cure: an add recovers with a new cart,
 * while an update or remove refuses to pretend, because a new cart cannot hold
 * the line it is asked to change.
 */

const store = new Map<string, string>();

const DEAD = 'dead-token';
const FRESH = 'fresh-token';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const cartPayload = {
  success: true,
  data: {
    items: [],
    cart_token: 'cart-uuid',
    guest_token: FRESH,
    shipping: { mode: 'pre-order', from: 0, to: 0 },
  },
};

/** Only the cart's own calls; a 401 also sends the client to /api/auth/refresh. */
function cartCalls(fetchMock: ReturnType<typeof vi.fn>, path: string) {
  return fetchMock.mock.calls.filter(([url]) => String(url).includes(path));
}

function expired() {
  return jsonResponse({ code: 'jwt_expired', message: 'The token has expired.' }, 401);
}

describe('a guest token that has expired', () => {
  beforeEach(() => {
    store.clear();
    store.set('cart_token', DEAD);

    // Node has no localStorage; the module reads window.localStorage.
    const localStorageStub = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };

    vi.stubGlobal('localStorage', localStorageStub);
    vi.stubGlobal('window', { localStorage: localStorageStub });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is replaced on an add, and the new one is kept', async () => {
    let attempts = 0;

    const fetchMock = vi.fn(async (input: unknown) => {
      if (String(input).includes('/cart/add')) {
        attempts += 1;
        return attempts === 1 ? expired() : jsonResponse(cartPayload);
      }
      return jsonResponse({ success: false }, 401);
    });

    vi.stubGlobal('fetch', fetchMock);

    const data = await apiAddToCart(42, 0, 1);

    expect(data.cart_token).toBe('cart-uuid');
    expect(store.get('cart_token')).toBe(FRESH);

    const calls = cartCalls(fetchMock, '/cart/add');
    expect(calls).toHaveLength(2);
    expect((calls[0][1] as RequestInit).headers).toMatchObject({
      Authorization: `Bearer ${DEAD}`,
    });
    expect(
      ((calls[1][1] as RequestInit).headers as Record<string, string>).Authorization,
    ).toBeUndefined();
  });

  it('is not replaced on a remove: a new cart cannot hold the line', async () => {
    const fetchMock = vi.fn(async (input: unknown) =>
      String(input).includes('/cart/remove') ? expired() : jsonResponse({ success: false }, 401),
    );

    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRemoveCartItem(7)).rejects.toMatchObject({ code: 'cart_expired' });

    // One attempt only, and the dead token is gone so the cart stops retrying it.
    expect(cartCalls(fetchMock, '/cart/remove')).toHaveLength(1);
    expect(store.has('cart_token')).toBe(false);
  });

  it('does not retry a rejection that is not about the token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        { success: false, code: 'mixed_fulfillment', message: 'A cart holds one mode.' },
        400,
      ),
    );

    vi.stubGlobal('fetch', fetchMock);

    await expect(apiAddToCart(42, 0, 1)).rejects.toMatchObject({
      code: 'mixed_fulfillment',
    });

    expect(cartCalls(fetchMock, '/cart/add')).toHaveLength(1);
    expect(store.get('cart_token')).toBe(DEAD);
  });

  it('gives up when the second call is rejected too', async () => {
    const fetchMock = vi.fn(async (input: unknown) =>
      String(input).includes('/cart/add') ? expired() : jsonResponse({ success: false }, 401),
    );

    vi.stubGlobal('fetch', fetchMock);

    await expect(apiAddToCart(42, 0, 1)).rejects.toBeTruthy();
    expect(cartCalls(fetchMock, '/cart/add')).toHaveLength(2);
  });
});
