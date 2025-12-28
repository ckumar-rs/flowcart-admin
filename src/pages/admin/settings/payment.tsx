import { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';

interface PaymentMethodDto {
    id: string;
    name: string;
    type: string;
    isEnabled: boolean;
    description: string;
}

interface PaymentSettingsDto {
    businessId: string;
    defaultPaymentMethod: string;
    autoCapture: boolean;
    minimumOrderAmount: number;
    maximumOrderAmount: number;
    requirePaymentConfirmation: boolean;
    paymentTimeout: number;
    paymentMethods: PaymentMethodDto[];
}

export default function PaymentSettingsPage() {
    const [settings, setSettings] = useState<PaymentSettingsDto>({
        businessId: '',
        defaultPaymentMethod: 'Cash',
        autoCapture: true,
        minimumOrderAmount: 1.00,
        maximumOrderAmount: 10000.00,
        requirePaymentConfirmation: false,
        paymentTimeout: 30,
        paymentMethods: []
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [showAddMethod, setShowAddMethod] = useState(false);
    const [newMethod, setNewMethod] = useState<Partial<PaymentMethodDto>>({
        name: '',
        type: 'Cash',
        isEnabled: true,
        description: ''
    });

    useEffect(() => {
        loadPaymentSettings();
    }, []);

    const loadPaymentSettings = async () => {
        try {
            setLoading(true);
            const response = await api.get('/api/admin/settings/payment');
            setSettings(response.data);
        } catch (error: any) {
            console.error('Error loading payment settings:', error);
            setError(error.response?.data?.message || 'Failed to load payment settings');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            setError('');
            setSuccess('');
            
            await api.put('/api/admin/settings/payment', settings);
            setSuccess('Payment settings updated successfully!');
        } catch (error: any) {
            console.error('Error saving payment settings:', error);
            setError(error.response?.data?.message || 'Failed to save payment settings');
        } finally {
            setSaving(false);
        }
    };

    const addPaymentMethod = () => {
        if (!newMethod.name || !newMethod.type) {
            setError('Please fill in all required fields');
            return;
        }

        const method: PaymentMethodDto = {
            id: `temp-${Date.now()}`, // Temporary ID for new methods
            name: newMethod.name!,
            type: newMethod.type!,
            isEnabled: newMethod.isEnabled ?? true,
            description: newMethod.description ?? ''
        };

        setSettings(prev => ({
            ...prev,
            paymentMethods: [...prev.paymentMethods, method]
        }));

        setNewMethod({
            name: '',
            type: 'Cash',
            isEnabled: true,
            description: ''
        });
        setShowAddMethod(false);
        setError('');
    };

    const removePaymentMethod = (methodId: string) => {
        setSettings(prev => ({
            ...prev,
            paymentMethods: prev.paymentMethods.filter(m => m.id !== methodId)
        }));
    };

    const updatePaymentMethod = (methodId: string, updates: Partial<PaymentMethodDto>) => {
        setSettings(prev => ({
            ...prev,
            paymentMethods: prev.paymentMethods.map(m => 
                m.id === methodId ? { ...m, ...updates } : m
            )
        }));
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-64">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-2 text-gray-600">Loading payment settings...</p>
                </div>
            </div>
        );
    }

    return (
            <ProtectedRoute requiredRole="BUSINESS_ADMIN">
                <div className="container mx-auto px-4 py-8">
                    <div className="max-w-4xl mx-auto">
                        <div className="bg-white rounded-lg shadow-md p-6">
                            <h1 className="text-2xl font-bold text-gray-900 mb-6">Payment Settings</h1>
                            <p className="text-gray-600 mb-6">Configure payment methods that your customers can use in the mobile app.</p>
                            
                            {error && (
                                <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
                                    {error}
                                </div>
                            )}
                            
                            {success && (
                                <div className="mb-4 p-4 bg-green-100 border border-green-400 text-green-700 rounded">
                                    {success}
                                </div>
                            )}

                            {/* General Payment Settings */}
                            <div className="mb-8">
                                <h2 className="text-xl font-semibold text-gray-800 mb-4">General Settings</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Default Payment Method
                                        </label>
                                        <select
                                            value={settings.defaultPaymentMethod}
                                            onChange={(e) => setSettings(prev => ({ ...prev, defaultPaymentMethod: e.target.value }))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            {settings.paymentMethods.map(method => (
                                                <option key={method.id} value={method.name}>
                                                    {method.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Payment Timeout (minutes)
                                        </label>
                                        <input
                                            type="number"
                                            value={settings.paymentTimeout}
                                            onChange={(e) => setSettings(prev => ({ ...prev, paymentTimeout: parseInt(e.target.value) }))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Minimum Order Amount
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={settings.minimumOrderAmount}
                                            onChange={(e) => setSettings(prev => ({ ...prev, minimumOrderAmount: parseFloat(e.target.value) }))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Maximum Order Amount
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={settings.maximumOrderAmount}
                                            onChange={(e) => setSettings(prev => ({ ...prev, maximumOrderAmount: parseFloat(e.target.value) }))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>

                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            id="autoCapture"
                                            checked={settings.autoCapture}
                                            onChange={(e) => setSettings(prev => ({ ...prev, autoCapture: e.target.checked }))}
                                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                        />
                                        <label htmlFor="autoCapture" className="ml-2 block text-sm text-gray-900">
                                            Auto Capture Payments
                                        </label>
                                    </div>

                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            id="requireConfirmation"
                                            checked={settings.requirePaymentConfirmation}
                                            onChange={(e) => setSettings(prev => ({ ...prev, requirePaymentConfirmation: e.target.checked }))}
                                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                        />
                                        <label htmlFor="requireConfirmation" className="ml-2 block text-sm text-gray-900">
                                            Require Payment Confirmation
                                        </label>
                                    </div>
                                </div>
                            </div>

                            {/* Payment Methods */}
                            <div className="mb-8">
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-xl font-semibold text-gray-800">Customer Payment Methods</h2>
                                    <button
                                        onClick={() => setShowAddMethod(true)}
                                        className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        Add Payment Method
                                    </button>
                                </div>

                                <div className="space-y-4">
                                    {settings.paymentMethods.map((method) => (
                                        <div key={method.id} className="border border-gray-200 rounded-lg p-4">
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="flex-1">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                        <div>
                                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                                Method Name
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={method.name}
                                                                onChange={(e) => updatePaymentMethod(method.id, { name: e.target.value })}
                                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                                placeholder="e.g., Cash, Credit Card, Mobile Money"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                                Type
                                                            </label>
                                                            <select
                                                                value={method.type}
                                                                onChange={(e) => updatePaymentMethod(method.id, { type: e.target.value })}
                                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                            >
                                                                <option value="Cash">Cash</option>
                                                                <option value="Card">Card</option>
                                                                <option value="Bank Transfer">Bank Transfer</option>
                                                                <option value="Digital Wallet">Digital Wallet</option>
                                                                <option value="Mobile Money">Mobile Money</option>
                                                                <option value="Check">Check</option>
                                                                <option value="Other">Other</option>
                                                            </select>
                                                        </div>
                                                    </div>
                                                    
                                                    <div className="mt-4">
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                                            Description (Optional)
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={method.description}
                                                            onChange={(e) => updatePaymentMethod(method.id, { description: e.target.value })}
                                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                            placeholder="e.g., Accept cash payments at counter"
                                                        />
                                                    </div>

                                                    <div className="flex items-center mt-4">
                                                        <input
                                                            type="checkbox"
                                                            id={`enabled-${method.id}`}
                                                            checked={method.isEnabled}
                                                            onChange={(e) => updatePaymentMethod(method.id, { isEnabled: e.target.checked })}
                                                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                                        />
                                                        <label htmlFor={`enabled-${method.id}`} className="ml-2 block text-sm text-gray-900">
                                                            Enable for customers
                                                        </label>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => removePaymentMethod(method.id)}
                                                    className="ml-4 text-red-600 hover:text-red-800"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                    
                                    {settings.paymentMethods.length === 0 && (
                                        <div className="text-center py-8 text-gray-500">
                                            <p>No payment methods configured yet.</p>
                                            <p className="text-sm">Add payment methods that your customers can use.</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Save Button */}
                            <div className="flex justify-end">
                                <button
                                    onClick={handleSave}
                                    disabled={saving}
                                    className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                                >
                                    {saving ? 'Saving...' : 'Save Settings'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Add Payment Method Modal */}
                {showAddMethod && (
                    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                        <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                            <div className="mt-3">
                                <h3 className="text-lg font-medium text-gray-900 mb-4">Add Payment Method</h3>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Method Name
                                        </label>
                                        <input
                                            type="text"
                                            value={newMethod.name}
                                            onChange={(e) => setNewMethod(prev => ({ ...prev, name: e.target.value }))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="e.g., Cash, Credit Card, Mobile Money"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Type
                                        </label>
                                        <select
                                            value={newMethod.type}
                                            onChange={(e) => setNewMethod(prev => ({ ...prev, type: e.target.value }))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="Cash">Cash</option>
                                            <option value="Card">Card</option>
                                            <option value="Bank Transfer">Bank Transfer</option>
                                            <option value="Digital Wallet">Digital Wallet</option>
                                            <option value="Mobile Money">Mobile Money</option>
                                            <option value="Check">Check</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Description (Optional)
                                        </label>
                                        <input
                                            type="text"
                                            value={newMethod.description}
                                            onChange={(e) => setNewMethod(prev => ({ ...prev, description: e.target.value }))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="e.g., Accept cash payments at counter"
                                        />
                                    </div>
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            id="newMethodEnabled"
                                            checked={newMethod.isEnabled}
                                            onChange={(e) => setNewMethod(prev => ({ ...prev, isEnabled: e.target.checked }))}
                                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                        />
                                        <label htmlFor="newMethodEnabled" className="ml-2 block text-sm text-gray-900">
                                            Enable for customers
                                        </label>
                                    </div>
                                </div>
                                <div className="flex justify-end space-x-3 mt-6">
                                    <button
                                        onClick={() => setShowAddMethod(false)}
                                        className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={addPaymentMethod}
                                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                                    >
                                        Add Method
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </ProtectedRoute>
    );
}
