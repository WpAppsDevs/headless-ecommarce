import Link from 'next/link';
import { Clock, MessageCircle } from 'lucide-react';
import { config } from '@/lib/config';
import { useDictionary } from '@/i18n/LocaleProvider';

export function ReadyStockEmptyState() {
  const copy = useDictionary().shop;

  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-brand-accent-light">
        <Clock className="h-8 w-8 text-brand-accent-strong" />
      </div>
      <h3 className="mb-2 font-serif text-xl font-bold text-brand-text">
        {copy.readyStockTitle}
      </h3>
      <p className="mb-6 max-w-md text-sm leading-relaxed text-brand-text-muted">
        {copy.readyStockBody}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href="/products?fulfillment=pre-order"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-wine px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-accent-strong-hover"
        >
          <Clock className="h-4 w-4" />
          {copy.shopPreOrder}
        </Link>
        <a
          href={config.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-brand-border bg-brand-section px-5 py-3 text-sm font-semibold text-brand-text transition-colors hover:border-brand-wine hover:text-brand-wine"
        >
          <MessageCircle className="h-4 w-4" />
          {copy.messageWhatsApp}
        </a>
      </div>
    </div>
  );
}
