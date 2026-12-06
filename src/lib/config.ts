const WP_URL = (process.env.NEXT_PUBLIC_WP_URL ?? '').replace(/\/$/, '');

if (!WP_URL && typeof window === 'undefined') {
  console.warn(
    '[config] NEXT_PUBLIC_WP_URL is not set. ' +
    'Add it to your .env.local (local) or Vercel Environment Variables (production).',
  );
}

export const config = {
  apiBase: WP_URL + '/wp-json',
  productsNs: 'wpadhlwrapi/v1',
  apiNs: 'api',
  siteName: process.env.NEXT_PUBLIC_SITE_NAME ?? "Najifa's Shop",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? 'support@najifasshop.com',
  /** E.164, used for `tel:` and `wa.me` links. */
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? '+8801841654663',
  /** Grouped for display; Intl does not format phone numbers consistently across locales. */
  supportPhoneDisplay: process.env.NEXT_PUBLIC_SUPPORT_PHONE_DISPLAY ?? '+880 1841-654663',
  whatsappUrl: process.env.NEXT_PUBLIC_WHATSAPP_URL ?? 'https://wa.me/8801841654663',
  /**
   * Digits `wa.me` expects, from `NEXT_PUBLIC_WHATSAPP_NUMBER` when set, and
   * otherwise parsed out of `whatsappUrl` so the shop keeps one number.
   */
  whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '').replace(/\D/g, ''),
  facebookUrl:
    process.env.NEXT_PUBLIC_FACEBOOK_URL ?? 'https://www.facebook.com/najifasshop/',
  instagramUrl:
    process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? 'https://instagram.com/najifasshop/',
  hero: {
    title: process.env.NEXT_PUBLIC_HERO_TITLE ?? 'Shop the Latest Collection',
    subtitle:
      process.env.NEXT_PUBLIC_HERO_SUBTITLE ??
      'Discover premium products, delivered fast.',
    ctaText: process.env.NEXT_PUBLIC_HERO_CTA_TEXT ?? 'Shop All Products',
    ctaLink: process.env.NEXT_PUBLIC_HERO_CTA_LINK ?? '/products',
  },
} as const;

export type Config = typeof config;
