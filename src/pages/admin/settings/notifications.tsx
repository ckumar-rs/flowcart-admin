import { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';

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

interface NotificationTemplate {
	id: string;
	name: string;
	type: string;
	subject: string;
	body: string;
	isActive: boolean;
}

export default function NotificationSettingsPage() {
	const [settings, setSettings] = useState<NotificationSettings>({
		businessId: '',
		emailNotifications: true,
		fromEmail: 'notifications@samplebusiness.com',
		fromName: 'Sample Business',
		smtpServer: 'smtp.gmail.com',
		smtpPort: 587,
		smtpUsername: 'notifications@samplebusiness.com',
		smtpPassword: '',
		sslEnabled: true,
		smsNotifications: false,
		smsProvider: 'Twilio',
		smsApiKey: '',
		smsApiSecret: '',
		smsFromNumber: '',
		pushNotifications: false,
		pushApiKey: '',
		pushApiSecret: '',
		newOrderEmail: true,
		newOrderSms: false,
		newOrderPush: false,
		orderStatusEmail: true,
		orderStatusSms: true,
		orderStatusPush: false,
		paymentReceivedEmail: true,
		paymentReceivedSms: false,
		paymentReceivedPush: false,
		paymentFailedEmail: true,
		paymentFailedSms: true,
		paymentFailedPush: true,
		lowInventoryEmail: true,
		lowInventorySms: false,
		lowInventoryPush: false,
		customerFeedbackEmail: true,
		customerFeedbackSms: false,
		customerFeedbackPush: false,
		refundRequestEmail: true,
		refundRequestSms: false,
		refundRequestPush: false,
		systemAlertsEmail: true,
		systemAlertsSms: false,
		systemAlertsPush: false,
		templates: []
	});
	
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');
	const [success, setSuccess] = useState('');
	const [testEmail, setTestEmail] = useState('');

	useEffect(() => {
		loadNotificationSettings();
	}, []);

	const loadNotificationSettings = async () => {
		try {
			setLoading(true);
			const response = await api.get('/api/admin/settings/notifications');
			setSettings(response.data);
		} catch (error) {
			console.error('Error loading notification settings:', error);
			setError('Failed to load notification settings');
		} finally {
			setLoading(false);
		}
	};

	const handleSave = async () => {
		try {
			setSaving(true);
			setError('');
			setSuccess('');
			
			await api.put('/api/admin/settings/notifications', settings);
			setSuccess('Notification settings saved successfully!');
		} catch (error) {
			console.error('Error saving notification settings:', error);
			setError('Failed to save notification settings');
		} finally {
			setSaving(false);
		}
	};

	const handleTestEmail = async () => {
		if (!testEmail) {
			setError('Please enter an email address to test');
			return;
		}
		
		try {
			setError('');
			await api.post('/api/admin/settings/notifications/test-email', { email: testEmail });
			setSuccess('Test email sent successfully!');
			setTestEmail('');
		} catch (error) {
			console.error('Error sending test email:', error);
			setError('Failed to send test email');
		}
	};

	const updateSetting = (key: keyof NotificationSettings, value: any) => {
		setSettings(prev => ({ ...prev, [key]: value }));
	};

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading notification settings...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute requiredRole="BUSINESS_ADMIN">
				<div className="p-6">
					<div className="flex justify-between items-center mb-6">
						<h1 className="text-2xl font-bold text-gray-900">Notification Settings</h1>
						<button
							onClick={handleSave}
							disabled={saving}
							className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
						>
							{saving ? 'Saving...' : 'Save Changes'}
						</button>
					</div>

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

					<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
						{/* Email Settings */}
						<div className="bg-white p-6 rounded-lg shadow">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-lg font-semibold">Email Settings</h2>
								<label className="relative inline-flex items-center cursor-pointer">
									<input
										type="checkbox"
										checked={settings.emailNotifications}
										onChange={(e) => updateSetting('emailNotifications', e.target.checked)}
										className="sr-only peer"
									/>
									<div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
								</label>
							</div>

							{settings.emailNotifications && (
								<div className="space-y-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">From Email</label>
										<input
											type="email"
											value={settings.fromEmail}
											onChange={(e) => updateSetting('fromEmail', e.target.value)}
											className="w-full p-2 border border-gray-300 rounded-md"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">From Name</label>
										<input
											type="text"
											value={settings.fromName}
											onChange={(e) => updateSetting('fromName', e.target.value)}
											className="w-full p-2 border border-gray-300 rounded-md"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">SMTP Host</label>
										<input
											type="text"
											value={settings.smtpServer}
											onChange={(e) => updateSetting('smtpServer', e.target.value)}
											className="w-full p-2 border border-gray-300 rounded-md"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">SMTP Port</label>
										<input
											type="number"
											value={settings.smtpPort}
											onChange={(e) => updateSetting('smtpPort', parseInt(e.target.value))}
											className="w-full p-2 border border-gray-300 rounded-md"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">SMTP Username</label>
										<input
											type="text"
											value={settings.smtpUsername}
											onChange={(e) => updateSetting('smtpUsername', e.target.value)}
											className="w-full p-2 border border-gray-300 rounded-md"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">SMTP Password</label>
										<input
											type="password"
											value={settings.smtpPassword}
											onChange={(e) => updateSetting('smtpPassword', e.target.value)}
											className="w-full p-2 border border-gray-300 rounded-md"
										/>
									</div>
									<div className="flex items-center">
										<input
											type="checkbox"
											checked={settings.sslEnabled}
											onChange={(e) => updateSetting('sslEnabled', e.target.checked)}
											className="mr-2"
										/>
										<label className="text-sm text-gray-700">Use SSL/TLS</label>
									</div>
									<div className="flex gap-2">
										<input
											type="email"
											placeholder="Enter email to test"
											value={testEmail}
											onChange={(e) => setTestEmail(e.target.value)}
											className="flex-1 p-2 border border-gray-300 rounded-md"
										/>
										<button
											onClick={handleTestEmail}
											className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
										>
											Test Email
										</button>
									</div>
								</div>
							)}
						</div>

						{/* SMS Settings */}
						<div className="bg-white p-6 rounded-lg shadow">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-lg font-semibold">SMS Settings</h2>
								<label className="relative inline-flex items-center cursor-pointer">
									<input
										type="checkbox"
										checked={settings.smsNotifications}
										onChange={(e) => updateSetting('smsNotifications', e.target.checked)}
										className="sr-only peer"
									/>
									<div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
								</label>
							</div>

							{settings.smsNotifications && (
								<div className="space-y-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">SMS Provider</label>
										<select
											value={settings.smsProvider}
											onChange={(e) => updateSetting('smsProvider', e.target.value)}
											className="w-full p-2 border border-gray-300 rounded-md"
										>
											<option value="Twilio">Twilio</option>
											<option value="AWS SNS">AWS SNS</option>
											<option value="Custom">Custom</option>
										</select>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
										<input
											type="text"
											value={settings.smsApiKey}
											onChange={(e) => updateSetting('smsApiKey', e.target.value)}
											className="w-full p-2 border border-gray-300 rounded-md"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">API Secret</label>
										<input
											type="password"
											value={settings.smsApiSecret}
											onChange={(e) => updateSetting('smsApiSecret', e.target.value)}
											className="w-full p-2 border border-gray-300 rounded-md"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">From Number</label>
										<input
											type="text"
											value={settings.smsFromNumber}
											onChange={(e) => updateSetting('smsFromNumber', e.target.value)}
											className="w-full p-2 border border-gray-300 rounded-md"
										/>
									</div>
								</div>
							)}
						</div>

						{/* Push Notifications */}
						<div className="bg-white p-6 rounded-lg shadow">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-lg font-semibold">Push Notifications</h2>
								<label className="relative inline-flex items-center cursor-pointer">
									<input
										type="checkbox"
										checked={settings.pushNotifications}
										onChange={(e) => updateSetting('pushNotifications', e.target.checked)}
										className="sr-only peer"
									/>
									<div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
								</label>
							</div>

							{settings.pushNotifications && (
								<div className="space-y-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
										<input
											type="text"
											value={settings.pushApiKey}
											onChange={(e) => updateSetting('pushApiKey', e.target.value)}
											className="w-full p-2 border border-gray-300 rounded-md"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">API Secret</label>
										<input
											type="password"
											value={settings.pushApiSecret}
											onChange={(e) => updateSetting('pushApiSecret', e.target.value)}
											className="w-full p-2 border border-gray-300 rounded-md"
										/>
									</div>
								</div>
							)}
						</div>

						{/* Notification Preferences */}
						<div className="bg-white p-6 rounded-lg shadow">
							<h2 className="text-lg font-semibold mb-4">Notification Preferences</h2>
							<div className="space-y-4">
								<div className="grid grid-cols-4 gap-2 text-sm font-medium text-gray-700">
									<div>Event</div>
									<div className="text-center">Email</div>
									<div className="text-center">SMS</div>
									<div className="text-center">Push</div>
								</div>
								
								<div className="grid grid-cols-4 gap-2 items-center">
									<div className="text-sm">New Order</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.newOrderEmail}
											onChange={(e) => updateSetting('newOrderEmail', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.newOrderSms}
											onChange={(e) => updateSetting('newOrderSms', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.newOrderPush}
											onChange={(e) => updateSetting('newOrderPush', e.target.checked)}
										/>
									</div>
								</div>

								<div className="grid grid-cols-4 gap-2 items-center">
									<div className="text-sm">Order Status</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.orderStatusEmail}
											onChange={(e) => updateSetting('orderStatusEmail', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.orderStatusSms}
											onChange={(e) => updateSetting('orderStatusSms', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.orderStatusPush}
											onChange={(e) => updateSetting('orderStatusPush', e.target.checked)}
										/>
									</div>
								</div>

								<div className="grid grid-cols-4 gap-2 items-center">
									<div className="text-sm">Payment Received</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.paymentReceivedEmail}
											onChange={(e) => updateSetting('paymentReceivedEmail', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.paymentReceivedSms}
											onChange={(e) => updateSetting('paymentReceivedSms', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.paymentReceivedPush}
											onChange={(e) => updateSetting('paymentReceivedPush', e.target.checked)}
										/>
									</div>
								</div>

								<div className="grid grid-cols-4 gap-2 items-center">
									<div className="text-sm">Payment Failed</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.paymentFailedEmail}
											onChange={(e) => updateSetting('paymentFailedEmail', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.paymentFailedSms}
											onChange={(e) => updateSetting('paymentFailedSms', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.paymentFailedPush}
											onChange={(e) => updateSetting('paymentFailedPush', e.target.checked)}
										/>
									</div>
								</div>

								<div className="grid grid-cols-4 gap-2 items-center">
									<div className="text-sm">Low Inventory</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.lowInventoryEmail}
											onChange={(e) => updateSetting('lowInventoryEmail', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.lowInventorySms}
											onChange={(e) => updateSetting('lowInventorySms', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.lowInventoryPush}
											onChange={(e) => updateSetting('lowInventoryPush', e.target.checked)}
										/>
									</div>
								</div>

								<div className="grid grid-cols-4 gap-2 items-center">
									<div className="text-sm">Customer Feedback</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.customerFeedbackEmail}
											onChange={(e) => updateSetting('customerFeedbackEmail', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.customerFeedbackSms}
											onChange={(e) => updateSetting('customerFeedbackSms', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.customerFeedbackPush}
											onChange={(e) => updateSetting('customerFeedbackPush', e.target.checked)}
										/>
									</div>
								</div>

								<div className="grid grid-cols-4 gap-2 items-center">
									<div className="text-sm">Refund Request</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.refundRequestEmail}
											onChange={(e) => updateSetting('refundRequestEmail', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.refundRequestSms}
											onChange={(e) => updateSetting('refundRequestSms', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.refundRequestPush}
											onChange={(e) => updateSetting('refundRequestPush', e.target.checked)}
										/>
									</div>
								</div>

								<div className="grid grid-cols-4 gap-2 items-center">
									<div className="text-sm">System Alerts</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.systemAlertsEmail}
											onChange={(e) => updateSetting('systemAlertsEmail', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.systemAlertsSms}
											onChange={(e) => updateSetting('systemAlertsSms', e.target.checked)}
										/>
									</div>
									<div className="flex justify-center">
										<input
											type="checkbox"
											checked={settings.systemAlertsPush}
											onChange={(e) => updateSetting('systemAlertsPush', e.target.checked)}
										/>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
		</ProtectedRoute>
	);
}
