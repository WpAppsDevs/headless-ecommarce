import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';

/**
 * On-demand revalidation, called by the plugin when a product changes.
 *
 * Product pages and lists are cached for a minute; a price or a fulfilment
 * change should not wait that long, and a sold-out item should leave the shelf
 * at once. The plugin posts the affected paths here after a save.
 *
 * The secret is a header, not a query parameter: a query string ends up in
 * logs and referrers. Without `REVALIDATE_SECRET` the route refuses everything
 * rather than accepting any caller, and the plugin's one-minute cache stands.
 */
export async function POST(req: Request) {
  const expected = process.env.REVALIDATE_SECRET;

  if (!expected) {
    return NextResponse.json(
      { success: false, code: 'not_configured', message: 'Revalidation is not configured.' },
      { status: 503 },
    );
  }

  if (req.headers.get('x-revalidate-secret') !== expected) {
    return NextResponse.json(
      { success: false, code: 'forbidden', message: 'Invalid secret.' },
      { status: 401 },
    );
  }

  const body: unknown = await req.json().catch(() => null);
  const paths =
    typeof body === 'object' && body !== null && Array.isArray((body as { paths?: unknown }).paths)
      ? (body as { paths: unknown[] }).paths
      : [];

  const revalidated = paths
    .filter((path): path is string => typeof path === 'string' && path.startsWith('/'))
    .slice(0, 20);

  for (const path of revalidated) {
    revalidatePath(path);
  }

  return NextResponse.json({ success: true, revalidated });
}
