import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';

type ApiKey = {
	id: string;
	name: string;
	key: string;
	permissions: string;
	createdAt: string;
	lastUsed: string;
	expiresAt: string;
	isActive: boolean;
	usageCount: number;
	createdBy: string;
};

type Webhook = {
	id: string;
	name: string;
	url: string;
	events: string;
	secret: string;
	isActive: boolean;
	createdAt: string;
	lastTriggered: string;
	successCount: number;
	failureCount: number;
};

type ApiEndpoint = {
	path: string;
	method: string;
	description: string;
	parameters: string[];
	response: string;
	rateLimit: string;
	authentication: string;
};

export default function ApiManagementPage() {
	const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
	const [webhooks, setWebhooks] = useState<Webhook[]>([]);
	const [showCreateKey, setShowCreateKey] = useState(false);
	const [showCreateWebhook, setShowCreateWebhook] = useState(false);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [success, setSuccess] = useState('');

	const apiEndpoints: ApiEndpoint[] = [
		{
			path: '/api/businesses',
			method: 'GET',
			description: 'Get all businesses',
			parameters: ['page', 'limit', 'status'],
			response: 'Business[]',
			rateLimit: '100/hour',
			authentication: 'API Key'
		},
		{
			path: '/api/businesses/{id}',
			method: 'GET',
			description: 'Get business by ID',
			parameters: ['id'],
			response: 'Business',
			rateLimit: '1000/hour',
			authentication: 'API Key'
		},
		{
			path: '/api/orders',
			method: 'GET',
			description: 'Get orders for business',
			parameters: ['businessId', 'status', 'dateFrom', 'dateTo'],
			response: 'Order[]',
			rateLimit: '500/hour',
			authentication: 'API Key'
		},
		{
			path: '/api/orders',
			method: 'POST',
			description: 'Create new order',
			parameters: ['businessId', 'items', 'customerInfo'],
			response: 'Order',
			rateLimit: '100/hour',
			authentication: 'API Key'
		},
		{
			path: '/api/products',
			method: 'GET',
			description: 'Get products for business',
			parameters: ['businessId', 'categoryId', 'status'],
			response: 'Product[]',
			rateLimit: '1000/hour',
			authentication: 'API Key'
		},
		{
			path: '/api/analytics/revenue',
			method: 'GET',
			description: 'Get revenue analytics',
			parameters: ['businessId', 'period', 'groupBy'],
			response: 'AnalyticsData',
			rateLimit: '100/hour',
			authentication: 'API Key'
		}
	];

	useEffect(() => {
		loadApiData();
	}, []);

	const loadApiData = async () => {
		try {
			setLoading(true);
			setError('');
			
			// Load API keys
			const keysResponse = await api.get('/api/owner/api/keys');
			setApiKeys(keysResponse.data);
			
			// Load webhooks
			const webhooksResponse = await api.get('/api/owner/api/webhooks');
			setWebhooks(webhooksResponse.data);
		} catch (error: any) {
			console.error('Error loading API data:', error);
			// Use sample data if API fails
			setApiKeys([
				{
					id: 'key_1',
					name: 'Production API Key',
					key: 'fc_live_sk_test_1234567890abcdef',
					permissions: 'read,write,analytics',
					createdAt: '2024-01-01T00:00:00Z',
					lastUsed: '2024-01-15T10:30:00Z',
					expiresAt: '2025-01-01T00:00:00Z',
					isActive: true,
					usageCount: 15420,
					createdBy: 'Platform Owner'
				},
				{
					id: 'key_2',
					name: 'Development API Key',
					key: 'fc_test_sk_test_abcdef1234567890',
					permissions: 'read',
					createdAt: '2024-01-10T00:00:00Z',
					lastUsed: '2024-01-14T15:45:00Z',
					expiresAt: '2024-12-31T00:00:00Z',
					isActive: true,
					usageCount: 2340,
					createdBy: 'Platform Owner'
				}
			]);
			
			setWebhooks([
				{
					id: 'webhook_1',
					name: 'Order Notifications',
					url: 'https://example.com/webhooks/orders',
					events: 'order.created,order.updated',
					secret: 'whsec_1234567890abcdef',
					isActive: true,
					createdAt: '2024-01-01T00:00:00Z',
					lastTriggered: '2024-01-15T09:15:00Z',
					successCount: 1250,
					failureCount: 3
				},
				{
					id: 'webhook_2',
					name: 'Payment Webhook',
					url: 'https://example.com/webhooks/payments',
					events: 'payment.succeeded,payment.failed',
					secret: 'whsec_abcdef1234567890',
					isActive: true,
					createdAt: '2024-01-05T00:00:00Z',
					lastTriggered: '2024-01-15T08:30:00Z',
					successCount: 890,
					failureCount: 1
				}
			]);
		} finally {
			setLoading(false);
		}
	};

	const createApiKey = async (keyData: { name: string; permissions: string[]; expiresAt: string }) => {
		try {
			const response = await api.post('/api/owner/api/keys', {
				name: keyData.name,
				permissions: keyData.permissions.join(','),
				expiresAt: keyData.expiresAt
			});
			
			// Reload API keys to get the updated list
			await loadApiData();
			setShowCreateKey(false);
			setSuccess('API key created successfully!');
		} catch (error: any) {
			setError(error?.response?.data?.message || 'Failed to create API key');
		}
	};

	const createWebhook = async (webhookData: { name: string; url: string; events: string[] }) => {
		try {
			const response = await api.post('/api/owner/api/webhooks', {
				name: webhookData.name,
				url: webhookData.url,
				events: webhookData.events.join(','),
				secret: `whsec_${Math.random().toString(36).substring(2, 15)}`
			});
			
			// Reload webhooks to get the updated list
			await loadApiData();
			setShowCreateWebhook(false);
			setSuccess('Webhook created successfully!');
		} catch (error: any) {
			setError(error?.response?.data?.message || 'Failed to create webhook');
		}
	};

	const revokeApiKey = async (keyId: string) => {
		if (!confirm('Are you sure you want to revoke this API key?')) return;
		
		try {
			await api.delete(`/api/owner/api/keys/${keyId}`);
			// Reload API keys to get the updated list
			await loadApiData();
			setSuccess('API key revoked successfully!');
		} catch (error: any) {
			setError(error?.response?.data?.message || 'Failed to revoke API key');
		}
	};

	const toggleWebhookStatus = async (webhookId: string, newStatus: 'ACTIVE' | 'INACTIVE') => {
		try {
			await api.patch(`/api/owner/api/webhooks/${webhookId}/status`, { isActive: newStatus === 'ACTIVE' });
			// Reload webhooks to get the updated list
			await loadApiData();
			setSuccess(`Webhook ${newStatus.toLowerCase()} successfully!`);
		} catch (error: any) {
			setError(error?.response?.data?.message || 'Failed to update webhook status');
		}
	};

	const getStatusColor = (isActive: boolean) => {
		return isActive ? 'bg-green-100 text-green-800 border-green-200' : 'bg-gray-100 text-gray-800 border-gray-200';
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

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading API management...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute>
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">API Management</h1>
						<p className="text-gray-600 mt-1">Manage API keys, webhooks, and developer tools</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={() => setShowCreateWebhook(true)}
							className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
						>
							🔗 Add Webhook
						</button>
						<button 
							onClick={() => setShowCreateKey(true)}
							className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
						>
							🔑 Create API Key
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
					{/* API Keys */}
					<div className="bg-white border border-gray-200 rounded-lg p-6">
						<h2 className="text-xl font-semibold text-gray-900 mb-4">API Keys</h2>
						<div className="space-y-4">
							{apiKeys.map(key => (
								<div key={key.id} className="border border-gray-200 rounded-lg p-4">
									<div className="flex items-center justify-between mb-2">
										<h3 className="font-medium text-gray-900">{key.name}</h3>
										<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(key.isActive)}`}>
											{key.isActive ? 'ACTIVE' : 'INACTIVE'}
										</span>
									</div>
									
									<div className="space-y-2 mb-3">
										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-600">API Key:</span>
											<code className="text-xs bg-gray-100 px-2 py-1 rounded">{key.key}</code>
										</div>
										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-600">Permissions:</span>
											<span className="text-sm text-gray-900">{key.permissions}</span>
										</div>
										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-600">Usage Count:</span>
											<span className="text-sm text-gray-900">{key.usageCount.toLocaleString()}</span>
										</div>
										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-600">Last Used:</span>
											<span className="text-sm text-gray-900">{key.lastUsed ? formatDate(key.lastUsed) : 'Never'}</span>
										</div>
										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-600">Expires:</span>
											<span className="text-sm text-gray-900">{formatDate(key.expiresAt)}</span>
										</div>
									</div>
									
									<div className="flex items-center gap-2">
										<button
											onClick={() => revokeApiKey(key.id)}
											className="px-3 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
										>
											Revoke
										</button>
										<button className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors">
											Copy Key
										</button>
									</div>
								</div>
							))}
						</div>
					</div>

					{/* Webhooks */}
					<div className="bg-white border border-gray-200 rounded-lg p-6">
						<h2 className="text-xl font-semibold text-gray-900 mb-4">Webhooks</h2>
						<div className="space-y-4">
							{webhooks.map(webhook => (
								<div key={webhook.id} className="border border-gray-200 rounded-lg p-4">
									<div className="flex items-center justify-between mb-2">
										<h3 className="font-medium text-gray-900">{webhook.name}</h3>
										<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(webhook.isActive)}`}>
											{webhook.isActive ? 'ACTIVE' : 'INACTIVE'}
										</span>
									</div>
									
									<div className="space-y-2 mb-3">
										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-600">URL:</span>
											<code className="text-xs bg-gray-100 px-2 py-1 rounded max-w-xs truncate">{webhook.url}</code>
										</div>
										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-600">Events:</span>
											<span className="text-sm text-gray-900">{webhook.events}</span>
										</div>
										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-600">Success Rate:</span>
											<span className="text-sm text-gray-900">
												{webhook.successCount + webhook.failureCount > 0 
													? `${Math.round((webhook.successCount / (webhook.successCount + webhook.failureCount)) * 100)}%`
													: '0%'
												}
											</span>
										</div>
										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-600">Last Triggered:</span>
											<span className="text-sm text-gray-900">{webhook.lastTriggered ? formatDate(webhook.lastTriggered) : 'Never'}</span>
										</div>
									</div>
									
									<div className="flex items-center gap-2">
										<button
											onClick={() => toggleWebhookStatus(webhook.id, webhook.isActive ? 'INACTIVE' : 'ACTIVE')}
											className={`px-3 py-1 text-xs rounded transition-colors ${
												webhook.isActive 
													? 'bg-yellow-600 text-white hover:bg-yellow-700'
													: 'bg-green-600 text-white hover:bg-green-700'
											}`}
										>
											{webhook.isActive ? 'Disable' : 'Enable'}
										</button>
										<button className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors">
											Test
										</button>
									</div>
								</div>
							))}
						</div>
					</div>
				</div>

				{/* API Documentation */}
				<div className="mt-8 bg-white border border-gray-200 rounded-lg p-6">
					<h2 className="text-xl font-semibold text-gray-900 mb-4">API Documentation</h2>
					<div className="overflow-x-auto">
						<table className="min-w-full divide-y divide-gray-200">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Endpoint</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Method</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rate Limit</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Auth</th>
								</tr>
							</thead>
							<tbody className="bg-white divide-y divide-gray-200">
								{apiEndpoints.map((endpoint, index) => (
									<tr key={index} className="hover:bg-gray-50">
										<td className="px-6 py-4 whitespace-nowrap">
											<code className="text-sm bg-gray-100 px-2 py-1 rounded">{endpoint.path}</code>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
												endpoint.method === 'GET' ? 'bg-green-100 text-green-800' :
												endpoint.method === 'POST' ? 'bg-blue-100 text-blue-800' :
												endpoint.method === 'PUT' ? 'bg-yellow-100 text-yellow-800' :
												'bg-red-100 text-red-800'
											}`}>
												{endpoint.method}
											</span>
										</td>
										<td className="px-6 py-4">
											<div className="text-sm text-gray-900">{endpoint.description}</div>
											<div className="text-sm text-gray-500">Params: {endpoint.parameters.join(', ')}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{endpoint.rateLimit}</td>
										<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{endpoint.authentication}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>

				{/* Create API Key Modal */}
				{showCreateKey && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-md">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">🔑 Create API Key</h2>
								<button 
									onClick={() => setShowCreateKey(false)}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<form onSubmit={(e) => {
								e.preventDefault();
								const formData = new FormData(e.currentTarget);
								createApiKey({
									name: formData.get('name') as string,
									permissions: (formData.get('permissions') as string).split(',').map(p => p.trim()),
									expiresAt: formData.get('expiresAt') as string
								});
							}} className="space-y-4">
								
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Key Name *
									</label>
									<input
										type="text"
										name="name"
										required
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
										placeholder="e.g., Production API Key"
									/>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Permissions *
									</label>
									<select 
										name="permissions" 
										required 
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
									>
										<option value="read">Read Only</option>
										<option value="read,write">Read & Write</option>
										<option value="read,write,analytics">Full Access</option>
									</select>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Expires At *
									</label>
									<input
										type="date"
										name="expiresAt"
										required
										min={new Date().toISOString().split('T')[0]}
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
									/>
								</div>

								<div className="flex justify-end space-x-3 pt-4">
									<button
										type="button"
										onClick={() => setShowCreateKey(false)}
										className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
									>
										✅ Create API Key
									</button>
								</div>
							</form>
						</div>
					</div>
				)}

				{/* Create Webhook Modal */}
				{showCreateWebhook && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-md">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">🔗 Create Webhook</h2>
								<button 
									onClick={() => setShowCreateWebhook(false)}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<form onSubmit={(e) => {
								e.preventDefault();
								const formData = new FormData(e.currentTarget);
								createWebhook({
									name: formData.get('name') as string,
									url: formData.get('url') as string,
									events: (formData.get('events') as string).split(',').map(e => e.trim())
								});
							}} className="space-y-4">
								
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Webhook Name *
									</label>
									<input
										type="text"
										name="name"
										required
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
										placeholder="e.g., Order Notifications"
									/>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Webhook URL *
									</label>
									<input
										type="url"
										name="url"
										required
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
										placeholder="https://example.com/webhook"
									/>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Events *
									</label>
									<select 
										name="events" 
										required 
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
									>
										<option value="order.created,order.updated">Order Events</option>
										<option value="payment.succeeded,payment.failed">Payment Events</option>
										<option value="business.created,business.updated">Business Events</option>
										<option value="order.created,order.updated,payment.succeeded,payment.failed">All Events</option>
									</select>
								</div>

								<div className="flex justify-end space-x-3 pt-4">
									<button
										type="button"
										onClick={() => setShowCreateWebhook(false)}
										className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
									>
										✅ Create Webhook
									</button>
								</div>
							</form>
						</div>
					</div>
				)}
		</ProtectedRoute>
	);
}
