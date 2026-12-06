/**
 * The star row on a product card.
 *
 * Kept apart from the card because it is the only part of it that renders
 * geometry: five glyphs, a half star, and a count. The card is already at the
 * file-length limit, and this is the seam that reads as its own unit.
 *
 * No `'use client'`: it holds no state, effect or handler, so it renders on
 * whichever side its parent does.
 */
export function ProductRating({
  score = 4.5,
  count = 0,
  label,
}: {
  score?: number;
  count?: number;
  label: string;
}) {
  const full = Math.floor(score);
  const half = score % 1 >= 0.5;
  return (
    <div className="flex items-center gap-1" aria-label={label}>
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => {
          const filled = i < full;
          const halfFilled = i === full && half;
          return (
            <svg key={i} viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
              {halfFilled && (
                <defs>
                  <linearGradient id={`hstar-${i}`} x1="0" x2="1" y1="0" y2="0">
                    <stop offset="50%" stopColor="var(--brand-gold-strong)" />
                    <stop offset="50%" stopColor="#e5e7eb" />
                  </linearGradient>
                </defs>
              )}
              <path
                fill={filled ? 'var(--brand-gold-strong)' : halfFilled ? `url(#hstar-${i})` : '#e5e7eb'}
                d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
              />
            </svg>
          );
        })}
      </div>
      <span className="text-xs font-semibold text-brand-text">{score}</span>
      {count > 0 && (
        <span className="text-xs text-brand-text-muted">({count})</span>
      )}
    </div>
  );
}
