import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Clock, MessageCircle, Plane, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { HeroPrimaryAction } from '@/lib/product-availability';
import { config } from '@/lib/config';
import { cn } from '@/lib/utils';
import { PRE_ORDER_WINDOW_DAYS, READY_STOCK_WINDOW_DAYS } from '@/lib/delivery';
import { formatRange } from '@/i18n/format';
import { getDictionary } from '@/i18n/get-dictionary';
import { getLocale } from '@/i18n/server';
import { interpolate } from '@/i18n/interpolate';

interface Cta {
  href: string;
  label: string;
  Icon: LucideIcon;
  external?: boolean;
}

function CtaButton({ cta, primary }: { cta: Cta; primary: boolean }) {
  const className = cn(
    'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border-2 px-7 py-3.5 text-sm font-bold uppercase tracking-[0.08em] whitespace-nowrap transition sm:w-auto',
    primary
      ? 'border-transparent bg-brand-accent-strong text-white hover:bg-brand-accent-strong-hover'
      : 'border-brand-wine bg-brand-wine/10 text-brand-wine hover:bg-brand-wine/15',
  );
  const Icon = cta.Icon;
  const content = (
    <>
      <Icon className="h-4 w-4 shrink-0" strokeWidth={2} />
      {cta.label}
    </>
  );

  return cta.external ? (
    <a href={cta.href} target="_blank" rel="noopener noreferrer" className={className}>
      {content}
    </a>
  ) : (
    <Link href={cta.href} className={className}>
      {content}
    </Link>
  );
}

interface HeroMode {
  headline: string;
  body: string;
  primary: Cta;
  secondary: Cta;
}

export async function HeroSlider({
  primaryAction = 'ready-stock',
}: {
  primaryAction?: HeroPrimaryAction;
}) {
  const locale = await getLocale();
  const copy = getDictionary(locale).home.hero;
  const preOrderWindow = formatRange(locale, PRE_ORDER_WINDOW_DAYS.min, PRE_ORDER_WINDOW_DAYS.max);
  const readyStockWindow = formatRange(
    locale,
    READY_STOCK_WINDOW_DAYS.min,
    READY_STOCK_WINDOW_DAYS.max,
  );

  const HERO_MODES: Record<HeroPrimaryAction, HeroMode> = {
    'ready-stock': {
      headline: copy.modes.readyStock.headline,
      body: copy.modes.readyStock.body,
      primary: {
        href: '/products?fulfillment=ready-order',
        label: copy.modes.readyStock.primary,
        Icon: ShoppingBag,
      },
      secondary: {
        href: '/products?fulfillment=pre-order',
        label: copy.modes.readyStock.secondary,
        Icon: Clock,
      },
    },
    'pre-order': {
      headline: copy.modes.preOrder.headline,
      body: interpolate(copy.modes.preOrder.body, { window: preOrderWindow }),
      primary: {
        href: '/products?fulfillment=pre-order',
        label: copy.modes.preOrder.primary,
        Icon: Clock,
      },
      secondary: {
        href: config.whatsappUrl,
        label: copy.modes.preOrder.secondary,
        Icon: MessageCircle,
        external: true,
      },
    },
    contact: {
      headline: copy.modes.contact.headline,
      body: copy.modes.contact.body,
      primary: {
        href: config.whatsappUrl,
        label: copy.modes.contact.primary,
        Icon: MessageCircle,
        external: true,
      },
      secondary: { href: '/products', label: copy.modes.contact.secondary, Icon: ArrowRight },
    },
  };

  const mode = HERO_MODES[primaryAction];

  return (
    <section className="relative min-h-[520px] overflow-hidden bg-brand-hero lg:min-h-[620px]">

      {/* ── Model image — absolute right half, desktop only ── */}
      <div className="absolute bottom-0 right-0 top-0 hidden w-[52%] lg:block" aria-hidden="true">
        <Image
          src="/images/hero/women-fashion.jpg"
          alt=""
          fill
          className="object-cover object-top"
          priority
          sizes="52vw"
        />
        {/* Fade from warm blush to transparent on the left edge */}
        <div className="absolute inset-y-0 left-0 w-56 bg-gradient-to-r from-brand-hero via-brand-hero/70 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* ── Mobile image — stacks above text ── */}
        <div className="relative mt-6 h-[260px] overflow-hidden rounded-xl lg:hidden">
          <Image
            src="/images/hero/women-fashion.jpg"
            alt={copy.imageAlt}
            fill
            className="object-cover object-top"
            priority
            sizes="(min-width: 640px) calc(100vw - 5rem), calc(100vw - 3rem)"
          />
        </div>

        <div className="py-12 lg:py-16 xl:py-20">
          <div className="max-w-[560px] lg:max-w-[640px] xl:max-w-[720px]">

            {/* Eyebrow */}
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-wine">
              {copy.eyebrow}
            </p>

            {/* Headline */}
            <h1 className="mt-4 font-serif text-[1.6rem] font-bold leading-[1.15] text-brand-text sm:text-[2.2rem] sm:leading-[1.1] lg:text-[3rem] xl:text-[3.2rem]">
              <span className="block">{copy.headline}</span>
              <span className="block text-[1.4rem] sm:text-[1.8rem] lg:text-[2.2rem] xl:text-[2.4rem]">
                {mode.headline}
              </span>
            </h1>

            {/* Subtext */}
            <p className="mt-4 text-[15px] leading-relaxed text-brand-text-muted">
              {mode.body}
            </p>

            {/* ── CTA Buttons — wrap naturally, full-width on mobile ── */}
            <div className="mt-8 flex flex-wrap gap-3">
              <CtaButton cta={mode.primary} primary />
              <CtaButton cta={mode.secondary} primary={false} />
            </div>

            {/* ── Trust bar: white card with vertical dividers ── */}
            <div className="mt-8 inline-flex w-full flex-col divide-y divide-brand-border overflow-hidden rounded-xl border border-brand-border bg-brand-section sm:w-auto sm:flex-row sm:divide-x sm:divide-y-0">
              <div className="flex items-center gap-3 px-5 py-3.5">
                <Truck className="h-[18px] w-[18px] shrink-0 text-brand-wine/70" strokeWidth={1.5} />
                <div>
                  <p className="text-[13px] font-semibold text-brand-text">
                    {copy.trust.fastDelivery.title}
                  </p>
                  <p className="text-[12px] text-brand-text-muted">
                    {interpolate(copy.trust.fastDelivery.detail, { window: readyStockWindow })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 px-5 py-3.5">
                <Plane className="h-[18px] w-[18px] shrink-0 text-brand-wine/70" strokeWidth={1.5} />
                <div>
                  <p className="text-[13px] font-semibold text-brand-text">
                    {copy.trust.preOrderDelivery.title}
                  </p>
                  <p className="text-[12px] text-brand-text-muted">
                    {interpolate(copy.trust.preOrderDelivery.detail, { window: preOrderWindow })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 px-5 py-3.5">
                <ShieldCheck className="h-[18px] w-[18px] shrink-0 text-brand-wine/70" strokeWidth={1.5} />
                <div>
                  <p className="text-[13px] font-semibold text-brand-text">
                    {copy.trust.original.title}
                  </p>
                  <p className="text-[12px] text-brand-text-muted">{copy.trust.original.detail}</p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
