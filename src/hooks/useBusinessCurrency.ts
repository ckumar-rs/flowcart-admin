import { useState, useEffect } from 'react';
import { useCurrency } from '@/contexts/CurrencyContext';
import api from '@/lib/api';

interface BusinessCurrencySettings {
  businessId: string;
  defaultCurrency: 'INR' | 'USD';
  allowCurrencyToggle: boolean;
  showBothCurrencies: boolean;
}

export const useBusinessCurrency = (businessId?: string) => {
  const { currentCurrency, setCurrentCurrency, formatCurrency } = useCurrency();
  const [businessSettings, setBusinessSettings] = useState<BusinessCurrencySettings | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (businessId) {
      loadBusinessCurrencySettings();
    }
  }, [businessId]);

  const loadBusinessCurrencySettings = async () => {
    if (!businessId) return;
    
    try {
      setLoading(true);
      const response = await api.get(`/api/admin/settings/business/${businessId}/currency`);
      setBusinessSettings(response.data);
      
      // Set currency based on business settings
      if (response.data.defaultCurrency) {
        setCurrentCurrency(response.data.defaultCurrency);
      }
    } catch (error) {
      console.error('Failed to load business currency settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateBusinessCurrency = async (currency: 'INR' | 'USD') => {
    if (!businessId) return;
    
    try {
      await api.put(`/api/admin/settings/business/${businessId}/currency`, {
        defaultCurrency: currency
      });
      
      setBusinessSettings(prev => prev ? { ...prev, defaultCurrency: currency } : null);
      setCurrentCurrency(currency);
    } catch (error) {
      console.error('Failed to update business currency:', error);
      throw error;
    }
  };

  const formatBusinessCurrency = (amount: number, showBoth = false) => {
    if (!businessSettings) {
      return formatCurrency(amount);
    }

    if (showBoth && businessSettings.showBothCurrencies) {
      const primary = formatCurrency(amount, businessSettings.defaultCurrency);
      const secondary = formatCurrency(amount, businessSettings.defaultCurrency === 'INR' ? 'USD' : 'INR');
      return `${primary} (${secondary})`;
    }

    return formatCurrency(amount, businessSettings.defaultCurrency);
  };

  return {
    businessSettings,
    loading,
    currentCurrency,
    setCurrentCurrency,
    updateBusinessCurrency,
    formatBusinessCurrency,
    canToggle: businessSettings?.allowCurrencyToggle ?? true,
    showBoth: businessSettings?.showBothCurrencies ?? false
  };
};
