import { useState, useEffect } from 'react';
import api, { getCurrentBusinessContext } from '@/lib/api';

interface CommunicationSettings {
  settingsId: string;
  businessId: string;
  smsProvider: string;
  whatsAppProvider: string;
  smsProviders: {
    azure?: { connectionString: string; fromPhone: string; enabled: boolean };
    twilio?: { accountSid: string; authToken: string; fromPhone: string; enabled: boolean };
    msg91?: { authKey: string; senderId: string; route: string; enabled: boolean };
  };
  whatsAppProviders: {
    twilio?: { accountSid: string; authToken: string; fromPhone: string; enabled: boolean };
    gupshup?: { apiKey: string; appName: string; sourcePhone: string; enabled: boolean };
  };
  upiSettings: {
    upiId: string;
    businessName: string;
    enabled: boolean;
  };
  notificationPreferences: {
    sendOrderConfirmationSms: boolean;
    sendOrderConfirmationWhatsApp: boolean;
    sendDeliveryUpdatesSms: boolean;
    sendDeliveryUpdatesWhatsApp: boolean;
    sendPaymentLinksSms: boolean;
    sendPaymentLinksWhatsApp: boolean;
  };
}

export default function CommunicationSettings() {
  const context = getCurrentBusinessContext();
  const businessId = context?.businessId;

  const [activeTab, setActiveTab] = useState<'sms' | 'whatsapp' | 'upi' | 'notifications'>('sms');
  const [settings, setSettings] = useState<CommunicationSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    if (businessId) {
      loadSettings();
    }
  }, [businessId]);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/business/${businessId}/communication/settings`);
      setSettings(response.data);
    } catch (error: any) {
      console.error('Error loading communication settings:', error);
      alert('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    try {
      setSaving(true);
      await api.put(`/api/business/${businessId}/communication/settings`, settings);
      alert('Settings saved successfully!');
    } catch (error: any) {
      console.error('Error saving settings:', error);
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const testCommunication = async (type: 'sms' | 'whatsapp' | 'upi') => {
    try {
      let testPhone = prompt(`Enter phone number to test ${type.toUpperCase()}:`);
      if (!testPhone) return;

      const response = await api.post(`/api/business/${businessId}/communication/test/${type}`, {
        testPhoneNumber: testPhone,
        testMessage: `Test ${type} from FlowCart`
      });

      setTestResult({
        success: response.data.success,
        message: response.data.success
          ? `✅ ${type.toUpperCase()} test successful! Provider: ${response.data.provider}`
          : `❌ Test failed: ${response.data.errorMessage}`
      });

      setTimeout(() => setTestResult(null), 5000);
    } catch (error: any) {
      setTestResult({
        success: false,
        message: `❌ Test failed: ${error.message}`
      });
      setTimeout(() => setTestResult(null), 5000);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading communication settings...</p>
        </div>
      </div>
    );
  }

  if (!settings) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Communication Settings</h1>
        <p className="mt-2 text-gray-600">
          Configure SMS, WhatsApp, and UPI payment settings for your business
        </p>
      </div>

      {testResult && (
        <div
          className={`mb-6 p-4 rounded-lg ${
            testResult.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
          }`}
        >
          <p className={testResult.success ? 'text-green-800' : 'text-red-800'}>{testResult.message}</p>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'sms', label: '📱 SMS Settings' },
            { id: 'whatsapp', label: '💬 WhatsApp Settings' },
            { id: 'upi', label: '💳 UPI Settings' },
            { id: 'notifications', label: '🔔 Notifications' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* SMS Settings Tab */}
      {activeTab === 'sms' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">SMS Provider Configuration</h2>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">SMS Provider</label>
              <select
                value={settings.smsProvider}
                onChange={(e) => setSettings({ ...settings, smsProvider: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="Platform">Platform Default (Recommended)</option>
                <option value="Azure">Azure Communication Services</option>
                <option value="Twilio">Twilio</option>
                <option value="MSG91">MSG91 (India - Best Rates)</option>
              </select>
              <p className="mt-1 text-sm text-gray-500">
                Choose Platform Default to use system-configured provider, or configure your own
              </p>
            </div>

            {settings.smsProvider !== 'Platform' && (
              <>
                {/* Azure SMS */}
                {settings.smsProvider === 'Azure' && (
                  <div className="border-t pt-4">
                    <h3 className="font-medium mb-3">Azure Communication Services</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Connection String
                        </label>
                        <input
                          type="password"
                          value={settings.smsProviders.azure?.connectionString || ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              smsProviders: {
                                ...settings.smsProviders,
                                azure: { ...settings.smsProviders.azure!, connectionString: e.target.value }
                              }
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                          placeholder="endpoint=https://...;accesskey=..."
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">From Phone</label>
                        <input
                          type="tel"
                          value={settings.smsProviders.azure?.fromPhone || ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              smsProviders: {
                                ...settings.smsProviders,
                                azure: { ...settings.smsProviders.azure!, fromPhone: e.target.value }
                              }
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                          placeholder="+1234567890"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Twilio SMS */}
                {settings.smsProvider === 'Twilio' && (
                  <div className="border-t pt-4">
                    <h3 className="font-medium mb-3">Twilio SMS</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Account SID</label>
                        <input
                          type="text"
                          value={settings.smsProviders.twilio?.accountSid || ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              smsProviders: {
                                ...settings.smsProviders,
                                twilio: { ...settings.smsProviders.twilio!, accountSid: e.target.value }
                              }
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Auth Token</label>
                        <input
                          type="password"
                          value={settings.smsProviders.twilio?.authToken || ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              smsProviders: {
                                ...settings.smsProviders,
                                twilio: { ...settings.smsProviders.twilio!, authToken: e.target.value }
                              }
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">From Phone</label>
                        <input
                          type="tel"
                          value={settings.smsProviders.twilio?.fromPhone || ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              smsProviders: {
                                ...settings.smsProviders,
                                twilio: { ...settings.smsProviders.twilio!, fromPhone: e.target.value }
                              }
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                          placeholder="+1234567890"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* MSG91 SMS */}
                {settings.smsProvider === 'MSG91' && (
                  <div className="border-t pt-4">
                    <h3 className="font-medium mb-3">MSG91 (India)</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Auth Key</label>
                        <input
                          type="password"
                          value={settings.smsProviders.msg91?.authKey || ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              smsProviders: {
                                ...settings.smsProviders,
                                msg91: { ...settings.smsProviders.msg91!, authKey: e.target.value }
                              }
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Sender ID</label>
                        <input
                          type="text"
                          value={settings.smsProviders.msg91?.senderId || ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              smsProviders: {
                                ...settings.smsProviders,
                                msg91: { ...settings.smsProviders.msg91!, senderId: e.target.value }
                              }
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                          placeholder="FLWCRT"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Route</label>
                        <select
                          value={settings.smsProviders.msg91?.route || '4'}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              smsProviders: {
                                ...settings.smsProviders,
                                msg91: { ...settings.smsProviders.msg91!, route: e.target.value }
                              }
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        >
                          <option value="4">Transactional (Route 4)</option>
                          <option value="1">Promotional (Route 1)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="mt-6 flex justify-between">
              <button
                onClick={() => testCommunication('sms')}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
              >
                🧪 Test SMS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Settings Tab */}
      {activeTab === 'whatsapp' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">WhatsApp Business Configuration</h2>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">WhatsApp Provider</label>
              <select
                value={settings.whatsAppProvider}
                onChange={(e) => setSettings({ ...settings, whatsAppProvider: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="Platform">Platform Default (Recommended)</option>
                <option value="Twilio">Twilio WhatsApp</option>
                <option value="Gupshup">Gupshup (India)</option>
              </select>
            </div>

            {/* Similar structure for WhatsApp providers */}

            <div className="mt-6 flex justify-between">
              <button
                onClick={() => testCommunication('whatsapp')}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
              >
                🧪 Test WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UPI Settings Tab */}
      {activeTab === 'upi' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">UPI Payment Configuration</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">UPI ID</label>
                <input
                  type="text"
                  value={settings.upiSettings.upiId || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      upiSettings: { ...settings.upiSettings, upiId: e.target.value }
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="merchant@paytm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Business Name</label>
                <input
                  type="text"
                  value={settings.upiSettings.businessName || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      upiSettings: { ...settings.upiSettings, businessName: e.target.value }
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="Your Business Name"
                />
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={settings.upiSettings.enabled}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      upiSettings: { ...settings.upiSettings, enabled: e.target.checked }
                    })
                  }
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                />
                <label className="ml-2 block text-sm text-gray-900">Enable UPI QR Code Generation</label>
              </div>
            </div>

            <div className="mt-6">
              <button
                onClick={() => testCommunication('upi')}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
              >
                🧪 Test UPI QR Generation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Notification Preferences</h2>
          <p className="text-gray-600 mb-6">Choose which notifications to send to customers</p>

          <div className="space-y-4">
            {[
              { key: 'sendOrderConfirmationSms', label: 'Order Confirmation SMS' },
              { key: 'sendOrderConfirmationWhatsApp', label: 'Order Confirmation WhatsApp' },
              { key: 'sendDeliveryUpdatesSms', label: 'Delivery Updates SMS' },
              { key: 'sendDeliveryUpdatesWhatsApp', label: 'Delivery Updates WhatsApp' },
              { key: 'sendPaymentLinksSms', label: 'Payment Links SMS' },
              { key: 'sendPaymentLinksWhatsApp', label: 'Payment Links WhatsApp' }
            ].map((pref) => (
              <div key={pref.key} className="flex items-center">
                <input
                  type="checkbox"
                  checked={settings.notificationPreferences[pref.key as keyof typeof settings.notificationPreferences]}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      notificationPreferences: {
                        ...settings.notificationPreferences,
                        [pref.key]: e.target.checked
                      }
                    })
                  }
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                />
                <label className="ml-3 block text-sm text-gray-900">{pref.label}</label>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Save Button */}
      <div className="mt-8 flex justify-end">
        <button
          onClick={saveSettings}
          disabled={saving}
          className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
        >
          {saving ? 'Saving...' : '💾 Save Settings'}
        </button>
      </div>
    </div>
  );
}

