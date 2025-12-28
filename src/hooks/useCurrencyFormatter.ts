import { useMemo } from 'react';
import { useCurrency } from '@/contexts/CurrencyContext';
import { 
  formatCurrencyAmount, 
  convertAmount, 
  formatWithConversion,
  getCurrencySymbol,
  formatLargeNumber,
  formatPercentage,
  Currency 
} from '@/utils/currencyUtils';

/**
 * Comprehensive currency formatting hook that integrates with the currency context
 * This hook should be used throughout the application for all currency-related formatting
 */
export const useCurrencyFormatter = () => {
  const { currentCurrency, formatCurrency } = useCurrency();

  // Memoized formatters to prevent unnecessary re-renders
  const formatters = useMemo(() => ({
    /**
     * Format amount in current currency (assumes source is INR)
     */
    format: (amount: number, sourceCurrency: Currency = 'INR'): string => {
      if (sourceCurrency === currentCurrency) {
        return formatCurrencyAmount(amount, currentCurrency);
      }
      
      const convertedAmount = convertAmount(amount, sourceCurrency, currentCurrency);
      return formatCurrencyAmount(convertedAmount, currentCurrency);
    },

    /**
     * Format amount with conversion display
     */
    formatWithConversion: (
      amount: number, 
      sourceCurrency: Currency = 'INR',
      showOriginal: boolean = false
    ): string => {
      return formatWithConversion(amount, sourceCurrency, currentCurrency, {
        showConversion: showOriginal,
        showOriginal
      });
    },

    /**
     * Format large numbers (K, M, B suffixes)
     */
    formatLarge: (amount: number, sourceCurrency: Currency = 'INR'): string => {
      if (sourceCurrency === currentCurrency) {
        return formatLargeNumber(amount, { showCurrency: true, currency: currentCurrency });
      }
      
      const convertedAmount = convertAmount(amount, sourceCurrency, currentCurrency);
      return formatLargeNumber(convertedAmount, { showCurrency: true, currency: currentCurrency });
    },

    /**
     * Format percentage
     */
    formatPercentage: (value: number, showSign: boolean = false): string => {
      return formatPercentage(value, { showSign });
    },

    /**
     * Format amount without currency symbol (just number)
     */
    formatNumber: (amount: number, sourceCurrency: Currency = 'INR'): string => {
      if (sourceCurrency === currentCurrency) {
        return formatCurrencyAmount(amount, currentCurrency, { showSymbol: false });
      }
      
      const convertedAmount = convertAmount(amount, sourceCurrency, currentCurrency);
      return formatCurrencyAmount(convertedAmount, currentCurrency, { showSymbol: false });
    },

    /**
     * Get current currency symbol
     */
    getSymbol: (): string => {
      return getCurrencySymbol(currentCurrency);
    },

    /**
     * Get current currency code
     */
    getCurrency: (): Currency => {
      return currentCurrency;
    }
  }), [currentCurrency, formatCurrency]);

  return formatters;
};

/**
 * Specialized hook for revenue/income formatting
 */
export const useRevenueFormatter = () => {
  const formatters = useCurrencyFormatter();
  
  return useMemo(() => ({
    format: (amount: number): string => {
      return formatters.format(amount, 'INR');
    },
    formatLarge: (amount: number): string => {
      return formatters.formatLarge(amount, 'INR');
    },
    formatWithGrowth: (amount: number, growthRate: number): string => {
      const formatted = formatters.format(amount, 'INR');
      const growth = formatters.formatPercentage(growthRate, true);
      return `${formatted} (${growth})`;
    }
  }), [formatters]);
};

/**
 * Specialized hook for price formatting
 */
export const usePriceFormatter = () => {
  const formatters = useCurrencyFormatter();
  
  return useMemo(() => ({
    format: (amount: number): string => {
      return formatters.format(amount, 'INR');
    },
    formatRange: (min: number, max: number): string => {
      const minFormatted = formatters.format(min, 'INR');
      const maxFormatted = formatters.format(max, 'INR');
      return `${minFormatted} - ${maxFormatted}`;
    },
    formatWithDiscount: (original: number, discounted: number): string => {
      const originalFormatted = formatters.format(original, 'INR');
      const discountedFormatted = formatters.format(discounted, 'INR');
      const savings = original - discounted;
      const savingsFormatted = formatters.format(savings, 'INR');
      return `${discountedFormatted} (Save ${savingsFormatted})`;
    }
  }), [formatters]);
};
