
// src/lib/pdf-utils.ts

import { format as dfnsFormat } from 'date-fns';

/**
 * Formats a number as Indian Rupees (INR).
 * @param amount The number to format.
 * @returns A string representing the currency, e.g., "₹ 1,00,000.00".
 */
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(amount);
};

/**
 * Formats a Date object or a string into a specified string format.
 * @param date The date to format.
 * @param format The desired output format (e.g., 'dd/MM/yyyy').
 * @returns A formatted date string.
 */
export const formatDate = (date: Date | string, format: string): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dfnsFormat(dateObj, format);
};
