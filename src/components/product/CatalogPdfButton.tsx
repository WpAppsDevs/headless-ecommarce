'use client';

import { FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDictionary } from '@/i18n/LocaleProvider';
import { interpolate } from '@/i18n/interpolate';
import type { CatalogPdf } from '@/lib/api/products';

/** Bytes to "4 MB" / "850 KB", for a link that says what it costs to click. */
export function pdfSizeLabel(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';

  if (bytes >= 1024 * 1024) {
    const mb = bytes / (1024 * 1024);

    return `${mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10} MB`;
  }

  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * The catalog download.
 *
 * A PDF is a real download, so the link says how big it is: a reseller on a
 * phone data plan should know before tapping. The link opens in a new tab and
 * is `noopener` because it is a user-supplied file.
 */
export function CatalogPdfButton({ pdf, className }: { pdf: CatalogPdf; className?: string }) {
  const copy = useDictionary().product;
  const size = pdfSizeLabel(pdf.size_bytes);

  return (
    <a
      href={pdf.url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex items-center gap-2 rounded-lg border border-brand-border bg-brand-card px-4 py-2.5 text-sm font-semibold text-brand-text transition-colors hover:border-brand-wine hover:text-brand-wine',
        className,
      )}
    >
      <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
      {size
        ? interpolate(copy.downloadCatalogSize, { size })
        : copy.downloadCatalog}
    </a>
  );
}
