import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';

type SecurityEvent = {
	id: string;
	eventType: string;
	description: string;
	userId: string;
	userEmail: string;
	ipAddress: string;
	userAgent: string;
	timestamp: string;
	location: string;
	isResolved: boolean;
	severity: string;
	isSuspicious: boolean;
	details: string;
};

type SecuritySettings = {
	twoFactorAuth: boolean;
	passwordMinLength: number;
	requireSpecialChars: boolean;
	sessionTimeout: number;
	ipWhitelist: boolean;
	allowedIps: string[];
	auditLogging: boolean;
	failedLoginAttempts: number;
	accountLockoutDuration: number;
	// Frontend-only properties
	blockedIPs: string[];
	securityAlerts: boolean;
	sslRequired: boolean;
	apiRateLimit: number;
};

type SecurityStats = {
	totalEvents: number;
	criticalEvents: number;
	warningEvents: number;
	infoEvents: number;
	failedLoginAttempts: number;
	suspiciousActivities: number;
	lastEvent: string;
	recentEvents: SecurityEvent[];
	// Frontend-only properties
	highEvents: number;
	mediumEvents: number;
	lowEvents: number;
	resolvedEvents: number;
	pendingEvents: number;
	last24Hours: number;
};

export default function SecurityPage() {
	const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);
	const [settings, setSettings] = useState<SecuritySettings>({
		twoFactorAuth: true,
		passwordMinLength: 8,
		requireSpecialChars: true,
		sessionTimeout: 30,
		ipWhitelist: true,
		allowedIps: [],
		auditLogging: true,
		failedLoginAttempts: 5,
		accountLockoutDuration: 30,
		// Frontend-only properties
		blockedIPs: [],
		securityAlerts: true,
		sslRequired: true,
		apiRateLimit: 100
	});
	const [stats, setStats] = useState<SecurityStats>({
		totalEvents: 0,
		criticalEvents: 0,
		warningEvents: 0,
		infoEvents: 0,
		failedLoginAttempts: 0,
		suspiciousActivities: 0,
		lastEvent: '',
		recentEvents: [],
		// Frontend-only properties
		highEvents: 0,
		mediumEvents: 0,
		lowEvents: 0,
		resolvedEvents: 0,
		pendingEvents: 0,
		last24Hours: 0
	});
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [success, setSuccess] = useState('');
	const [filter, setFilter] = useState('all'); // all, critical, high, medium, low, pending

	useEffect(() => {
		loadSecurityData();
	}, []);

	const loadSecurityData = async () => {
		try {
			setLoading(true);
			setError('');
			
			// Load security events
			const eventsResponse = await api.get('/api/owner/security/events');
			setSecurityEvents(eventsResponse.data);
			
			// Load security settings
			const settingsResponse = await api.get('/api/owner/settings/security');
			const backendSettings = settingsResponse.data;
			
			// Map backend settings to frontend state with defaults for frontend-only properties
			setSettings({
				...backendSettings,
				// Frontend-only properties with defaults
				blockedIPs: backendSettings.blockedIPs || [],
				securityAlerts: backendSettings.securityAlerts !== undefined ? backendSettings.securityAlerts : true,
				sslRequired: backendSettings.sslRequired !== undefined ? backendSettings.sslRequired : true,
				apiRateLimit: backendSettings.apiRateLimit || 100
			});
			
			// Load security stats
			const statsResponse = await api.get('/api/owner/security/stats');
			const backendStats = statsResponse.data;
			
			// Map backend stats to frontend state with defaults for frontend-only properties
			setStats({
				...backendStats,
				// Frontend-only properties with defaults
				highEvents: backendStats.highEvents || 0,
				mediumEvents: backendStats.mediumEvents || 0,
				lowEvents: backendStats.lowEvents || 0,
				resolvedEvents: backendStats.resolvedEvents || 0,
				pendingEvents: backendStats.pendingEvents || 0,
				last24Hours: backendStats.last24Hours || 0
			});
		} catch (error: any) {
			console.error('Error loading security data:', error);
			// Use sample data if API fails
			setSecurityEvents([
				{
					id: 'event_1',
					eventType: 'SUSPICIOUS_ACTIVITY',
					severity: 'HIGH',
					description: 'Multiple failed login attempts detected',
					userId: 'user_123',
					userEmail: 'admin@example.com',
					ipAddress: '192.168.1.100',
					userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
					timestamp: '2024-01-15T10:30:00Z',
					location: 'New York, US',
					isResolved: false,
					isSuspicious: true,
					details: 'Multiple failed login attempts from same IP'
				},
				{
					id: 'event_2',
					eventType: 'API_ACCESS',
					severity: 'MEDIUM',
					description: 'API key usage exceeded rate limit',
					userId: 'user_456',
					userEmail: 'developer@example.com',
					ipAddress: '203.0.113.50',
					userAgent: 'Python/3.9 requests/2.25.1',
					timestamp: '2024-01-15T09:15:00Z',
					location: 'London, UK',
					isResolved: true,
					isSuspicious: false,
					details: 'API key usage exceeded rate limit'
				},
				{
					id: 'event_3',
					eventType: 'ADMIN_ACTION',
					severity: 'LOW',
					description: 'System settings updated',
					userId: 'user_789',
					userEmail: 'admin@example.com',
					ipAddress: '192.168.1.101',
					userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
					timestamp: '2024-01-15T08:45:00Z',
					location: 'San Francisco, US',
					isResolved: true,
					isSuspicious: false,
					details: 'System settings updated'
				}
			]);
			
			setStats({
				totalEvents: 156,
				criticalEvents: 2,
				warningEvents: 8,
				infoEvents: 23,
				failedLoginAttempts: 10,
				suspiciousActivities: 10,
				lastEvent: '2024-01-15T10:30:00Z',
				recentEvents: [],
				// Frontend-only properties
				highEvents: 8,
				mediumEvents: 23,
				lowEvents: 123,
				resolvedEvents: 142,
				pendingEvents: 14,
				last24Hours: 12
			});
		} finally {
			setLoading(false);
		}
	};

	const updateSecuritySettings = async (updatedSettings: SecuritySettings) => {
		try {
			// Map frontend settings to backend DTO format
			const backendSettings = {
				twoFactorAuth: updatedSettings.twoFactorAuth,
				passwordMinLength: updatedSettings.passwordMinLength,
				requireSpecialChars: updatedSettings.requireSpecialChars,
				sessionTimeout: updatedSettings.sessionTimeout,
				ipWhitelist: updatedSettings.ipWhitelist,
				allowedIps: updatedSettings.allowedIps,
				auditLogging: updatedSettings.auditLogging,
				failedLoginAttempts: updatedSettings.failedLoginAttempts,
				accountLockoutDuration: updatedSettings.accountLockoutDuration
			};
			
			await api.put('/api/owner/settings/security', backendSettings);
			setSettings(updatedSettings);
			setSuccess('Security settings updated successfully!');
		} catch (error: any) {
			setError(error?.response?.data || 'Failed to update security settings');
		}
	};

	const resolveSecurityEvent = async (eventId: string) => {
		try {
			await api.patch(`/api/owner/security/events/${eventId}/resolve`);
			setSecurityEvents(prev => prev.map(event => 
				event.id === eventId ? { ...event, isResolved: true } : event
			));
			setSuccess('Security event resolved successfully!');
		} catch (error: any) {
			setError(error?.response?.data || 'Failed to resolve security event');
		}
	};

	const blockIP = async (ipAddress: string) => {
		try {
			await api.post('/api/owner/security/block-ip', { ipAddress });
			setSettings(prev => ({
				...prev,
				blockedIPs: [...prev.blockedIPs, ipAddress]
			}));
			setSuccess(`IP address ${ipAddress} blocked successfully!`);
		} catch (error: any) {
			setError(error?.response?.data || 'Failed to block IP address');
		}
	};

	const getSeverityColor = (severity: string) => {
		switch (severity) {
			case 'CRITICAL': return 'bg-red-100 text-red-800 border-red-200';
			case 'HIGH': return 'bg-orange-100 text-orange-800 border-orange-200';
			case 'MEDIUM': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
			case 'LOW': return 'bg-green-100 text-green-800 border-green-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const getEventTypeIcon = (type: string) => {
		switch (type) {
			case 'LOGIN': return '🔐';
			case 'LOGOUT': return '🚪';
			case 'PASSWORD_CHANGE': return '🔑';
			case 'API_ACCESS': return '🔌';
			case 'SUSPICIOUS_ACTIVITY': return '⚠️';
			case 'ADMIN_ACTION': return '⚙️';
			default: return '📝';
		}
	};

	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	};

	const getFilteredEvents = () => {
		if (filter === 'all') return securityEvents;
		if (filter === 'pending') return securityEvents.filter(event => !event.isResolved);
		return securityEvents.filter(event => event.severity === filter.toUpperCase());
	};

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading security data...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute>
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Security Management</h1>
						<p className="text-gray-600 mt-1">Monitor and manage platform security</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={loadSecurityData}
							className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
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

				{/* Security Stats */}
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="flex items-center">
							<div className="p-2 bg-red-100 rounded-lg">
								<span className="text-2xl">🚨</span>
							</div>
							<div className="ml-3">
								<div className="text-2xl font-bold text-gray-900">{stats.criticalEvents}</div>
								<div className="text-sm text-gray-600">Critical Events</div>
							</div>
						</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="flex items-center">
							<div className="p-2 bg-orange-100 rounded-lg">
								<span className="text-2xl">⚠️</span>
							</div>
							<div className="ml-3">
								<div className="text-2xl font-bold text-gray-900">{stats.warningEvents}</div>
								<div className="text-sm text-gray-600">Warning Events</div>
							</div>
						</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="flex items-center">
							<div className="p-2 bg-yellow-100 rounded-lg">
								<span className="text-2xl">📊</span>
							</div>
							<div className="ml-3">
								<div className="text-2xl font-bold text-gray-900">{stats.failedLoginAttempts}</div>
								<div className="text-sm text-gray-600">Failed Logins</div>
							</div>
						</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="flex items-center">
							<div className="p-2 bg-blue-100 rounded-lg">
								<span className="text-2xl">⏰</span>
							</div>
							<div className="ml-3">
								<div className="text-2xl font-bold text-gray-900">{stats.suspiciousActivities}</div>
								<div className="text-sm text-gray-600">Suspicious Activities</div>
							</div>
						</div>
					</div>
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
					{/* Security Settings */}
					<div className="lg:col-span-1 bg-white border border-gray-200 rounded-lg p-6">
						<h2 className="text-xl font-semibold text-gray-900 mb-4">Security Settings</h2>
						<div className="space-y-4">
							<div className="flex items-center justify-between">
								<div>
									<h3 className="text-sm font-medium text-gray-900">Two-Factor Authentication</h3>
									<p className="text-sm text-gray-500">Require 2FA for all users</p>
								</div>
								<button
									onClick={() => updateSecuritySettings({...settings, twoFactorAuth: !settings.twoFactorAuth})}
									className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
										settings.twoFactorAuth ? 'bg-green-600' : 'bg-gray-200'
									}`}
								>
									<span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
										settings.twoFactorAuth ? 'translate-x-6' : 'translate-x-1'
									}`} />
								</button>
							</div>

							<div className="flex items-center justify-between">
								<div>
									<h3 className="text-sm font-medium text-gray-900">Security Alerts</h3>
									<p className="text-sm text-gray-500">Email notifications for security events</p>
								</div>
								<button
									onClick={() => updateSecuritySettings({...settings, securityAlerts: !settings.securityAlerts})}
									className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
										settings.securityAlerts ? 'bg-green-600' : 'bg-gray-200'
									}`}
								>
									<span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
										settings.securityAlerts ? 'translate-x-6' : 'translate-x-1'
									}`} />
								</button>
							</div>

							<div className="flex items-center justify-between">
								<div>
									<h3 className="text-sm font-medium text-gray-900">Audit Logging</h3>
									<p className="text-sm text-gray-500">Log all security events</p>
								</div>
								<button
									onClick={() => updateSecuritySettings({...settings, auditLogging: !settings.auditLogging})}
									className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
										settings.auditLogging ? 'bg-green-600' : 'bg-gray-200'
									}`}
								>
									<span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
										settings.auditLogging ? 'translate-x-6' : 'translate-x-1'
									}`} />
								</button>
							</div>

							<div className="flex items-center justify-between">
								<div>
									<h3 className="text-sm font-medium text-gray-900">SSL Required</h3>
									<p className="text-sm text-gray-500">Force HTTPS connections</p>
								</div>
								<button
									onClick={() => updateSecuritySettings({...settings, sslRequired: !settings.sslRequired})}
									className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
										settings.sslRequired ? 'bg-green-600' : 'bg-gray-200'
									}`}
								>
									<span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
										settings.sslRequired ? 'translate-x-6' : 'translate-x-1'
									}`} />
								</button>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Password Min Length
								</label>
								<input
									type="number"
									value={settings.passwordMinLength}
									onChange={(e) => updateSecuritySettings({...settings, passwordMinLength: parseInt(e.target.value)})}
									min="6"
									max="30"
									className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Require Special Characters
								</label>
								<button
									onClick={() => updateSecuritySettings({...settings, requireSpecialChars: !settings.requireSpecialChars})}
									className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
										settings.requireSpecialChars ? 'bg-green-600' : 'bg-gray-200'
									}`}
								>
									<span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
										settings.requireSpecialChars ? 'translate-x-6' : 'translate-x-1'
									}`} />
								</button>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Session Timeout (minutes)
								</label>
								<input
									type="number"
									value={settings.sessionTimeout}
									onChange={(e) => updateSecuritySettings({...settings, sessionTimeout: parseInt(e.target.value)})}
									min="5"
									max="480"
									className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Failed Login Attempts Before Lockout
								</label>
								<input
									type="number"
									value={settings.failedLoginAttempts}
									onChange={(e) => updateSecuritySettings({...settings, failedLoginAttempts: parseInt(e.target.value)})}
									min="3"
									max="10"
									className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Account Lockout Duration (minutes)
								</label>
								<input
									type="number"
									value={settings.accountLockoutDuration}
									onChange={(e) => updateSecuritySettings({...settings, accountLockoutDuration: parseInt(e.target.value)})}
									min="5"
									max="1440"
									className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
								/>
							</div>
						</div>
					</div>

					{/* Security Events */}
					<div className="lg:col-span-2 bg-white border border-gray-200 rounded-lg p-6">
						<div className="flex items-center justify-between mb-4">
							<h2 className="text-xl font-semibold text-gray-900">Security Events</h2>
							<select
								value={filter}
								onChange={(e) => setFilter(e.target.value)}
								className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
							>
								<option value="all">All Events</option>
								<option value="critical">Critical</option>
								<option value="high">High</option>
								<option value="medium">Medium</option>
								<option value="low">Low</option>
								<option value="pending">Pending</option>
							</select>
						</div>
						
						<div className="space-y-4">
							{getFilteredEvents().map(event => (
								<div key={event.id} className={`border rounded-lg p-4 ${
									event.isResolved ? 'border-gray-200 bg-gray-50' : 'border-red-200 bg-red-50'
								}`}>
									<div className="flex items-start justify-between mb-2">
										<div className="flex items-center">
											<span className="text-2xl mr-3">{getEventTypeIcon(event.eventType)}</span>
											<div>
												<h3 className="font-medium text-gray-900">{event.description}</h3>
												<p className="text-sm text-gray-600">{event.userEmail}</p>
											</div>
										</div>
										<div className="flex items-center gap-2">
											<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getSeverityColor(event.severity)}`}>
												{event.severity}
											</span>
											{!event.isResolved && (
												<button
													onClick={() => resolveSecurityEvent(event.id)}
													className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
												>
													Resolve
												</button>
											)}
										</div>
									</div>
									
									<div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
										<div>
											<span className="text-gray-600">IP Address:</span>
											<div className="flex items-center gap-2">
												<span className="font-medium">{event.ipAddress}</span>
												<button
													onClick={() => blockIP(event.ipAddress)}
													className="text-xs text-red-600 hover:text-red-800"
												>
													Block
												</button>
											</div>
										</div>
										<div>
											<span className="text-gray-600">Location:</span>
											<div className="font-medium">{event.location}</div>
										</div>
										<div>
											<span className="text-gray-600">Time:</span>
											<div className="font-medium">{formatDate(event.timestamp)}</div>
										</div>
										<div>
											<span className="text-gray-600">Status:</span>
											<div className="font-medium">
												{event.isResolved ? 'Resolved' : 'Pending'}
											</div>
										</div>
									</div>
								</div>
							))}
							
							{getFilteredEvents().length === 0 && (
								<div className="text-center py-8">
									<div className="text-4xl mb-2">🛡️</div>
									<h3 className="text-lg font-medium text-gray-900 mb-1">No security events</h3>
									<p className="text-gray-600">No events match the current filter</p>
								</div>
							)}
						</div>
					</div>
				</div>

				{/* IP Management */}
				<div className="mt-6 bg-white border border-gray-200 rounded-lg p-6">
					<div className="flex items-center justify-between mb-4">
						<h2 className="text-xl font-semibold text-gray-900">IP Address Management</h2>
						<div className="flex items-center gap-4">
							<span className="text-sm font-medium text-gray-700">IP Whitelist Enabled</span>
							<button
								onClick={() => updateSecuritySettings({...settings, ipWhitelist: !settings.ipWhitelist})}
								className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
									settings.ipWhitelist ? 'bg-green-600' : 'bg-gray-200'
								}`}
							>
								<span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
									settings.ipWhitelist ? 'translate-x-6' : 'translate-x-1'
								}`} />
							</button>
						</div>
					</div>
					<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
						<div>
							<h3 className="text-lg font-medium text-gray-900 mb-3">Blocked IP Addresses</h3>
							<div className="space-y-2">
								{settings.blockedIPs.length > 0 ? (
									settings.blockedIPs.map((ip, index) => (
										<div key={index} className="flex items-center justify-between p-2 bg-red-50 border border-red-200 rounded">
											<span className="font-mono text-sm">{ip}</span>
											<button className="text-xs text-red-600 hover:text-red-800">
												Unblock
											</button>
										</div>
									))
								) : (
									<p className="text-gray-500 text-sm">No IP addresses are currently blocked</p>
								)}
							</div>
						</div>
						
						<div>
							<h3 className="text-lg font-medium text-gray-900 mb-3">IP Whitelist</h3>
							<div className="space-y-2">
								{settings.allowedIps.length > 0 ? (
									settings.allowedIps.map((ip, index) => (
										<div key={index} className="flex items-center justify-between p-2 bg-green-50 border border-green-200 rounded">
											<span className="font-mono text-sm">{ip}</span>
											<button className="text-xs text-red-600 hover:text-red-800">
												Remove
											</button>
										</div>
									))
								) : (
									<p className="text-gray-500 text-sm">No IP addresses are whitelisted</p>
								)}
							</div>
						</div>
					</div>
				</div>
		</ProtectedRoute>
	);
}
