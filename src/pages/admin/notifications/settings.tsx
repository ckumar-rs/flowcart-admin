import React, { useState, useEffect } from 'react';
import { Bell, Save, Settings, Mail, MessageSquare, BellRing, ChevronDown, ChevronUp } from 'lucide-react';
import { getCurrentBusinessContext } from '@/lib/api';

interface NotificationTemplate {
  id: string;
  name: string;
  type: string;
  subject: string;
  body: string;
  isActive: boolean;
}

interface NotificationSettings {
  businessId: string;
  // Email Settings
  emailNotifications: boolean;
  fromEmail: string;
  fromName: string;
  smtpServer: string;
  smtpPort: number;
  smtpUsername: string;
  smtpPassword: string;
  sslEnabled: boolean;
  // SMS Settings
  smsNotifications: boolean;
  smsProvider: string;
  smsApiKey: string;
  smsApiSecret: string;
  smsFromNumber: string;
  // Push Notifications
  pushNotifications: boolean;
  pushApiKey: string;
  pushApiSecret: string;
  // Notification Preferences
  newOrderEmail: boolean;
  newOrderSms: boolean;
  newOrderPush: boolean;
  orderStatusEmail: boolean;
  orderStatusSms: boolean;
  orderStatusPush: boolean;
  paymentReceivedEmail: boolean;
  paymentReceivedSms: boolean;
  paymentReceivedPush: boolean;
  paymentFailedEmail: boolean;
  paymentFailedSms: boolean;
  paymentFailedPush: boolean;
  lowInventoryEmail: boolean;
  lowInventorySms: boolean;
  lowInventoryPush: boolean;
  customerFeedbackEmail: boolean;
  customerFeedbackSms: boolean;
  customerFeedbackPush: boolean;
  refundRequestEmail: boolean;
  refundRequestSms: boolean;
  refundRequestPush: boolean;
  systemAlertsEmail: boolean;
  systemAlertsSms: boolean;
  systemAlertsPush: boolean;
  templates: NotificationTemplate[];
}

const NotificationSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    email: true,
    sms: false,
    push: false,
    preferences: true,
    templates: false,
  });
  const context = getCurrentBusinessContext();

  useEffect(() => {
    if (context?.businessId) {
      fetchSettings();
    }
  }, [context?.businessId]);

  const fetchSettings = async () => {
    if (!context?.businessId) return;
    
    try {
      setIsLoading(true);
      const response = await fetch(`/api/admin/settings/notifications?businessId=${context.businessId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setSettings(data);
      }
    } catch (error) {
      console.error('Error fetching notification settings:', error);
      setMessage('Error loading settings');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async () => {
    if (!context?.businessId || !settings) return;
    
    try {
      setIsSaving(true);
      const response = await fetch(`/api/admin/settings/notifications`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...settings,
          businessId: context.businessId, // Override with context businessId to ensure correctness
        }),
      });

      if (response.ok) {
        setMessage('Settings saved successfully!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Error saving settings');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (error) {
      console.error('Error saving notification settings:', error);
      setMessage('Error saving settings');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSettingChange = (key: keyof NotificationSettings, value: any) => {
    if (!settings) return;
    setSettings(prev => prev ? ({
      ...prev,
      [key]: value,
    }) : null);
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  if (isLoading || !settings) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Settings className="h-6 w-6 text-gray-600" />
                <h1 className="text-2xl font-bold text-gray-900">Notification Settings</h1>
              </div>
              <button
                onClick={saveSettings}
                disabled={isSaving}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="h-4 w-4" />
                <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
              </button>
            </div>
            {message && (
              <div className={`mt-4 p-3 rounded-lg ${
                message.includes('Error') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
              }`}>
                {message}
              </div>
            )}
          </div>

          <div className="p-6 space-y-6">
            {/* Email Settings */}
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <button
                onClick={() => toggleSection('email')}
                className="w-full px-6 py-4 bg-gray-50 flex items-center justify-between hover:bg-gray-100"
              >
                <div className="flex items-center space-x-3">
                  <Mail className="h-5 w-5 text-gray-600" />
                  <div className="text-left">
                    <h2 className="text-lg font-semibold text-gray-900">Email Settings</h2>
                    <p className="text-sm text-gray-600">SMTP configuration for sending email notifications</p>
                  </div>
                </div>
                {expandedSections.email ? (
                  <ChevronUp className="h-5 w-5 text-gray-400" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-gray-400" />
                )}
              </button>
              
              {expandedSections.email && (
                <div className="px-6 py-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-gray-700">Enable Email Notifications</label>
                    <input
                      type="checkbox"
                      checked={settings.emailNotifications}
                      onChange={(e) => handleSettingChange('emailNotifications', e.target.checked)}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                  </div>
                  
                  {settings.emailNotifications && (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">From Email</label>
                          <input
                            type="email"
                            value={settings.fromEmail}
                            onChange={(e) => handleSettingChange('fromEmail', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="notifications@yourcompany.com"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">From Name</label>
                          <input
                            type="text"
                            value={settings.fromName}
                            onChange={(e) => handleSettingChange('fromName', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="Your Company"
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">SMTP Server</label>
                          <input
                            type="text"
                            value={settings.smtpServer}
                            onChange={(e) => handleSettingChange('smtpServer', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="smtp.gmail.com"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">SMTP Port</label>
                          <input
                            type="number"
                            value={settings.smtpPort}
                            onChange={(e) => handleSettingChange('smtpPort', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="587"
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">SMTP Username</label>
                          <input
                            type="text"
                            value={settings.smtpUsername}
                            onChange={(e) => handleSettingChange('smtpUsername', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="username"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">SMTP Password</label>
                          <input
                            type="password"
                            value={settings.smtpPassword}
                            onChange={(e) => handleSettingChange('smtpPassword', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="••••••••"
                          />
                        </div>
                      </div>
                      
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          checked={settings.sslEnabled}
                          onChange={(e) => handleSettingChange('sslEnabled', e.target.checked)}
                          className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                        />
                        <label className="ml-2 text-sm text-gray-700">Enable SSL/TLS</label>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* SMS Settings */}
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <button
                onClick={() => toggleSection('sms')}
                className="w-full px-6 py-4 bg-gray-50 flex items-center justify-between hover:bg-gray-100"
              >
                <div className="flex items-center space-x-3">
                  <MessageSquare className="h-5 w-5 text-gray-600" />
                  <div className="text-left">
                    <h2 className="text-lg font-semibold text-gray-900">SMS Settings</h2>
                    <p className="text-sm text-gray-600">SMS provider configuration</p>
                  </div>
                </div>
                {expandedSections.sms ? (
                  <ChevronUp className="h-5 w-5 text-gray-400" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-gray-400" />
                )}
              </button>
              
              {expandedSections.sms && (
                <div className="px-6 py-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-gray-700">Enable SMS Notifications</label>
                    <input
                      type="checkbox"
                      checked={settings.smsNotifications}
                      onChange={(e) => handleSettingChange('smsNotifications', e.target.checked)}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                  </div>
                  
                  {settings.smsNotifications && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">SMS Provider</label>
                        <select
                          value={settings.smsProvider}
                          onChange={(e) => handleSettingChange('smsProvider', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="Twilio">Twilio</option>
                          <option value="Nexmo">Nexmo</option>
                          <option value="AWS SNS">AWS SNS</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">API Key</label>
                          <input
                            type="text"
                            value={settings.smsApiKey}
                            onChange={(e) => handleSettingChange('smsApiKey', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="API Key"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">API Secret</label>
                          <input
                            type="password"
                            value={settings.smsApiSecret}
                            onChange={(e) => handleSettingChange('smsApiSecret', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="API Secret"
                          />
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">From Number</label>
                        <input
                          type="text"
                          value={settings.smsFromNumber}
                          onChange={(e) => handleSettingChange('smsFromNumber', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="+1234567890"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Push Notification Settings */}
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <button
                onClick={() => toggleSection('push')}
                className="w-full px-6 py-4 bg-gray-50 flex items-center justify-between hover:bg-gray-100"
              >
                <div className="flex items-center space-x-3">
                  <BellRing className="h-5 w-5 text-gray-600" />
                  <div className="text-left">
                    <h2 className="text-lg font-semibold text-gray-900">Push Notification Settings</h2>
                    <p className="text-sm text-gray-600">Push notification provider configuration</p>
                  </div>
                </div>
                {expandedSections.push ? (
                  <ChevronUp className="h-5 w-5 text-gray-400" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-gray-400" />
                )}
              </button>
              
              {expandedSections.push && (
                <div className="px-6 py-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-gray-700">Enable Push Notifications</label>
                    <input
                      type="checkbox"
                      checked={settings.pushNotifications}
                      onChange={(e) => handleSettingChange('pushNotifications', e.target.checked)}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                  </div>
                  
                  {settings.pushNotifications && (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">API Key</label>
                          <input
                            type="text"
                            value={settings.pushApiKey}
                            onChange={(e) => handleSettingChange('pushApiKey', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="OneSignal API Key"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">API Secret</label>
                          <input
                            type="password"
                            value={settings.pushApiSecret}
                            onChange={(e) => handleSettingChange('pushApiSecret', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="API Secret"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Notification Preferences */}
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <button
                onClick={() => toggleSection('preferences')}
                className="w-full px-6 py-4 bg-gray-50 flex items-center justify-between hover:bg-gray-100"
              >
                <div className="flex items-center space-x-3">
                  <Bell className="h-5 w-5 text-gray-600" />
                  <div className="text-left">
                    <h2 className="text-lg font-semibold text-gray-900">Notification Preferences</h2>
                    <p className="text-sm text-gray-600">Configure which notifications to send via each channel</p>
                  </div>
                </div>
                {expandedSections.preferences ? (
                  <ChevronUp className="h-5 w-5 text-gray-400" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-gray-400" />
                )}
              </button>
              
              {expandedSections.preferences && (
                <div className="px-6 py-4">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Event Type</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">SMS</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Push</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        <tr>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">New Order</td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.newOrderEmail}
                              onChange={(e) => handleSettingChange('newOrderEmail', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.newOrderSms}
                              onChange={(e) => handleSettingChange('newOrderSms', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.newOrderPush}
                              onChange={(e) => handleSettingChange('newOrderPush', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">Order Status Update</td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.orderStatusEmail}
                              onChange={(e) => handleSettingChange('orderStatusEmail', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.orderStatusSms}
                              onChange={(e) => handleSettingChange('orderStatusSms', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.orderStatusPush}
                              onChange={(e) => handleSettingChange('orderStatusPush', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">Payment Received</td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.paymentReceivedEmail}
                              onChange={(e) => handleSettingChange('paymentReceivedEmail', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.paymentReceivedSms}
                              onChange={(e) => handleSettingChange('paymentReceivedSms', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.paymentReceivedPush}
                              onChange={(e) => handleSettingChange('paymentReceivedPush', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">Payment Failed</td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.paymentFailedEmail}
                              onChange={(e) => handleSettingChange('paymentFailedEmail', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.paymentFailedSms}
                              onChange={(e) => handleSettingChange('paymentFailedSms', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.paymentFailedPush}
                              onChange={(e) => handleSettingChange('paymentFailedPush', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">Low Inventory</td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.lowInventoryEmail}
                              onChange={(e) => handleSettingChange('lowInventoryEmail', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.lowInventorySms}
                              onChange={(e) => handleSettingChange('lowInventorySms', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.lowInventoryPush}
                              onChange={(e) => handleSettingChange('lowInventoryPush', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">Customer Feedback</td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.customerFeedbackEmail}
                              onChange={(e) => handleSettingChange('customerFeedbackEmail', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.customerFeedbackSms}
                              onChange={(e) => handleSettingChange('customerFeedbackSms', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.customerFeedbackPush}
                              onChange={(e) => handleSettingChange('customerFeedbackPush', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">Refund Request</td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.refundRequestEmail}
                              onChange={(e) => handleSettingChange('refundRequestEmail', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.refundRequestSms}
                              onChange={(e) => handleSettingChange('refundRequestSms', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.refundRequestPush}
                              onChange={(e) => handleSettingChange('refundRequestPush', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">System Alerts</td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.systemAlertsEmail}
                              onChange={(e) => handleSettingChange('systemAlertsEmail', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.systemAlertsSms}
                              onChange={(e) => handleSettingChange('systemAlertsSms', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={settings.systemAlertsPush}
                              onChange={(e) => handleSettingChange('systemAlertsPush', e.target.checked)}
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Notification Templates */}
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <button
                onClick={() => toggleSection('templates')}
                className="w-full px-6 py-4 bg-gray-50 flex items-center justify-between hover:bg-gray-100"
              >
                <div className="flex items-center space-x-3">
                  <Settings className="h-5 w-5 text-gray-600" />
                  <div className="text-left">
                    <h2 className="text-lg font-semibold text-gray-900">Notification Templates</h2>
                    <p className="text-sm text-gray-600">Manage email and SMS templates</p>
                  </div>
                </div>
                {expandedSections.templates ? (
                  <ChevronUp className="h-5 w-5 text-gray-400" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-gray-400" />
                )}
              </button>
              
              {expandedSections.templates && (
                <div className="px-6 py-4">
                  {settings.templates && settings.templates.length > 0 ? (
                    <div className="space-y-3">
                      {settings.templates.map((template) => (
                        <div key={template.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                          <div>
                            <p className="font-medium text-gray-900">{template.name}</p>
                            <p className="text-sm text-gray-600">{template.type} - {template.subject}</p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              template.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                            }`}>
                              {template.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-600 text-center py-4">No templates configured yet</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationSettingsPage;
