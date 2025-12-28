import React from 'react';
import { useCurrency } from '@/contexts/CurrencyContext';

export const CurrencyDebug: React.FC = () => {
  const { 
    currentCurrency, 
    formatCurrency, 
    convertCurrency, 
    getCurrencySymbol,
    toggleCurrency 
  } = useCurrency();
  
  const testAmount = 1000;
  const convertedAmount = convertCurrency(testAmount, 'INR', 'USD');
  
  return (
    <div className="fixed bottom-4 right-4 p-4 bg-white border rounded-lg shadow-lg text-xs max-w-xs">
      <h4 className="font-bold mb-2">Currency Debug</h4>
      <div className="space-y-1">
        <div>Current: {currentCurrency}</div>
        <div>Symbol: {getCurrencySymbol()}</div>
        <div>INR 1000: {formatCurrency(testAmount, 'INR')}</div>
        <div>USD 1000: {formatCurrency(testAmount, 'USD')}</div>
        <div>Converted: {formatCurrency(convertedAmount, 'USD')}</div>
        <button 
          onClick={toggleCurrency}
          className="mt-2 px-2 py-1 bg-blue-500 text-white rounded text-xs"
        >
          Toggle
        </button>
      </div>
    </div>
  );
};
