import { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';

interface BusinessSettings {
	businessId: string;
	businessName: string;
	branding: string;
	logo: string;
	primaryColor: string;
	secondaryColor: string;
	accentColor: string;
	address: string;
	phone: string;
	email: string;
	website: string;
	timezone: string;
	currency: string;
	language: string;
	taxRate: number;
	showTax: boolean;
	showPrices: boolean;
	maintenanceMode: boolean;
}

export default function BusinessSettingsPage() {
	const [settings, setSettings] = useState<BusinessSettings>({
		businessId: '',
		businessName: '',
		branding: '',
		logo: '',
		primaryColor: '#3B82F6',
		secondaryColor: '#1F2937',
		accentColor: '#F59E0B',
		address: '',
		phone: '',
		email: '',
		website: '',
		timezone: 'UTC',
		currency: 'INR',
		language: 'en',
		taxRate: 0,
		showTax: true,
		showPrices: true,
		maintenanceMode: false
	});
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');
	const [success, setSuccess] = useState('');
	const [logoFile, setLogoFile] = useState<File | null>(null);
	const [logoPreview, setLogoPreview] = useState('');

	useEffect(() => {
		loadBusinessSettings();
	}, []);

	const loadBusinessSettings = async () => {
		try {
			setLoading(true);
			const response = await api.get('/api/admin/settings/business');
			setSettings(response.data);
			// Don't set logoPreview here - let the UI use settings.logo directly
		} catch (error) {
			console.error('Error loading business settings:', error);
			setError('Failed to load business settings. Please try again.');
		} finally {
			setLoading(false);
		}
	};

	const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (file) {
			setLogoFile(file);
			const reader = new FileReader();
			reader.onload = (e) => {
				setLogoPreview(e.target?.result as string);
			};
			reader.readAsDataURL(file);
		}
	};

	const handleSave = async () => {
		try {
			setSaving(true);
			setError('');
			setSuccess('');

			// Upload logo first if a new file is selected
			let logoUrl = settings.logo;
			if (logoFile) {
				try {
					const formData = new FormData();
					formData.append('file', logoFile);
					
					const uploadResponse = await api.post('/api/fileupload/logo', formData, {
						headers: {
							'Content-Type': 'multipart/form-data'
						}
					});
					
					logoUrl = uploadResponse.data.url;
				} catch (uploadError) {
					console.error('Error uploading logo:', uploadError);
					setError('Failed to upload logo. Please try again.');
					return;
				}
			}

			// Prepare the settings data as JSON
			const settingsData = {
				businessName: settings.businessName,
				branding: settings.branding,
				logo: logoUrl,
				primaryColor: settings.primaryColor,
				secondaryColor: settings.secondaryColor,
				accentColor: settings.accentColor,
				address: settings.address,
				phone: settings.phone,
				email: settings.email,
				website: settings.website,
				timezone: settings.timezone,
				currency: settings.currency,
				language: settings.language,
				taxRate: settings.taxRate,
				showTax: settings.showTax,
				showPrices: settings.showPrices,
				maintenanceMode: settings.maintenanceMode
			};

			// Send settings data as JSON
			await api.put('/api/admin/settings/business', settingsData);

			// Update local state with new logo URL
			if (logoUrl !== settings.logo) {
				setSettings({ ...settings, logo: logoUrl });
				setLogoFile(null);
			}

			setSuccess('Business settings updated successfully!');
		} catch (error) {
			console.error('Error saving business settings:', error);
			setError('Failed to save business settings. Please try again.');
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
				<div className="space-y-6">
					{/* Header */}
					<div className="flex items-center justify-between">
						<div>
							<h1 className="text-2xl font-bold text-gray-900">Business Settings</h1>
							<p className="text-sm text-gray-600">Manage your business branding and information</p>
						</div>
						<button
							onClick={handleSave}
							disabled={saving}
							className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
						>
							{saving ? 'Saving...' : 'Save Changes'}
						</button>
					</div>

					{/* Success/Error Messages */}
					{success && (
						<div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
							{success}
						</div>
					)}
					{error && (
						<div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
							{error}
						</div>
					)}

					<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
						{/* Business Information */}
						<div className="bg-white p-6 rounded-lg border">
							<h2 className="text-lg font-semibold mb-4">Business Information</h2>
							<div className="space-y-4">
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">
										Business Name
									</label>
									<input
										type="text"
										value={settings.businessName}
										onChange={(e) => setSettings({...settings, businessName: e.target.value})}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
									/>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">
										Branding/Description
									</label>
									<textarea
										value={settings.branding}
										onChange={(e) => setSettings({...settings, branding: e.target.value})}
										rows={3}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
									/>
								</div>
								<div className="grid grid-cols-2 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">
											Phone
										</label>
										<input
											type="tel"
											value={settings.phone}
											onChange={(e) => setSettings({...settings, phone: e.target.value})}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">
											Email
										</label>
										<input
											type="email"
											value={settings.email}
											onChange={(e) => setSettings({...settings, email: e.target.value})}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
										/>
									</div>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">
										Website
									</label>
									<input
										type="url"
										value={settings.website}
										onChange={(e) => setSettings({...settings, website: e.target.value})}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
									/>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">
										Address
									</label>
									<textarea
										value={settings.address}
										onChange={(e) => setSettings({...settings, address: e.target.value})}
										rows={2}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
									/>
								</div>
							</div>
						</div>

						{/* Branding & Logo */}
						<div className="bg-white p-6 rounded-lg border">
							<h2 className="text-lg font-semibold mb-4">Branding & Logo</h2>
							<div className="space-y-4">
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">
										Logo
									</label>
									<div className="flex items-center space-x-4">
										{(logoPreview || settings.logo) && (
											<img
												src={logoPreview || settings.logo}
												alt="Business Logo"
												className="w-16 h-16 object-contain border rounded"
												onError={(e) => {
													// Hide image if it fails to load
													e.currentTarget.style.display = 'none';
												}}
											/>
										)}
										<input
											type="file"
											accept="image/*"
											onChange={handleLogoChange}
											className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
										/>
									</div>
									{settings.logo && !logoFile && (
										<p className="text-xs text-gray-500 mt-1">
											Current logo: {settings.logo}
										</p>
									)}
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">
										Primary Color
									</label>
									<div className="flex items-center space-x-2">
										<input
											type="color"
											value={settings.primaryColor}
											onChange={(e) => setSettings({...settings, primaryColor: e.target.value})}
											className="w-12 h-8 border border-gray-300 rounded"
										/>
										<input
											type="text"
											value={settings.primaryColor}
											onChange={(e) => setSettings({...settings, primaryColor: e.target.value})}
											className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
										/>
									</div>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">
										Secondary Color
									</label>
									<div className="flex items-center space-x-2">
										<input
											type="color"
											value={settings.secondaryColor}
											onChange={(e) => setSettings({...settings, secondaryColor: e.target.value})}
											className="w-12 h-8 border border-gray-300 rounded"
										/>
										<input
											type="text"
											value={settings.secondaryColor}
											onChange={(e) => setSettings({...settings, secondaryColor: e.target.value})}
											className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
										/>
									</div>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">
										Accent Color
									</label>
									<div className="flex items-center space-x-2">
										<input
											type="color"
											value={settings.accentColor}
											onChange={(e) => setSettings({...settings, accentColor: e.target.value})}
											className="w-12 h-8 border border-gray-300 rounded"
										/>
										<input
											type="text"
											value={settings.accentColor}
											onChange={(e) => setSettings({...settings, accentColor: e.target.value})}
											className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
										/>
									</div>
								</div>
							</div>
						</div>

						{/* Regional Settings */}
						<div className="bg-white p-6 rounded-lg border">
							<h2 className="text-lg font-semibold mb-4">Regional Settings</h2>
							<div className="space-y-4">
								<div className="grid grid-cols-2 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">
											Timezone
										</label>
										<select
											value={settings.timezone}
											onChange={(e) => setSettings({...settings, timezone: e.target.value})}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
										>
											<option value="UTC">UTC</option>
											<option value="America/New_York">Eastern Time</option>
											<option value="America/Chicago">Central Time</option>
											<option value="America/Denver">Mountain Time</option>
											<option value="America/Los_Angeles">Pacific Time</option>
											<option value="Europe/London">London</option>
											<option value="Europe/Paris">Paris</option>
											<option value="Asia/Tokyo">Tokyo</option>
										</select>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">
											Currency
										</label>
										<select
											value={settings.currency}
											onChange={(e) => setSettings({...settings, currency: e.target.value})}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
										>
											<option value="INR">INR (₹)</option>
											<option value="USD">USD ($)</option>
											<option value="EUR">EUR (€)</option>
											<option value="GBP">GBP (£)</option>
											<option value="CAD">CAD (C$)</option>
											<option value="AUD">AUD (A$)</option>
										</select>
									</div>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">
										Language
									</label>
									<select
										value={settings.language}
										onChange={(e) => setSettings({...settings, language: e.target.value})}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
									>
										<option value="en">English</option>
										<option value="es">Spanish</option>
										<option value="fr">French</option>
										<option value="de">German</option>
										<option value="it">Italian</option>
									</select>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">
										Tax Rate (%)
									</label>
									<input
										type="number"
										step="0.01"
										min="0"
										max="100"
										value={settings.taxRate}
										onChange={(e) => setSettings({...settings, taxRate: parseFloat(e.target.value) || 0})}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
									/>
								</div>
							</div>
						</div>

						{/* Display Settings */}
						<div className="bg-white p-6 rounded-lg border">
							<h2 className="text-lg font-semibold mb-4">Display Settings</h2>
							<div className="space-y-4">
								<div className="flex items-center justify-between">
									<div>
										<label className="text-sm font-medium text-gray-700">Show Tax on Receipts</label>
										<p className="text-xs text-gray-500">Display tax amount on customer receipts</p>
									</div>
									<label className="relative inline-flex items-center cursor-pointer">
										<input
											type="checkbox"
											checked={settings.showTax}
											onChange={(e) => setSettings({...settings, showTax: e.target.checked})}
											className="sr-only peer"
										/>
										<div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
									</label>
								</div>
								<div className="flex items-center justify-between">
									<div>
										<label className="text-sm font-medium text-gray-700">Show Prices</label>
										<p className="text-xs text-gray-500">Display product prices to customers</p>
									</div>
									<label className="relative inline-flex items-center cursor-pointer">
										<input
											type="checkbox"
											checked={settings.showPrices}
											onChange={(e) => setSettings({...settings, showPrices: e.target.checked})}
											className="sr-only peer"
										/>
										<div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
									</label>
								</div>
								<div className="flex items-center justify-between">
									<div>
										<label className="text-sm font-medium text-gray-700">Maintenance Mode</label>
										<p className="text-xs text-gray-500">Temporarily disable customer access</p>
									</div>
									<label className="relative inline-flex items-center cursor-pointer">
										<input
											type="checkbox"
											checked={settings.maintenanceMode}
											onChange={(e) => setSettings({...settings, maintenanceMode: e.target.checked})}
											className="sr-only peer"
										/>
										<div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
									</label>
								</div>
							</div>
						</div>
					</div>
				</div>
		</ProtectedRoute>
	);
}
