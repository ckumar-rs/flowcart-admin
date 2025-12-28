import type { Currency } from '@/contexts/CurrencyContext';
export type { Currency } from '@/contexts/CurrencyContext';

/**
 * Comprehensive currency utility functions for the entire application
 * This ensures consistent currency handling across all components
 */

// Currency configuration
export const CURRENCY_CONFIG = {
  INR: {
    code: 'INR',
    symbol: '₹',
    locale: 'en-IN',
    decimalPlaces: 2,
    thousandSeparator: ',',
    decimalSeparator: '.'
  },
  USD: {
    code: 'USD',
    symbol: '$',
    locale: 'en-US',
    decimalPlaces: 2,
    thousandSeparator: ',',
    decimalSeparator: '.'
  }
} as const;

// Exchange rates (should be fetched from API in production)
export const EXCHANGE_RATES = {
  'INR_USD': 0.012,
  'USD_INR': 83.33
} as const;

/**
 * Format a number as currency with proper locale formatting
 */
export const formatCurrencyAmount = (
  amount: number,
  currency: Currency,
  options: {
    showSymbol?: boolean;
    showCode?: boolean;
    decimalPlaces?: number;
    locale?: string;
  } = {}
): string => {
  const {
    showSymbol = true,
    showCode = false,
    decimalPlaces = CURRENCY_CONFIG[currency].decimalPlaces,
    locale = CURRENCY_CONFIG[currency].locale
  } = options;

  try {
    const formatted = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: decimalPlaces,
      maximumFractionDigits: decimalPlaces
    }).format(amount);

    if (!showSymbol && !showCode) {
      // Return just the number part
      return formatted.replace(/[^\d.,]/g, '');
    }

    return formatted;
  } catch (error) {
    // Fallback formatting
    const symbol = CURRENCY_CONFIG[currency].symbol;
    const formatted = amount.toFixed(decimalPlaces);
    return showSymbol ? `${symbol}${formatted}` : formatted;
  }
};

/**
 * Convert amount from one currency to another
 */
export const convertAmount = (
  amount: number,
  fromCurrency: Currency,
  toCurrency: Currency
): number => {
  if (fromCurrency === toCurrency) return amount;
  
  const rateKey = `${fromCurrency}_${toCurrency}` as keyof typeof EXCHANGE_RATES;
  const rate = EXCHANGE_RATES[rateKey];
  
  if (!rate) {
    console.warn(`Exchange rate not found for ${rateKey}`);
    return amount;
  }
  
  return amount * rate;
};

/**
 * Format amount with currency conversion
 */
export const formatWithConversion = (
  amount: number,
  sourceCurrency: Currency,
  targetCurrency: Currency,
  options: {
    showConversion?: boolean;
    showOriginal?: boolean;
  } = {}
): string => {
  const { showConversion = false, showOriginal = false } = options;
  
  if (sourceCurrency === targetCurrency) {
    return formatCurrencyAmount(amount, targetCurrency);
  }
  
  const convertedAmount = convertAmount(amount, sourceCurrency, targetCurrency);
  const formatted = formatCurrencyAmount(convertedAmount, targetCurrency);
  
  if (showConversion) {
    const originalFormatted = formatCurrencyAmount(amount, sourceCurrency);
    return `${formatted} (${originalFormatted})`;
  }
  
  if (showOriginal) {
    const originalFormatted = formatCurrencyAmount(amount, sourceCurrency);
    return `${formatted} (was ${originalFormatted})`;
  }
  
  return formatted;
};

/**
 * Parse currency string and extract amount
 */
export const parseCurrencyString = (currencyString: string): {
  amount: number;
  currency: Currency | null;
} => {
  // Remove all non-numeric characters except decimal point
  const numericPart = currencyString.replace(/[^\d.,]/g, '');
  const amount = parseFloat(numericPart.replace(',', ''));
  
  // Detect currency from symbol
  let currency: Currency | null = null;
  if (currencyString.includes('₹')) currency = 'INR';
  else if (currencyString.includes('$')) currency = 'USD';
  
  return { amount: isNaN(amount) ? 0 : amount, currency };
};

/**
 * Get currency symbol for a given currency
 */
export const getCurrencySymbol = (currency: Currency): string => {
  return CURRENCY_CONFIG[currency].symbol;
};

/**
 * Validate if a string is a valid currency amount
 */
export const isValidCurrencyAmount = (value: string): boolean => {
  const { amount } = parseCurrencyString(value);
  return !isNaN(amount) && amount >= 0;
};

/**
 * Format percentage with currency context
 */
export const formatPercentage = (
  value: number,
  options: {
    decimalPlaces?: number;
    showSign?: boolean;
  } = {}
): string => {
  const { decimalPlaces = 2, showSign = false } = options;
  const formatted = value.toFixed(decimalPlaces);
  return showSign ? `${value >= 0 ? '+' : ''}${formatted}%` : `${formatted}%`;
};

/**
 * Format large numbers with appropriate suffixes (K, M, B)
 */
export const formatLargeNumber = (
  value: number,
  options: {
    decimalPlaces?: number;
    showCurrency?: boolean;
    currency?: Currency;
  } = {}
): string => {
  const { decimalPlaces = 1, showCurrency = false, currency = 'INR' } = options;
  
  const suffixes = ['', 'K', 'M', 'B', 'T'];
  const magnitude = Math.floor(Math.log10(Math.abs(value)) / 3);
  const scaled = value / Math.pow(1000, magnitude);
  
  const formatted = scaled.toFixed(decimalPlaces);
  const suffix = suffixes[Math.min(magnitude, suffixes.length - 1)];
  
  if (showCurrency) {
    const symbol = getCurrencySymbol(currency);
    return `${symbol}${formatted}${suffix}`;
  }
  
  return `${formatted}${suffix}`;
};
