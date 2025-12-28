import React, { useState, useEffect } from 'react';
import { useCurrency } from '@/contexts/CurrencyContext';

interface CurrencyDisplayProps {
  amount: number;
  currency?: 'INR' | 'USD';
  showConversion?: boolean;
  showToggle?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const CurrencyDisplay: React.FC<CurrencyDisplayProps> = ({
  amount,
  currency,
  showConversion = false,
  showToggle = false,
  size = 'md',
  className = ''
}) => {
  const { 
    currentCurrency, 
    formatCurrency, 
    convertCurrency, 
    toggleCurrency,
    getCurrencySymbol 
  } = useCurrency();
  
  const [convertedAmount, setConvertedAmount] = useState<number | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  const targetCurrency = currency || currentCurrency;
  const displayAmount = currency ? amount : amount;

  useEffect(() => {
    if (showConversion && currency && currency !== currentCurrency) {
      const converted = convertCurrency(amount, currency, currentCurrency);
      setConvertedAmount(converted);
    } else if (showConversion && !currency) {
      // If no specific currency is provided, convert from base currency (INR) to current
      const converted = convertCurrency(amount, 'INR', currentCurrency);
      setConvertedAmount(converted);
    }
  }, [amount, currency, currentCurrency, showConversion, convertCurrency]);

  const sizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg'
  };

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleCurrency();
  };

  return (
    <div 
      className={`inline-flex items-center space-x-1 ${sizeClasses[size]} ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <span className="font-medium">
        {formatCurrency(displayAmount, targetCurrency)}
      </span>
      
      {showConversion && convertedAmount && (
        <span className="text-gray-500 text-xs">
          ({formatCurrency(convertedAmount, currentCurrency)})
        </span>
      )}
      
      {showToggle && isHovered && (
        <button
          onClick={handleToggle}
          className="ml-1 p-1 rounded hover:bg-gray-100 transition-colors"
          title={`Switch to ${currentCurrency === 'INR' ? 'USD' : 'INR'}`}
        >
          <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
          </svg>
        </button>
      )}
    </div>
  );
};

// Specialized components for different use cases
export const RevenueDisplay: React.FC<{ amount: number; className?: string }> = ({ 
  amount, 
  className = '' 
}) => (
  <CurrencyDisplay 
    amount={amount} 
    size="lg" 
    showConversion={true}
    className={`font-semibold text-green-600 ${className}`}
  />
);

export const PriceDisplay: React.FC<{ amount: number; className?: string }> = ({ 
  amount, 
  className = '' 
}) => (
  <CurrencyDisplay 
    amount={amount} 
    size="md" 
    showToggle={true}
    className={`font-medium ${className}`}
  />
);

export const CompactCurrencyDisplay: React.FC<{ amount: number; className?: string }> = ({ 
  amount, 
  className = '' 
}) => (
  <CurrencyDisplay 
    amount={amount} 
    size="sm" 
    className={`text-gray-600 ${className}`}
  />
);
