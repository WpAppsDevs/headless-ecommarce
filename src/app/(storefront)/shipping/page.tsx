import type { Metadata } from 'next';
import { getDictionary } from '@/i18n/get-dictionary';
import { getLocale } from '@/i18n/server';
import { localized } from '@/i18n/localized';
import { getShippingSettings } from '@/lib/shipping-server';
import { ShippingContentEn } from './content/En';
import { ShippingContentBn } from './content/Bn';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = getDictionary(await getLocale()).pages.shipping;
  return { title, description };
}

export default async function ShippingPage() {
  // Every rate on this page comes from the shop's own settings, so a price
  // change in wp-admin reaches the page without a deploy.
  const settings = await getShippingSettings();

  return localized(await getLocale(), {
    en: <ShippingContentEn settings={settings} />,
    bn: <ShippingContentBn settings={settings} />,
  });
}
