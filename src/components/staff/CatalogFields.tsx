'use client';

import { useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { Loader2, X } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { STAFF_FIELD_CLASS, STAFF_SECTION_CLASS } from '@/components/staff/styles';
import { useDictionary } from '@/i18n/LocaleProvider';
import { uploadStaffImage, type StaffOptions } from '@/lib/api/staff-products';
import type { StaffProductFormValues } from '@/lib/staff-product-schema';

interface CatalogFieldsProps {
  form: UseFormReturn<StaffProductFormValues>;
  options: StaffOptions;
  /** Existing PDF, when editing a product that already carries one. */
  pdf: { id: number; name: string } | null;
  onPdfChange: (pdf: { id: number; name: string } | null) => void;
}

/**
 * The three fields a catalog adds: set size, MOQ and the PDF.
 *
 * They are shown only when the type is catalog, because a simple product has
 * no set: its stock unit is a piece. The set size is required — "one set = 12
 * pieces" is most of what the catalog page says — while the PDF is optional.
 */
export function CatalogFields({ form, options, pdf, onPdfChange }: CatalogFieldsProps) {
  const copy = useDictionary().staff.form;
  const { register, formState, setValue } = form;
  const [uploading, setUploading] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const uploadPdf = async (file: File) => {
    setUploading(true);
    setFailure(null);

    try {
      const attachment = await uploadStaffImage(file, '', 'pdf');
      onPdfChange({ id: attachment.id, name: file.name });
      setValue('catalogPdfId', attachment.id, { shouldValidate: true });
    } catch (error) {
      setFailure(error instanceof Error ? error.message : copy.errors.pdfInvalid);
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className={STAFF_SECTION_CLASS}>
      <h2 className="text-base font-semibold text-brand-text">{copy.typeCatalog}</h2>
      <p className="text-xs text-brand-text-muted">{copy.setSizeHint}</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="catalog-set-size">{copy.setSizeLabel}</Label>
          <select id="catalog-set-size" className={STAFF_FIELD_CLASS} {...register('setSize')}>
            <option value="">—</option>
            {options.catalog.setSizes.map((size) => (
              <option key={size} value={String(size)}>
                {size}
              </option>
            ))}
          </select>
          {formState.errors.setSize && (
            <p role="alert" className="text-sm text-destructive">
              {formState.errors.setSize.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="catalog-moq">{copy.moqLabel}</Label>
          <input
            id="catalog-moq"
            type="number"
            min={1}
            step={1}
            className={STAFF_FIELD_CLASS}
            {...register('moq')}
          />
          <p className="text-xs text-brand-text-muted">{copy.moqHint}</p>
          {formState.errors.moq && (
            <p role="alert" className="text-sm text-destructive">
              {formState.errors.moq.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="catalog-pdf">{copy.catalogPdfLabel}</Label>
        <p className="text-xs text-brand-text-muted">
          {copy.catalogPdfHint} · {copy.catalogPdfMeta.replace('{size}', String(options.catalog.maxPdfMb))}
        </p>

        {pdf ? (
          <div className="flex items-center gap-3 text-sm text-brand-text">
            <span className="truncate">{pdf.name}</span>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-brand-text-muted hover:underline"
              onClick={() => {
                onPdfChange(null);
                setValue('catalogPdfId', 0, { shouldValidate: true });
              }}
            >
              <X className="h-3 w-3" aria-hidden="true" />
              {copy.catalogPdfRemove}
            </button>
          </div>
        ) : (
          <p className="text-sm text-brand-text-muted">{copy.catalogPdfEmpty}</p>
        )}

        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-brand-accent-strong hover:underline">
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {copy.catalogPdfUploading}
            </>
          ) : (
            copy.catalogPdfChoose
          )}
          <input
            id="catalog-pdf"
            type="file"
            accept="application/pdf"
            className="sr-only"
            disabled={uploading}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';

              if (file) void uploadPdf(file);
            }}
          />
        </label>

        {failure && (
          <p role="alert" className="text-sm text-destructive">
            {failure}
          </p>
        )}
      </div>
    </section>
  );
}
