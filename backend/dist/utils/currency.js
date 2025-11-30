"use strict";
/**
 * Currency utility functions for formatting amounts in Rupees (Rs)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatCurrency = formatCurrency;
exports.parseCurrency = parseCurrency;
exports.formatCurrencyNoDecimals = formatCurrencyNoDecimals;
/**
 * Format a number as currency in Rupees (Rs)
 * @param amount - The amount to format
 * @param includeDecimals - Whether to include decimal places (default: true)
 * @returns Formatted currency string (e.g., "Rs. 1,234.56" or "Rs. 1,234")
 */
function formatCurrency(amount, includeDecimals = true) {
    if (amount === null || amount === undefined) {
        return 'Rs. 0.00';
    }
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) {
        return 'Rs. 0.00';
    }
    const formatted = new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: includeDecimals ? 2 : 0,
        maximumFractionDigits: includeDecimals ? 2 : 0,
    }).format(numAmount);
    return `Rs. ${formatted}`;
}
/**
 * Parse currency string to number
 * @param currencyString - Currency string (e.g., "Rs. 1,234.56")
 * @returns Parsed number or 0 if invalid
 */
function parseCurrency(currencyString) {
    if (!currencyString)
        return 0;
    // Remove currency symbols and spaces, then replace commas
    const cleaned = currencyString
        .replace(/Rs\.?/gi, '')
        .replace(/,/g, '')
        .trim();
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : parsed;
}
/**
 * Format currency with no decimals (for display purposes)
 */
function formatCurrencyNoDecimals(amount) {
    return formatCurrency(amount, false);
}
//# sourceMappingURL=currency.js.map