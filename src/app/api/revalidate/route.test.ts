import { describe, expect, it, vi, beforeEach } from 'vitest';

const revalidatePath = vi.fn();

vi.mock('next/cache', () => ({ revalidatePath: (path: string) => revalidatePath(path) }));

const { POST } = await import('@/app/api/revalidate/route');

function request(body: unknown, secret?: string): Request {
  return new Request('https://shop.test/api/revalidate', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(secret ? { 'x-revalidate-secret': secret } : {}),
    },
    body: JSON.stringify(body),
  });
}

describe('revalidate route', () => {
  beforeEach(() => {
    revalidatePath.mockClear();
    delete process.env.REVALIDATE_SECRET;
  });

  it('refuses every caller when no secret is configured', async () => {
    const response = await POST(request({ paths: ['/products'] }, 'anything'));

    expect(response.status).toBe(503);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('refuses a wrong secret', async () => {
    process.env.REVALIDATE_SECRET = 'right';

    const response = await POST(request({ paths: ['/products'] }, 'wrong'));

    expect(response.status).toBe(401);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('revalidates the paths the plugin sends', async () => {
    process.env.REVALIDATE_SECRET = 'right';

    const response = await POST(
      request({ paths: ['/', '/products', '/products/cotton-shirt'] }, 'right'),
    );

    expect(response.status).toBe(200);
    expect(revalidatePath.mock.calls.map(([path]) => path)).toEqual([
      '/',
      '/products',
      '/products/cotton-shirt',
    ]);
  });

  it('drops anything that is not a site path', async () => {
    process.env.REVALIDATE_SECRET = 'right';

    await POST(request({ paths: ['https://evil.test/x', 42, '/products'] }, 'right'));

    expect(revalidatePath).toHaveBeenCalledTimes(1);
    expect(revalidatePath).toHaveBeenCalledWith('/products');
  });

  it('treats a malformed body as nothing to do', async () => {
    process.env.REVALIDATE_SECRET = 'right';

    const response = await POST(request({ nope: true }, 'right'));

    expect(response.status).toBe(200);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
