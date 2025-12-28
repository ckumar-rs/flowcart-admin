import React from 'react';
import { useCurrency } from '@/contexts/CurrencyContext';

interface CurrencyToggleProps {
  size?: 'sm' | 'md' | 'lg';
  showLabels?: boolean;
  className?: string;
}

export const CurrencyToggle: React.FC<CurrencyToggleProps> = ({
  size = 'md',
  showLabels = true,
  className = ''
}) => {
  const { currentCurrency, toggleCurrency, getCurrencySymbol } = useCurrency();

  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-2 text-sm',
    lg: 'px-4 py-3 text-base'
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  return (
    <button
      onClick={toggleCurrency}
      className={`
        inline-flex items-center space-x-2 
        ${sizeClasses[size]}
        bg-white border border-gray-300 rounded-lg
        hover:bg-gray-50 hover:border-gray-400
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
        transition-colors duration-200
        ${className}
      `}
      title={`Switch to ${currentCurrency === 'INR' ? 'USD' : 'INR'}`}
    >
      <span className="font-medium text-gray-700">
        {getCurrencySymbol()}
      </span>
      
      {showLabels && (
        <span className="text-gray-600">
          {currentCurrency}
        </span>
      )}
      
      <svg 
        className={`${iconSizes[size]} text-gray-400`} 
        fill="none" 
        stroke="currentColor" 
        viewBox="0 0 24 24"
      >
        <path 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          strokeWidth={2} 
          d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" 
        />
      </svg>
    </button>
  );
};

// Compact version for header/toolbar
export const CurrencyToggleCompact: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { currentCurrency, toggleCurrency, getCurrencySymbol } = useCurrency();

  return (
    <button
      onClick={toggleCurrency}
      className={`
        inline-flex items-center justify-center w-8 h-8
        bg-white border border-gray-300 rounded-md
        hover:bg-gray-50 hover:border-gray-400
        focus:outline-none focus:ring-2 focus:ring-blue-500
        transition-colors duration-200
        ${className}
      `}
      title={`Switch to ${currentCurrency === 'INR' ? 'USD' : 'INR'}`}
    >
      <span className="text-sm font-medium text-gray-700">
        {getCurrencySymbol()}
      </span>
    </button>
  );
};

// Display component for showing current currency
export const CurrencyDisplay: React.FC<{ 
  amount: number; 
  currency?: 'INR' | 'USD';
  className?: string;
}> = ({ amount, currency, className = '' }) => {
  const { formatCurrency } = useCurrency();
  
  return (
    <span className={`font-medium ${className}`}>
      {formatCurrency(amount, currency)}
    </span>
  );
};
