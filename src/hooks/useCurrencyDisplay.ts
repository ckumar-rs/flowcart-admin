import { useMemo } from 'react';
import { useCurrency } from '@/contexts/CurrencyContext';

interface UseCurrencyDisplayOptions {
  amount: number;
  sourceCurrency?: 'INR' | 'USD';
  targetCurrency?: 'INR' | 'USD';
  showConversion?: boolean;
}

export const useCurrencyDisplay = ({
  amount,
  sourceCurrency = 'INR',
  targetCurrency,
  showConversion = false
}: UseCurrencyDisplayOptions) => {
  const { 
    currentCurrency, 
    formatCurrency, 
    convertCurrency, 
    getCurrencySymbol 
  } = useCurrency();

  const displayCurrency = targetCurrency || currentCurrency;
  
  // Memoize the formatted amount to ensure it updates when currency changes
  const formattedAmount = useMemo(() => {
    if (sourceCurrency === displayCurrency) {
      return formatCurrency(amount, displayCurrency);
    }
    
    const convertedAmount = convertCurrency(amount, sourceCurrency, displayCurrency);
    return formatCurrency(convertedAmount, displayCurrency);
  }, [amount, sourceCurrency, displayCurrency, formatCurrency, convertCurrency]);

  // Memoize the conversion display
  const conversionDisplay = useMemo(() => {
    if (!showConversion || sourceCurrency === displayCurrency) {
      return null;
    }
    
    const convertedAmount = convertCurrency(amount, sourceCurrency, displayCurrency);
    const originalFormatted = formatCurrency(amount, sourceCurrency);
    const convertedFormatted = formatCurrency(convertedAmount, displayCurrency);
    
    return {
      original: originalFormatted,
      converted: convertedFormatted,
      rate: convertedAmount / amount
    };
  }, [amount, sourceCurrency, displayCurrency, showConversion, formatCurrency, convertCurrency]);

  return {
    formatted: formattedAmount,
    symbol: getCurrencySymbol(displayCurrency),
    currency: displayCurrency,
    conversion: conversionDisplay
  };
};
