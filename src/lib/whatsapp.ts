import { config } from '@/lib/config';

/**
 * Margin of the WhatsApp price enquiry, in one place.
 *
 * The shop already publishes a WhatsApp number for everything else, so a
 * second one would be a number to keep in step. This derives the digits from
 * that URL and writes the message: the product name, its page, and one line
 * saying what is being asked — a bare link invites "how much?" with no context.
 */
export function whatsappPriceLink(
  product: { name: string; slug: string },
  options: { siteUrl?: string } = {},
): string {
  const number = whatsappNumber();
  const site = (options.siteUrl ?? siteOrigin()).replace(/\/$/, '');
  const url = `${site}/products/${product.slug}`;
  const text = `হ্যালো, এই প্রোডাক্টটির দাম জানতে চাই:\n${product.name}\n${url}`;

  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/** The bare digits `wa.me` expects, without a plus or spaces. */
export function whatsappNumber(): string {
  const fromUrl = config.whatsappUrl.match(/wa\.me\/(\d+)/)?.[1];

  if (fromUrl) return fromUrl;

  return config.supportPhone.replace(/\D/g, '');
}

/**
 * The public site origin, for links inside a message.
 *
 * On the server the request host is not available here; `NEXT_PUBLIC_SITE_URL`
 * is the one place that knows, and a relative production default is better
 * than a message that links to localhost.
 */
function siteOrigin(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'https://najifasshop.com';
}
