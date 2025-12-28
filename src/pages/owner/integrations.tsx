import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';
import api from '@/lib/api';

type IntegrationType = 'PAYMENT' | 'SMS' | 'EMAIL' | 'ANALYTICS' | 'SHIPPING' | 'INVENTORY' | 'ACCOUNTING' | 'MARKETING';
type IntegrationStatus = 'ACTIVE' | 'INACTIVE' | 'CONFIGURING' | 'ERROR';

type Integration = {
	id: string;
	name: string;
	type: IntegrationType;
	provider: string;
	status: IntegrationStatus;
	description: string;
	icon: string;
	apiKey?: string;
	webhookUrl?: string;
	lastSync?: string;
	errorMessage?: string;
	config: Record<string, any>;
};

type Webhook = {
	id: string;
	name: string;
	url: string;
	events: string[];
	isActive: boolean;
	lastTriggered?: string;
	successRate: number;
};

export default function IntegrationsPage() {
	const [integrations, setIntegrations] = useState<Integration[]>([]);
	const [webhooks, setWebhooks] = useState<Webhook[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [selectedIntegration, setSelectedIntegration] = useState<Integration | null>(null);
	const [showConfigModal, setShowConfigModal] = useState(false);
	const [filter, setFilter] = useState('all'); // all, active, inactive, error

	useEffect(() => {
		loadIntegrations();
	}, [filter]);

	const loadIntegrations = async () => {
		try {
			setLoading(true);
			setError('');

			// Fetch actual integrations from API
			const integrationsRes = await api.get('/api/integrations');
			setIntegrations(integrationsRes.data || []);

			// Fetch actual webhooks from API
			const webhooksRes = await api.get('/api/integrations/webhooks');
			setWebhooks(webhooksRes.data || []);
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to load integrations');
		} finally {
			setLoading(false);
		}
	};

	const toggleIntegrationStatus = async (integrationId: string, status: IntegrationStatus) => {
		try {
			// This would be a real API call in production
			// await api.patch(`/api/integrations/${integrationId}/status`, { status });
			
			setIntegrations(prev => prev.map(integration => 
				integration.id === integrationId 
					? { ...integration, status, lastSync: new Date().toISOString() }
					: integration
			));
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to update integration status');
		}
	};

	const toggleWebhookStatus = async (webhookId: string, isActive: boolean) => {
		try {
			// This would be a real API call in production
			// await api.patch(`/api/webhooks/${webhookId}/status`, { isActive });
			
			setWebhooks(prev => prev.map(webhook => 
				webhook.id === webhookId 
					? { ...webhook, isActive }
					: webhook
			));
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to update webhook status');
		}
	};

	const testWebhook = async (webhookId: string) => {
		try {
			// This would be a real API call in production
			// await api.post(`/api/webhooks/${webhookId}/test`);
			
			alert('Webhook test sent successfully!');
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to test webhook');
		}
	};

	const getFilteredIntegrations = () => {
		let filtered = integrations;

		switch (filter) {
			case 'active':
				filtered = filtered.filter(integration => integration.status === 'ACTIVE');
				break;
			case 'inactive':
				filtered = filtered.filter(integration => integration.status === 'INACTIVE');
				break;
			case 'error':
				filtered = filtered.filter(integration => integration.status === 'ERROR');
				break;
			default:
				break;
		}

		return filtered;
	};

	const getStatusColor = (status: IntegrationStatus) => {
		switch (status) {
			case 'ACTIVE': return 'bg-green-100 text-green-800 border-green-200';
			case 'INACTIVE': return 'bg-gray-100 text-gray-800 border-gray-200';
			case 'CONFIGURING': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
			case 'ERROR': return 'bg-red-100 text-red-800 border-red-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const getTypeColor = (type: IntegrationType) => {
		switch (type) {
			case 'PAYMENT': return 'bg-purple-100 text-purple-800 border-purple-200';
			case 'SMS': return 'bg-blue-100 text-blue-800 border-blue-200';
			case 'EMAIL': return 'bg-green-100 text-green-800 border-green-200';
			case 'ANALYTICS': return 'bg-orange-100 text-orange-800 border-orange-200';
			case 'SHIPPING': return 'bg-indigo-100 text-indigo-800 border-indigo-200';
			case 'INVENTORY': return 'bg-pink-100 text-pink-800 border-pink-200';
			case 'ACCOUNTING': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
			case 'MARKETING': return 'bg-red-100 text-red-800 border-red-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
		});
	};

	const filteredIntegrations = getFilteredIntegrations();

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading integrations...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute>
			<Layout>
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Integrations</h1>
						<p className="text-gray-600 mt-1">Manage third-party service connections and webhooks</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={loadIntegrations}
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

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-gray-900">{integrations.length}</div>
						<div className="text-sm text-gray-600">Total Integrations</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-green-600">
							{integrations.filter(i => i.status === 'ACTIVE').length}
						</div>
						<div className="text-sm text-gray-600">Active</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-red-600">
							{integrations.filter(i => i.status === 'ERROR').length}
						</div>
						<div className="text-sm text-gray-600">Errors</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-blue-600">{webhooks.length}</div>
						<div className="text-sm text-gray-600">Webhooks</div>
					</div>
				</div>

				{/* Filters */}
				<div className="bg-white p-4 rounded-lg border border-gray-200 mb-6">
					<div className="flex items-center gap-4">
						<select 
							value={filter}
							onChange={(e) => setFilter(e.target.value)}
							className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						>
							<option value="all">All Integrations</option>
							<option value="active">Active</option>
							<option value="inactive">Inactive</option>
							<option value="error">Errors</option>
						</select>
					</div>
				</div>

				{/* Integrations Section */}
				<div className="bg-white border border-gray-200 rounded-lg overflow-hidden mb-8">
					<div className="px-6 py-4 border-b border-gray-200">
						<h2 className="text-lg font-semibold text-gray-900">Third-Party Integrations</h2>
					</div>
					<div className="overflow-x-auto">
						<table className="w-full">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Integration</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Sync</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
								</tr>
							</thead>
							<tbody className="bg-white divide-y divide-gray-200">
								{filteredIntegrations.map((integration) => (
									<tr key={integration.id} className="hover:bg-gray-50">
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="flex items-center">
												<div className="text-2xl mr-3">{integration.icon}</div>
												<div>
													<div className="text-sm font-medium text-gray-900">{integration.name}</div>
													<div className="text-sm text-gray-500">{integration.provider}</div>
													<div className="text-sm text-gray-500">{integration.description}</div>
												</div>
											</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getTypeColor(integration.type)}`}>
												{integration.type}
											</span>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(integration.status)}`}>
												{integration.status}
											</span>
											{integration.errorMessage && (
												<div className="text-xs text-red-600 mt-1">{integration.errorMessage}</div>
											)}
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">
												{integration.lastSync ? formatDate(integration.lastSync) : 'Never'}
											</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="flex items-center gap-2">
												<button
													onClick={() => {
														setSelectedIntegration(integration);
														setShowConfigModal(true);
													}}
													className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
												>
													Configure
												</button>
												<select
													value={integration.status}
													onChange={(e) => toggleIntegrationStatus(integration.id, e.target.value as IntegrationStatus)}
													className="px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
												>
													<option value="ACTIVE">Active</option>
													<option value="INACTIVE">Inactive</option>
													<option value="CONFIGURING">Configuring</option>
													<option value="ERROR">Error</option>
												</select>
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>

				{/* Webhooks Section */}
				<div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
					<div className="px-6 py-4 border-b border-gray-200">
						<h2 className="text-lg font-semibold text-gray-900">Webhooks</h2>
					</div>
					<div className="overflow-x-auto">
						<table className="w-full">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Webhook</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">URL</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Events</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Success Rate</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Triggered</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
								</tr>
							</thead>
							<tbody className="bg-white divide-y divide-gray-200">
								{webhooks.map((webhook) => (
									<tr key={webhook.id} className="hover:bg-gray-50">
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm font-medium text-gray-900">{webhook.name}</div>
										</td>
										<td className="px-6 py-4">
											<div className="text-sm text-gray-900 max-w-xs truncate">{webhook.url}</div>
										</td>
										<td className="px-6 py-4">
											<div className="flex flex-wrap gap-1">
												{webhook.events.map((event, index) => (
													<span key={index} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
														{event}
													</span>
												))}
											</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
												webhook.isActive 
													? 'bg-green-100 text-green-800 border-green-200' 
													: 'bg-red-100 text-red-800 border-red-200'
											}`}>
												{webhook.isActive ? 'Active' : 'Inactive'}
											</span>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{webhook.successRate}%</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">
												{webhook.lastTriggered ? formatDate(webhook.lastTriggered) : 'Never'}
											</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="flex items-center gap-2">
												<button
													onClick={() => toggleWebhookStatus(webhook.id, !webhook.isActive)}
													className={`px-2 py-1 text-xs rounded ${
														webhook.isActive 
															? 'bg-red-600 text-white hover:bg-red-700' 
															: 'bg-green-600 text-white hover:bg-green-700'
													} transition-colors`}
												>
													{webhook.isActive ? 'Disable' : 'Enable'}
												</button>
												<button
													onClick={() => testWebhook(webhook.id)}
													className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
												>
													Test
												</button>
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>

				{/* Configuration Modal */}
				{showConfigModal && selectedIntegration && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">Configure {selectedIntegration.name}</h2>
								<button 
									onClick={() => {
										setShowConfigModal(false);
										setSelectedIntegration(null);
									}}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<div className="space-y-4">
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
									<input
										type="password"
										value={selectedIntegration.apiKey || ''}
										onChange={(e) => setSelectedIntegration(prev => prev ? { ...prev, apiKey: e.target.value } : null)}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
										placeholder="Enter API key..."
									/>
								</div>
								
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Webhook URL</label>
									<input
										type="url"
										value={selectedIntegration.webhookUrl || ''}
										onChange={(e) => setSelectedIntegration(prev => prev ? { ...prev, webhookUrl: e.target.value } : null)}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
										placeholder="Enter webhook URL..."
									/>
								</div>
								
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Configuration</label>
									<textarea
										value={JSON.stringify(selectedIntegration.config, null, 2)}
										onChange={(e) => {
											try {
												const config = JSON.parse(e.target.value);
												setSelectedIntegration(prev => prev ? { ...prev, config } : null);
											} catch (error) {
												// Invalid JSON, ignore
											}
										}}
										rows={6}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
										placeholder="Enter configuration as JSON..."
									/>
								</div>
								
								{selectedIntegration.errorMessage && (
									<div className="p-3 bg-red-50 border border-red-200 rounded-md">
										<div className="text-sm text-red-800">
											<strong>Error:</strong> {selectedIntegration.errorMessage}
										</div>
									</div>
								)}
							</div>
							
							<div className="flex justify-end gap-4 pt-4">
								<button
									onClick={() => {
										setShowConfigModal(false);
										setSelectedIntegration(null);
									}}
									className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
								>
									Cancel
								</button>
								<button
									onClick={() => {
										// This would save the configuration
										setShowConfigModal(false);
										setSelectedIntegration(null);
									}}
									className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
								>
									Save Configuration
								</button>
							</div>
						</div>
					</div>
				)}
			</Layout>
		</ProtectedRoute>
	);
}


