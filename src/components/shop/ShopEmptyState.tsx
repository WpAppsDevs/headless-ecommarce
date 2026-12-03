'use client';

import { Search, X } from 'lucide-react';
import { useDictionary } from '@/i18n/LocaleProvider';

/**
 * What the shop shows when the filters leave nothing.
 *
 * It is a separate file because it is the only part of the shop list that is
 * pure presentation: the client owns query state, pagination and the grid, and
 * this owns one message and one way out.
 */
export function ShopEmptyState({ onClear }: { onClear: () => void }) {
  const copy = useDictionary().shop;

  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="h-20 w-20 rounded-full bg-brand-card flex items-center justify-center mb-6">
        <Search className="h-8 w-8 text-brand-accent-strong" />
      </div>
      <h3 className="text-lg font-semibold text-brand-text mb-2">{copy.emptyTitle}</h3>
      <p className="text-sm text-brand-text-muted mb-6 max-w-sm">
        {copy.emptyBody}
      </p>
      <button
        onClick={onClear}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-accent-strong px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-accent-strong-hover focus-brand"
      >
        <X className="h-4 w-4" />
        {copy.clearFilters}
      </button>
    </div>
  );
}
