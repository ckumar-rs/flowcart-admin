import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Currency = 'INR' | 'USD';

export interface CurrencyConfig {
  code: Currency;
  symbol: string;
  locale: string;
  exchangeRate?: number; // For real-time conversion
}

export interface CurrencyContextType {
  primaryCurrency: Currency;
  secondaryCurrency: Currency;
  currentCurrency: Currency;
  setCurrentCurrency: (currency: Currency) => void;
  toggleCurrency: () => void;
  formatCurrency: (amount: number, currency?: Currency) => string;
  convertCurrency: (amount: number, from: Currency, to: Currency) => number;
  getCurrencySymbol: (currency?: Currency) => string;
  getCurrencyConfig: (currency?: Currency) => CurrencyConfig;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

// Currency configurations
const CURRENCY_CONFIGS: Record<Currency, CurrencyConfig> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    locale: 'en-IN',
    exchangeRate: 1 // Base currency
  },
  USD: {
    code: 'USD',
    symbol: '$',
    locale: 'en-US',
    exchangeRate: 0.012 // Approximate INR to USD rate (1 INR = 0.012 USD)
  }
};

// Exchange rates (you can fetch these from an API)
const EXCHANGE_RATES: Record<string, number> = {
  'INR_USD': 0.012,  // 1 INR = 0.012 USD (approximately)
  'USD_INR': 83.33   // 1 USD = 83.33 INR (approximately)
};

interface CurrencyProviderProps {
  children: ReactNode;
  defaultCurrency?: Currency;
  enableAutoDetection?: boolean;
}

export const CurrencyProvider: React.FC<CurrencyProviderProps> = ({
  children,
  defaultCurrency = 'INR',
  enableAutoDetection = true
}) => {
  const [currentCurrency, setCurrentCurrency] = useState<Currency>(defaultCurrency);
  const [exchangeRates, setExchangeRates] = useState(EXCHANGE_RATES);

  // Auto-detect currency based on user's location
  useEffect(() => {
    if (enableAutoDetection && typeof window !== 'undefined') {
      const detectedCurrency = detectUserCurrency();
      if (detectedCurrency) {
        setCurrentCurrency(detectedCurrency);
      }
    }
  }, [enableAutoDetection]);

  // Load saved currency preference
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedCurrency = localStorage.getItem('fc_preferred_currency') as Currency;
      if (savedCurrency && CURRENCY_CONFIGS[savedCurrency]) {
        setCurrentCurrency(savedCurrency);
      }
    }
  }, []);

  // Save currency preference
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('fc_preferred_currency', currentCurrency);
    }
  }, [currentCurrency]);

  const detectUserCurrency = (): Currency | null => {
    if (typeof window === 'undefined') return null;
    
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      
      // Simple timezone-based detection
      if (timezone.includes('Asia/Kolkata') || timezone.includes('Asia/Calcutta')) {
        return 'INR';
      } else if (timezone.includes('America/') || timezone.includes('US/')) {
        return 'USD';
      }
    } catch (error) {
      console.warn('Could not detect user currency:', error);
    }
    
    return null;
  };

  const primaryCurrency: Currency = 'INR';
  const secondaryCurrency: Currency = 'USD';

  const toggleCurrency = () => {
    const newCurrency = currentCurrency === 'INR' ? 'USD' : 'INR';
    console.log(`Currency switching from ${currentCurrency} to ${newCurrency}`);
    setCurrentCurrency(newCurrency);
  };

  const formatCurrency = (amount: number, currency?: Currency): string => {
    const targetCurrency = currency || currentCurrency;
    const config = CURRENCY_CONFIGS[targetCurrency];
    
    // If no specific currency is provided, assume the amount is in the base currency (INR)
    // and convert it to the current display currency
    let displayAmount = amount;
    if (!currency && targetCurrency !== 'INR') {
      displayAmount = convertCurrency(amount, 'INR', targetCurrency);
      console.log(`Converting ${amount} INR to ${displayAmount} ${targetCurrency}`);
    }
    
    try {
      const formatted = new Intl.NumberFormat(config.locale, {
        style: 'currency',
        currency: config.code,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(displayAmount);
      console.log(`Formatted ${displayAmount} as ${formatted}`);
      return formatted;
    } catch (error) {
      // Fallback formatting
      const fallback = `${config.symbol}${displayAmount.toFixed(2)}`;
      console.log(`Fallback formatting: ${fallback}`);
      return fallback;
    }
  };

  const convertCurrency = (amount: number, from: Currency, to: Currency): number => {
    if (from === to) return amount;
    
    const rateKey = `${from}_${to}`;
    const rate = exchangeRates[rateKey];
    
    if (!rate) {
      console.warn(`Exchange rate not found for ${rateKey}`);
      return amount;
    }
    
    return amount * rate;
  };

  const getCurrencySymbol = (currency?: Currency): string => {
    const targetCurrency = currency || currentCurrency;
    return CURRENCY_CONFIGS[targetCurrency].symbol;
  };

  const getCurrencyConfig = (currency?: Currency): CurrencyConfig => {
    const targetCurrency = currency || currentCurrency;
    return CURRENCY_CONFIGS[targetCurrency];
  };

  const value: CurrencyContextType = {
    primaryCurrency,
    secondaryCurrency,
    currentCurrency,
    setCurrentCurrency,
    toggleCurrency,
    formatCurrency,
    convertCurrency,
    getCurrencySymbol,
    getCurrencyConfig
  };

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = (): CurrencyContextType => {
  const context = useContext(CurrencyContext);
  if (context === undefined) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};

// Utility hook for components that need currency formatting
export const useCurrencyFormat = () => {
  const { formatCurrency, currentCurrency, getCurrencySymbol } = useCurrency();
  
  // Memoize the format function to ensure it updates when currency changes
  const format = React.useCallback((amount: number, currency?: Currency) => {
    return formatCurrency(amount, currency);
  }, [formatCurrency, currentCurrency]);
  
  return {
    format,
    symbol: getCurrencySymbol(),
    currency: currentCurrency
  };
};
