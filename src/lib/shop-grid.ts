/**
 * The grid class for a chosen column count.
 *
 * Two columns is the mobile default and also the "2" choice; three and four
 * only exist from the small breakpoint up, because a phone cannot hold four
 * product cards.
 */
export function shopGridClass(cols: 2 | 3 | 4): string {
  if (cols === 2) return 'grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-6';
  if (cols === 3) return 'grid grid-cols-2 sm:grid-cols-3 gap-4 lg:gap-6';

  return 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6';
}
