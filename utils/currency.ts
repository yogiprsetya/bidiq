/**
 * Rupiah formatting for the price copy that appears in more than one place:
 * the landing price card and the billing package cards quote the same numbers,
 * so both read them from `TOPUP_PACKAGES` and format them here.
 */

/** Formats a whole-rupiah amount with Indonesian thousands separators. */
export const formatIdr = (amount: number): string => new Intl.NumberFormat('id-ID').format(amount);

/**
 * Whole-rupiah price of a single credit in a package. Rounded because the
 * gateway only charges whole rupiah and the "≈ Rp X per CV" line is an
 * estimate, not a price.
 */
export const perCreditIdr = (amountIdr: number, credits: number): number =>
  credits > 0 ? Math.round(amountIdr / credits) : 0;
