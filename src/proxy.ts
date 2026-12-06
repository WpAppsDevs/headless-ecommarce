import { NextResponse, type NextRequest } from 'next/server';
import { legacyTagFulfillment, legacyTagProductType } from '@/lib/legacy-filters';

/**
 * Lightweight route guard for pages that need a session.
 *
 * This checks cookie presence only. WordPress still authorizes every data
 * request, and the role-based landing happens in the client once the profile
 * (which carries the user's roles) is known. This exists so anonymous visitors
 * do not see the account, checkout or studio shell before the client-side
 * redirect runs.
 */
export function proxy(request: NextRequest) {
  const hasSession =
    request.cookies.has('refresh_token') || request.cookies.has('session_hint');

  const { pathname, search } = request.nextUrl;

  // The product list is public; the only thing it needs is the redirect for
  // availability links built before 1.9.0. A 301 keeps the old URL's ranking
  // and gets the visitor to the page without a round trip through HTML.
  if (pathname === '/products') {
    const legacyTag = request.nextUrl.searchParams.get('tag');
    const fulfillment = legacyTagFulfillment(legacyTag);
    const productType = legacyTagProductType(legacyTag);

    if (fulfillment || productType) {
      const url = request.nextUrl.clone();
      url.searchParams.delete('tag');

      if (fulfillment) url.searchParams.set('fulfillment', fulfillment);
      if (productType) url.searchParams.set('type', productType);

      return NextResponse.redirect(url, 301);
    }

    return NextResponse.next();
  }

  // The old staff door. One login serves everybody now, and the role decides
  // the landing, so this always goes to `/login` and asks for `/studio`.
  if (pathname.startsWith('/studio/login')) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    url.searchParams.set('redirect', '/studio');

    return NextResponse.redirect(url);
  }

  // The staff dashboard shares the one login; a signed-out visitor is sent
  // back to it with the studio path as the landing.
  if (pathname.startsWith('/studio')) {
    if (hasSession) return NextResponse.next();

    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    url.searchParams.set('redirect', `${pathname}${search}`);

    return NextResponse.redirect(url);
  }

  if (hasSession) return NextResponse.next();

  const url = request.nextUrl.clone();
  const target = `${pathname}${search}`;
  url.pathname = '/login';
  url.search = '';
  url.searchParams.set('redirect', target);

  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/products', '/account/:path*', '/checkout', '/studio/:path*'],
};
