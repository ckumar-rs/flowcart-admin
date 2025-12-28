import React from 'react';
import { useCurrency } from '@/contexts/CurrencyContext';
import { CurrencyToggle } from './CurrencyToggle';

export const CurrencyTest: React.FC = () => {
  const { currentCurrency, formatCurrency } = useCurrency();
  
  const testAmounts = [100, 500, 1000, 5000, 10000];
  
  return (
    <div className="p-4 border rounded-lg bg-gray-50">
      <h3 className="text-lg font-semibold mb-4">Currency Test Component</h3>
      
      <div className="mb-4">
        <p className="text-sm text-gray-600 mb-2">Current Currency: {currentCurrency}</p>
        <CurrencyToggle />
      </div>
      
      <div className="space-y-2">
        <h4 className="font-medium">Test Amounts:</h4>
        {testAmounts.map((amount) => (
          <div key={amount} className="flex justify-between items-center">
            <span>Amount {amount}:</span>
            <span className="font-mono font-medium">
              {formatCurrency(amount)}
            </span>
          </div>
        ))}
      </div>
      
      <div className="mt-4 p-3 bg-blue-50 rounded">
        <p className="text-sm text-blue-800">
          💡 Toggle the currency button above to see amounts update dynamically!
        </p>
      </div>
    </div>
  );
};
