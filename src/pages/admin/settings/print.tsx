import { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';

interface PrintSettings {
    businessId: string;
    receiptHeader: string;
    receiptFooter: string;
    showLogo: boolean;
    showTaxDetails: boolean;
    showPaymentMethod: boolean;
    showCustomerInfo: boolean;
    paperSize: string;
    fontSize: string;
    customFields: PrintField[];
}

interface PrintField {
    id: string;
    name: string;
    value: string;
    isEnabled: boolean;
    position: number;
}

export default function PrintSettingsPage() {
    const [settings, setSettings] = useState<PrintSettings>({
        businessId: '',
        receiptHeader: 'Sample Business',
        receiptFooter: 'Thank you for your purchase!',
        showLogo: true,
        showTaxDetails: true,
        showPaymentMethod: true,
        showCustomerInfo: true,
        paperSize: '80mm',
        fontSize: '12pt',
        customFields: []
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        loadPrintSettings();
    }, []);

    const loadPrintSettings = async () => {
        try {
            setLoading(true);
            const response = await api.get('/api/admin/settings/print');
            setSettings(response.data);
        } catch (error) {
            console.error('Error loading print settings:', error);
            setMessage('Error loading print settings');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            setMessage('');
            
            await api.put('/api/admin/settings/print', settings);
            setMessage('Print settings saved successfully!');
        } catch (error) {
            console.error('Error saving print settings:', error);
            setMessage('Error saving print settings');
        } finally {
            setSaving(false);
        }
    };

    const addCustomField = () => {
        const newField: PrintField = {
            id: '',
            name: '',
            value: '',
            isEnabled: true,
            position: settings.customFields.length
        };
        setSettings(prev => ({
            ...prev,
            customFields: [...prev.customFields, newField]
        }));
    };

    const removeCustomField = (index: number) => {
        setSettings(prev => ({
            ...prev,
            customFields: prev.customFields.filter((_, i) => i !== index)
        }));
    };

    const updateCustomField = (index: number, field: Partial<PrintField>) => {
        setSettings(prev => ({
            ...prev,
            customFields: prev.customFields.map((f, i) => 
                i === index ? { ...f, ...field } : f
            )
        }));
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-64">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-2 text-gray-600">Loading print settings...</p>
                </div>
            </div>
        );
    }

    return (
        <ProtectedRoute requiredRole="BUSINESS_ADMIN">
                <div className="max-w-4xl mx-auto p-6">
                    <div className="mb-8">
                        <h1 className="text-3xl font-bold text-gray-900">Print Settings</h1>
                        <p className="text-gray-600 mt-2">Configure receipt printing and layout settings</p>
                    </div>

                    {message && (
                        <div className={`mb-6 p-4 rounded-md ${
                            message.includes('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'
                        }`}>
                            {message}
                        </div>
                    )}

                    <div className="bg-white shadow rounded-lg p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Receipt Header & Footer */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold text-gray-900">Receipt Content</h3>
                                
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Receipt Header
                                    </label>
                                    <textarea
                                        value={settings.receiptHeader}
                                        onChange={(e) => setSettings(prev => ({ ...prev, receiptHeader: e.target.value }))}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        rows={3}
                                        placeholder="Enter receipt header text"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Receipt Footer
                                    </label>
                                    <textarea
                                        value={settings.receiptFooter}
                                        onChange={(e) => setSettings(prev => ({ ...prev, receiptFooter: e.target.value }))}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        rows={3}
                                        placeholder="Enter receipt footer text"
                                    />
                                </div>
                            </div>

                            {/* Display Options */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold text-gray-900">Display Options</h3>
                                
                                <div className="space-y-3">
                                    <label className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={settings.showLogo}
                                            onChange={(e) => setSettings(prev => ({ ...prev, showLogo: e.target.checked }))}
                                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                        />
                                        <span className="ml-2 text-sm text-gray-700">Show Logo</span>
                                    </label>

                                    <label className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={settings.showTaxDetails}
                                            onChange={(e) => setSettings(prev => ({ ...prev, showTaxDetails: e.target.checked }))}
                                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                        />
                                        <span className="ml-2 text-sm text-gray-700">Show Tax Details</span>
                                    </label>

                                    <label className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={settings.showPaymentMethod}
                                            onChange={(e) => setSettings(prev => ({ ...prev, showPaymentMethod: e.target.checked }))}
                                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                        />
                                        <span className="ml-2 text-sm text-gray-700">Show Payment Method</span>
                                    </label>

                                    <label className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={settings.showCustomerInfo}
                                            onChange={(e) => setSettings(prev => ({ ...prev, showCustomerInfo: e.target.checked }))}
                                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                        />
                                        <span className="ml-2 text-sm text-gray-700">Show Customer Info</span>
                                    </label>
                                </div>
                            </div>
                        </div>

                        {/* Paper & Font Settings */}
                        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Paper Size
                                </label>
                                <select
                                    value={settings.paperSize}
                                    onChange={(e) => setSettings(prev => ({ ...prev, paperSize: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="80mm">80mm Thermal</option>
                                    <option value="58mm">58mm Thermal</option>
                                    <option value="A4">A4</option>
                                    <option value="Letter">Letter</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Font Size
                                </label>
                                <select
                                    value={settings.fontSize}
                                    onChange={(e) => setSettings(prev => ({ ...prev, fontSize: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="10pt">Small (10pt)</option>
                                    <option value="12pt">Medium (12pt)</option>
                                    <option value="14pt">Large (14pt)</option>
                                    <option value="16pt">Extra Large (16pt)</option>
                                </select>
                            </div>
                        </div>

                        {/* Custom Fields */}
                        <div className="mt-8">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-semibold text-gray-900">Custom Fields</h3>
                                <button
                                    onClick={addCustomField}
                                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    Add Field
                                </button>
                            </div>

                            {settings.customFields.length === 0 ? (
                                <p className="text-gray-500 text-center py-4">No custom fields configured</p>
                            ) : (
                                <div className="space-y-4">
                                    {settings.customFields.map((field, index) => (
                                        <div key={index} className="flex items-center space-x-4 p-4 border border-gray-200 rounded-md">
                                            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                                                <input
                                                    type="text"
                                                    value={field.name}
                                                    onChange={(e) => updateCustomField(index, { name: e.target.value })}
                                                    placeholder="Field Name"
                                                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                                <input
                                                    type="text"
                                                    value={field.value}
                                                    onChange={(e) => updateCustomField(index, { value: e.target.value })}
                                                    placeholder="Field Value"
                                                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                                <div className="flex items-center space-x-2">
                                                    <label className="flex items-center">
                                                        <input
                                                            type="checkbox"
                                                            checked={field.isEnabled}
                                                            onChange={(e) => updateCustomField(index, { isEnabled: e.target.checked })}
                                                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                                        />
                                                        <span className="ml-2 text-sm text-gray-700">Enabled</span>
                                                    </label>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => removeCustomField(index)}
                                                className="px-3 py-2 text-red-600 hover:text-red-800 focus:outline-none"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Save Button */}
                        <div className="mt-8 flex justify-end">
                            <button
                                onClick={handleSave}
                                disabled={saving}
                                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                            >
                                {saving ? 'Saving...' : 'Save Settings'}
                            </button>
                        </div>
                    </div>
                </div>
        </ProtectedRoute>
    );
}
