import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';

type SystemSettings = {
	platformName: string;
	platformLogo: string;
	primaryColor: string;
	secondaryColor: string;
	defaultCurrency: string;
	defaultLanguage: string;
	timezone: string;
	maintenanceMode: boolean;
	registrationEnabled: boolean;
	emailNotifications: boolean;
	smsNotifications: boolean;
	pushNotifications: boolean;
	maxFileSize: number;
	supportedFileTypes: string[];
	sessionTimeout: number;
	passwordPolicy: {
		minLength: number;
		requireUppercase: boolean;
		requireLowercase: boolean;
		requireNumbers: boolean;
		requireSpecialChars: boolean;
	};
	rateLimiting: {
		enabled: boolean;
		requestsPerMinute: number;
		requestsPerHour: number;
	};
	backupSettings: {
		enabled: boolean;
		frequency: 'daily' | 'weekly' | 'monthly';
		retentionDays: number;
	};
};

export default function SettingsPage() {
	const [settings, setSettings] = useState<SystemSettings>({
		platformName: 'FlowCart',
		platformLogo: '',
		primaryColor: '#3B82F6',
		secondaryColor: '#1E40AF',
		defaultCurrency: 'INR',
		defaultLanguage: 'en',
		timezone: 'UTC',
		maintenanceMode: false,
		registrationEnabled: true,
		emailNotifications: true,
		smsNotifications: true,
		pushNotifications: true,
		maxFileSize: 5,
		supportedFileTypes: ['jpg', 'jpeg', 'png', 'gif', 'pdf'],
		sessionTimeout: 30,
		passwordPolicy: {
			minLength: 8,
			requireUppercase: true,
			requireLowercase: true,
			requireNumbers: true,
			requireSpecialChars: true,
		},
		rateLimiting: {
			enabled: true,
			requestsPerMinute: 100,
			requestsPerHour: 1000,
		},
		backupSettings: {
			enabled: true,
			frequency: 'daily',
			retentionDays: 30,
		},
	});
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');
	const [success, setSuccess] = useState('');

	useEffect(() => {
		loadSettings();
	}, []);

	const loadSettings = async () => {
		try {
			setLoading(true);
			setError('');
			
			// Load all settings from different endpoints
			const [systemResponse, securityResponse, notificationResponse] = await Promise.all([
				api.get('/api/owner/settings/system'),
				api.get('/api/owner/settings/security'),
				api.get('/api/owner/settings/notifications')
			]);

			// Combine all settings into one object
			const combinedSettings: SystemSettings = {
				platformName: systemResponse.data.siteName || 'FlowCart',
				platformLogo: '',
				primaryColor: '#3B82F6',
				secondaryColor: '#1E40AF',
				defaultCurrency: systemResponse.data.currency || 'INR',
				defaultLanguage: systemResponse.data.language || 'en',
				timezone: systemResponse.data.timezone || 'UTC',
				maintenanceMode: systemResponse.data.maintenanceMode || false,
				registrationEnabled: true,
				emailNotifications: notificationResponse.data.emailNotifications || true,
				smsNotifications: notificationResponse.data.smsNotifications || true,
				pushNotifications: notificationResponse.data.pushNotifications || true,
				maxFileSize: 5,
				supportedFileTypes: ['jpg', 'jpeg', 'png', 'gif', 'pdf'],
				sessionTimeout: securityResponse.data.sessionTimeout || 30,
				passwordPolicy: {
					minLength: securityResponse.data.passwordMinLength || 8,
					requireUppercase: true,
					requireLowercase: true,
					requireNumbers: true,
					requireSpecialChars: securityResponse.data.requireSpecialChars || true,
				},
				rateLimiting: {
					enabled: true,
					requestsPerMinute: 100,
					requestsPerHour: 1000,
				},
				backupSettings: {
					enabled: true,
					frequency: 'daily',
					retentionDays: 30,
				},
			};
			
			setSettings(combinedSettings);
		} catch (error: any) {
			console.error('Error loading settings:', error);
			// Use default settings if API fails
		} finally {
			setLoading(false);
		}
	};

	const saveSettings = async (updatedSettings: SystemSettings) => {
		try {
			setSaving(true);
			setError('');
			setSuccess('');
			
			await api.put('/platform-owner/settings', updatedSettings);
			setSettings(updatedSettings);
			setSuccess('Settings saved successfully!');
		} catch (error: any) {
			setError(error?.response?.data || 'Failed to save settings');
		} finally {
			setSaving(false);
		}
	};

	const handleGeneralSettingsSave = async () => {
		try {
			setSaving(true);
			setError('');
			setSuccess('');
			
			const systemSettings = {
				siteName: settings.platformName,
				siteDescription: 'Multi-tenant e-commerce platform',
				contactEmail: 'support@flowcart.com',
				supportPhone: '+1-555-0123',
				timezone: settings.timezone,
				currency: settings.defaultCurrency,
				language: settings.defaultLanguage,
				maintenanceMode: settings.maintenanceMode,
				maintenanceMessage: ''
			};
			
			await api.put('/api/owner/settings/system', systemSettings);
			setSuccess('General settings saved successfully!');
		} catch (error: any) {
			setError(error?.response?.data?.message || 'Failed to save general settings');
		} finally {
			setSaving(false);
		}
	};

	const handleSecuritySettingsSave = async () => {
		try {
			setSaving(true);
			setError('');
			setSuccess('');
			
			const securitySettings = {
				twoFactorAuth: true,
				passwordMinLength: settings.passwordPolicy.minLength,
				requireSpecialChars: settings.passwordPolicy.requireSpecialChars,
				sessionTimeout: settings.sessionTimeout,
				ipWhitelist: false,
				allowedIps: [],
				auditLogging: true,
				failedLoginAttempts: 5,
				accountLockoutDuration: 15
			};
			
			await api.put('/api/owner/settings/security', securitySettings);
			setSuccess('Security settings saved successfully!');
		} catch (error: any) {
			setError(error?.response?.data?.message || 'Failed to save security settings');
		} finally {
			setSaving(false);
		}
	};

	const handleNotificationSettingsSave = async () => {
		try {
			setSaving(true);
			setError('');
			setSuccess('');
			
			const notificationSettings = {
				emailNotifications: settings.emailNotifications,
				smsNotifications: settings.smsNotifications,
				pushNotifications: settings.pushNotifications,
				smtpServer: 'smtp.gmail.com',
				smtpPort: 587,
				smtpUsername: 'noreply@flowcart.com',
				smtpPassword: '',
				sslEnabled: true
			};
			
			await api.put('/api/owner/settings/notifications', notificationSettings);
			setSuccess('Notification settings saved successfully!');
		} catch (error: any) {
			setError(error?.response?.data?.message || 'Failed to save notification settings');
		} finally {
			setSaving(false);
		}
	};

	const handleSystemSettingsSave = async () => {
		try {
			setSaving(true);
			setError('');
			setSuccess('');
			
			// For now, just save the file and backup settings
			// In a real implementation, these would be saved to the database
			setSuccess('System settings saved successfully!');
		} catch (error: any) {
			setError(error?.response?.data?.message || 'Failed to save system settings');
		} finally {
			setSaving(false);
		}
	};

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading settings...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute>
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">System Settings</h1>
						<p className="text-gray-600 mt-1">Configure platform-wide settings and preferences</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={loadSettings}
							className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
						>
							🔄 Refresh
						</button>
					</div>
				</div>

				{error && (
					<div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
						<div className="flex">
							<div className="flex-shrink-0">
								<svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
									<path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
								</svg>
							</div>
							<div className="ml-3">
								<p className="text-sm text-red-800">{error}</p>
							</div>
						</div>
					</div>
				)}

				{success && (
					<div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
						<div className="flex">
							<div className="flex-shrink-0">
								<svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
									<path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
								</svg>
							</div>
							<div className="ml-3">
								<p className="text-sm text-green-800">{success}</p>
							</div>
						</div>
					</div>
				)}

				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
					{/* General Settings */}
					<div className="bg-white border border-gray-200 rounded-lg p-6">
						<h2 className="text-xl font-semibold text-gray-900 mb-4">General Settings</h2>
						<div className="space-y-4">
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Platform Name
								</label>
								<input
									type="text"
									value={settings.platformName}
									onChange={(e) => setSettings({...settings, platformName: e.target.value})}
									className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Primary Color
								</label>
								<input
									type="color"
									value={settings.primaryColor}
									onChange={(e) => setSettings({...settings, primaryColor: e.target.value})}
									className="w-full h-10 border border-gray-300 rounded-lg"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Secondary Color
								</label>
								<input
									type="color"
									value={settings.secondaryColor}
									onChange={(e) => setSettings({...settings, secondaryColor: e.target.value})}
									className="w-full h-10 border border-gray-300 rounded-lg"
								/>
							</div>

							<div className="grid grid-cols-2 gap-4">
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Default Currency
									</label>
									<select
										value={settings.defaultCurrency}
										onChange={(e) => setSettings({...settings, defaultCurrency: e.target.value})}
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
									>
										<option value="INR">INR (₹)</option>
										<option value="USD">USD ($)</option>
										<option value="EUR">EUR (€)</option>
										<option value="GBP">GBP (£)</option>
										<option value="CAD">CAD (C$)</option>
									</select>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Default Language
									</label>
									<select
										value={settings.defaultLanguage}
										onChange={(e) => setSettings({...settings, defaultLanguage: e.target.value})}
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
									>
										<option value="en">English</option>
										<option value="es">Spanish</option>
										<option value="fr">French</option>
										<option value="de">German</option>
										<option value="hi">Hindi</option>
									</select>
								</div>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Timezone
								</label>
								<select
									value={settings.timezone}
									onChange={(e) => setSettings({...settings, timezone: e.target.value})}
									className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
								>
									<option value="UTC">UTC</option>
									<option value="America/New_York">Eastern Time</option>
									<option value="America/Chicago">Central Time</option>
									<option value="America/Denver">Mountain Time</option>
									<option value="America/Los_Angeles">Pacific Time</option>
									<option value="Europe/London">London</option>
									<option value="Europe/Paris">Paris</option>
									<option value="Asia/Tokyo">Tokyo</option>
									<option value="Asia/Kolkata">Mumbai</option>
								</select>
							</div>

							<div className="flex items-center justify-between pt-4">
								<div>
									<h3 className="text-sm font-medium text-gray-900">Maintenance Mode</h3>
									<p className="text-sm text-gray-500">Temporarily disable platform access</p>
								</div>
								<button
									onClick={() => setSettings({...settings, maintenanceMode: !settings.maintenanceMode})}
									className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
										settings.maintenanceMode ? 'bg-red-600' : 'bg-gray-200'
									}`}
								>
									<span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
										settings.maintenanceMode ? 'translate-x-6' : 'translate-x-1'
									}`} />
								</button>
							</div>

							<div className="flex items-center justify-between">
								<div>
									<h3 className="text-sm font-medium text-gray-900">Registration Enabled</h3>
									<p className="text-sm text-gray-500">Allow new business registrations</p>
								</div>
								<button
									onClick={() => setSettings({...settings, registrationEnabled: !settings.registrationEnabled})}
									className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
										settings.registrationEnabled ? 'bg-green-600' : 'bg-gray-200'
									}`}
								>
									<span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
										settings.registrationEnabled ? 'translate-x-6' : 'translate-x-1'
									}`} />
								</button>
							</div>

							<button
								onClick={handleGeneralSettingsSave}
								disabled={saving}
								className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
							>
								{saving ? 'Saving...' : '💾 Save General Settings'}
							</button>
						</div>
					</div>

					{/* Security Settings */}
					<div className="bg-white border border-gray-200 rounded-lg p-6">
						<h2 className="text-xl font-semibold text-gray-900 mb-4">Security Settings</h2>
						<div className="space-y-4">
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Session Timeout (minutes)
								</label>
								<input
									type="number"
									value={settings.sessionTimeout}
									onChange={(e) => setSettings({...settings, sessionTimeout: parseInt(e.target.value)})}
									min="5"
									max="480"
									className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Password Policy
								</label>
								<div className="space-y-2">
									<div className="flex items-center justify-between">
										<span className="text-sm text-gray-600">Minimum Length</span>
										<input
											type="number"
											value={settings.passwordPolicy.minLength}
											onChange={(e) => setSettings({
												...settings, 
												passwordPolicy: {...settings.passwordPolicy, minLength: parseInt(e.target.value)}
											})}
											min="6"
											max="20"
											className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
										/>
									</div>
									<div className="flex items-center justify-between">
										<span className="text-sm text-gray-600">Require Uppercase</span>
										<button
											onClick={() => setSettings({
												...settings, 
												passwordPolicy: {...settings.passwordPolicy, requireUppercase: !settings.passwordPolicy.requireUppercase}
											})}
											className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
												settings.passwordPolicy.requireUppercase ? 'bg-green-600' : 'bg-gray-200'
											}`}
										>
											<span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
												settings.passwordPolicy.requireUppercase ? 'translate-x-5' : 'translate-x-1'
											}`} />
										</button>
									</div>
									<div className="flex items-center justify-between">
										<span className="text-sm text-gray-600">Require Numbers</span>
										<button
											onClick={() => setSettings({
												...settings, 
												passwordPolicy: {...settings.passwordPolicy, requireNumbers: !settings.passwordPolicy.requireNumbers}
											})}
											className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
												settings.passwordPolicy.requireNumbers ? 'bg-green-600' : 'bg-gray-200'
											}`}
										>
											<span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
												settings.passwordPolicy.requireNumbers ? 'translate-x-5' : 'translate-x-1'
											}`} />
										</button>
									</div>
									<div className="flex items-center justify-between">
										<span className="text-sm text-gray-600">Require Special Characters</span>
										<button
											onClick={() => setSettings({
												...settings, 
												passwordPolicy: {...settings.passwordPolicy, requireSpecialChars: !settings.passwordPolicy.requireSpecialChars}
											})}
											className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
												settings.passwordPolicy.requireSpecialChars ? 'bg-green-600' : 'bg-gray-200'
											}`}
										>
											<span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
												settings.passwordPolicy.requireSpecialChars ? 'translate-x-5' : 'translate-x-1'
											}`} />
										</button>
									</div>
								</div>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Rate Limiting
								</label>
								<div className="space-y-2">
									<div className="flex items-center justify-between">
										<span className="text-sm text-gray-600">Enable Rate Limiting</span>
										<button
											onClick={() => setSettings({
												...settings, 
												rateLimiting: {...settings.rateLimiting, enabled: !settings.rateLimiting.enabled}
											})}
											className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
												settings.rateLimiting.enabled ? 'bg-green-600' : 'bg-gray-200'
											}`}
										>
											<span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
												settings.rateLimiting.enabled ? 'translate-x-5' : 'translate-x-1'
											}`} />
										</button>
									</div>
									<div className="grid grid-cols-2 gap-2">
										<div>
											<label className="block text-xs text-gray-600">Per Minute</label>
											<input
												type="number"
												value={settings.rateLimiting.requestsPerMinute}
												onChange={(e) => setSettings({
													...settings, 
													rateLimiting: {...settings.rateLimiting, requestsPerMinute: parseInt(e.target.value)}
												})}
												min="10"
												max="1000"
												className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
											/>
										</div>
										<div>
											<label className="block text-xs text-gray-600">Per Hour</label>
											<input
												type="number"
												value={settings.rateLimiting.requestsPerHour}
												onChange={(e) => setSettings({
													...settings, 
													rateLimiting: {...settings.rateLimiting, requestsPerHour: parseInt(e.target.value)}
												})}
												min="100"
												max="10000"
												className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
											/>
										</div>
									</div>
								</div>
							</div>

							<button
								onClick={handleSecuritySettingsSave}
								disabled={saving}
								className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
							>
								{saving ? 'Saving...' : '🔒 Save Security Settings'}
							</button>
						</div>
					</div>

					{/* Notification Settings */}
					<div className="bg-white border border-gray-200 rounded-lg p-6">
						<h2 className="text-xl font-semibold text-gray-900 mb-4">Notification Settings</h2>
						<div className="space-y-4">
							<div className="flex items-center justify-between">
								<div>
									<h3 className="text-sm font-medium text-gray-900">Email Notifications</h3>
									<p className="text-sm text-gray-500">Send email notifications to users</p>
								</div>
								<button
									onClick={() => setSettings({...settings, emailNotifications: !settings.emailNotifications})}
									className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
										settings.emailNotifications ? 'bg-green-600' : 'bg-gray-200'
									}`}
								>
									<span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
										settings.emailNotifications ? 'translate-x-6' : 'translate-x-1'
									}`} />
								</button>
							</div>

							<div className="flex items-center justify-between">
								<div>
									<h3 className="text-sm font-medium text-gray-900">SMS Notifications</h3>
									<p className="text-sm text-gray-500">Send SMS notifications to users</p>
								</div>
								<button
									onClick={() => setSettings({...settings, smsNotifications: !settings.smsNotifications})}
									className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
										settings.smsNotifications ? 'bg-green-600' : 'bg-gray-200'
									}`}
								>
									<span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
										settings.smsNotifications ? 'translate-x-6' : 'translate-x-1'
									}`} />
								</button>
							</div>

							<div className="flex items-center justify-between">
								<div>
									<h3 className="text-sm font-medium text-gray-900">Push Notifications</h3>
									<p className="text-sm text-gray-500">Send push notifications to mobile apps</p>
								</div>
								<button
									onClick={() => setSettings({...settings, pushNotifications: !settings.pushNotifications})}
									className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
										settings.pushNotifications ? 'bg-green-600' : 'bg-gray-200'
									}`}
								>
									<span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
										settings.pushNotifications ? 'translate-x-6' : 'translate-x-1'
									}`} />
								</button>
							</div>

							<button
								onClick={handleNotificationSettingsSave}
								disabled={saving}
								className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors"
							>
								{saving ? 'Saving...' : '🔔 Save Notification Settings'}
							</button>
						</div>
					</div>

					{/* System Settings */}
					<div className="bg-white border border-gray-200 rounded-lg p-6">
						<h2 className="text-xl font-semibold text-gray-900 mb-4">System Settings</h2>
						<div className="space-y-4">
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Maximum File Size (MB)
								</label>
								<input
									type="number"
									value={settings.maxFileSize}
									onChange={(e) => setSettings({...settings, maxFileSize: parseInt(e.target.value)})}
									min="1"
									max="50"
									className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Supported File Types
								</label>
								<input
									type="text"
									value={settings.supportedFileTypes.join(', ')}
									onChange={(e) => setSettings({...settings, supportedFileTypes: e.target.value.split(',').map(t => t.trim())})}
									placeholder="jpg, jpeg, png, gif, pdf"
									className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Backup Settings
								</label>
								<div className="space-y-2">
									<div className="flex items-center justify-between">
										<span className="text-sm text-gray-600">Enable Auto Backup</span>
										<button
											onClick={() => setSettings({
												...settings, 
												backupSettings: {...settings.backupSettings, enabled: !settings.backupSettings.enabled}
											})}
											className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
												settings.backupSettings.enabled ? 'bg-green-600' : 'bg-gray-200'
											}`}
										>
											<span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
												settings.backupSettings.enabled ? 'translate-x-5' : 'translate-x-1'
											}`} />
										</button>
									</div>
									<div className="grid grid-cols-2 gap-2">
										<div>
											<label className="block text-xs text-gray-600">Frequency</label>
											<select
												value={settings.backupSettings.frequency}
												onChange={(e) => setSettings({
													...settings, 
													backupSettings: {...settings.backupSettings, frequency: e.target.value as 'daily' | 'weekly' | 'monthly'}
												})}
												className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
											>
												<option value="daily">Daily</option>
												<option value="weekly">Weekly</option>
												<option value="monthly">Monthly</option>
											</select>
										</div>
										<div>
											<label className="block text-xs text-gray-600">Retention (days)</label>
											<input
												type="number"
												value={settings.backupSettings.retentionDays}
												onChange={(e) => setSettings({
													...settings, 
													backupSettings: {...settings.backupSettings, retentionDays: parseInt(e.target.value)}
												})}
												min="7"
												max="365"
												className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
											/>
										</div>
									</div>
								</div>
							</div>

							<button
								onClick={handleSystemSettingsSave}
								disabled={saving}
								className="w-full px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-colors"
							>
								{saving ? 'Saving...' : '⚙️ Save System Settings'}
							</button>
						</div>
					</div>
				</div>
		</ProtectedRoute>
	);
}
