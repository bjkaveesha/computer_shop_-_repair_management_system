/**
 * Currency utility functions for formatting amounts in Rupees (Rs)
 */
/**
 * Format a number as currency in Rupees (Rs)
 * @param amount - The amount to format
 * @param includeDecimals - Whether to include decimal places (default: true)
 * @returns Formatted currency string (e.g., "Rs. 1,234.56" or "Rs. 1,234")
 */
export declare function formatCurrency(amount: number | string | null | undefined, includeDecimals?: boolean): string;
/**
 * Parse currency string to number
 * @param currencyString - Currency string (e.g., "Rs. 1,234.56")
 * @returns Parsed number or 0 if invalid
 */
export declare function parseCurrency(currencyString: string): number;
/**
 * Format currency with no decimals (for display purposes)
 */
export declare function formatCurrencyNoDecimals(amount: number | string | null | undefined): string;
//# sourceMappingURL=currency.d.ts.map