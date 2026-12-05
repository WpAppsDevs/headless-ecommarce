import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api/client';
import { ApiError } from '@/lib/errors';
import { resolveApiUrl } from '@/lib/api/client';

describe('resolveApiUrl', () => {
  it('joins a namespace path onto the WordPress base', () => {
    expect(resolveApiUrl('wpadhlwrapi/v1/products')).toBe(
      'http://wordpress.test/wp-json/wpadhlwrapi/v1/products',
    );
  });

  it('does not double the slash for a leading-slash path', () => {
    // This exact shape returned 404 rest_no_route from WordPress.
    expect(resolveApiUrl('/api/staff/access')).toBe(
      'http://wordpress.test/wp-json/api/staff/access',
    );
  });

  it('leaves an absolute URL alone', () => {
    expect(resolveApiUrl('https://example.test/x')).toBe('https://example.test/x');
  });
});

describe('apiClient error bodies', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads a bare WordPress error, keeping its code', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            code: 'mixed_fulfillment',
            message: 'A cart holds one fulfilment mode',
            data: { status: 400, cart: 'ready-order' },
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    await expect(apiClient('wpadhlwrapi/v1/cart/add')).rejects.toMatchObject({
      code: 'mixed_fulfillment',
      message: 'A cart holds one fulfilment mode',
    });
  });

  it('falls back to the envelope when success is false', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ success: false, code: 'out_of_stock', message: 'Only 2 left.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    const failure = await apiClient('wpadhlwrapi/v1/cart/add').catch((e: unknown) => e);

    expect(failure).toBeInstanceOf(ApiError);
    expect((failure as ApiError).code).toBe('out_of_stock');
  });
});
