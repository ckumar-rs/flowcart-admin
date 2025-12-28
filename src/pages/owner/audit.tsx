import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';
import api from '@/lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';

type AuditAction = 'LOGIN' | 'LOGOUT' | 'CREATE' | 'UPDATE' | 'DELETE' | 'EXPORT' | 'IMPORT' | 'PAYMENT' | 'REFUND' | 'STATUS_CHANGE';
type AuditSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

type AuditLog = {
	logId: string;
	timestamp: string;
	userId: string;
	userName: string;
	userEmail: string;
	businessId?: string;
	businessName?: string;
	action: AuditAction;
	severity: AuditSeverity;
	resource: string;
	resourceId?: string;
	description: string;
	ipAddress: string;
	userAgent: string;
	metadata?: Record<string, any>;
};

type AuditStats = {
	totalLogs: number;
	criticalLogs: number;
	highSeverityLogs: number;
	mediumSeverityLogs: number;
	lowSeverityLogs: number;
	uniqueUsers: number;
	uniqueBusinesses: number;
};

export default function AuditPage() {
	const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
	const [stats, setStats] = useState<AuditStats | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [filter, setFilter] = useState('all'); // all, critical, high, medium, low
	const [actionFilter, setActionFilter] = useState('all');
	const [businessFilter, setBusinessFilter] = useState('all');
	const [dateRange, setDateRange] = useState('7'); // days
	const [searchTerm, setSearchTerm] = useState('');
	const { format } = useCurrencyFormatter();

	useEffect(() => {
		loadAuditLogs();
	}, [filter, actionFilter, businessFilter, dateRange]);

	const loadAuditLogs = async () => {
		try {
			setLoading(true);
			setError('');

			// Mock data for now - would be real API calls in production
			const mockAuditLogs: AuditLog[] = [
				{
					logId: 'AUDIT-001',
					timestamp: '2024-01-15T14:30:00Z',
					userId: 'user1',
					userName: 'John Smith',
					userEmail: 'john@pizzapalace.com',
					businessId: '1',
					businessName: 'Pizza Palace',
					action: 'PAYMENT',
					severity: 'HIGH',
					resource: 'Order',
					resourceId: 'ORD-001',
					description: `Payment processed for order ORD-001 - ${format(10462.50)}`,
					ipAddress: '192.168.1.100',
					userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
					metadata: { amount: 125.50, paymentMethod: 'CREDIT_CARD' }
				},
				{
					logId: 'AUDIT-002',
					timestamp: '2024-01-15T14:25:00Z',
					userId: 'admin1',
					userName: 'Admin User',
					userEmail: 'admin@flowcart.com',
					action: 'UPDATE',
					severity: 'MEDIUM',
					resource: 'Business',
					resourceId: '1',
					description: 'Updated business settings for Pizza Palace',
					ipAddress: '10.0.0.1',
					userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
					metadata: { changes: ['commission_rate', 'subscription_plan'] }
				},
				{
					logId: 'AUDIT-003',
					timestamp: '2024-01-15T14:20:00Z',
					userId: 'user2',
					userName: 'Sarah Johnson',
					userEmail: 'sarah@burgerhouse.com',
					businessId: '2',
					businessName: 'Burger House',
					action: 'CREATE',
					severity: 'LOW',
					resource: 'Product',
					resourceId: 'PROD-045',
					description: 'Created new product: Deluxe Burger Combo',
					ipAddress: '192.168.1.101',
					userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15',
					metadata: { productName: 'Deluxe Burger Combo', price: 15.99 }
				},
				{
					logId: 'AUDIT-004',
					timestamp: '2024-01-15T14:15:00Z',
					userId: 'user3',
					userName: 'Mike Davis',
					userEmail: 'mike@sushiexpress.com',
					businessId: '3',
					businessName: 'Sushi Express',
					action: 'REFUND',
					severity: 'HIGH',
					resource: 'Order',
					resourceId: 'ORD-002',
					description: `Refund processed for order ORD-002 - ${format(7499.17)}`,
					ipAddress: '192.168.1.102',
					userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
					metadata: { amount: 89.99, reason: 'Customer request' }
				},
				{
					logId: 'AUDIT-005',
					timestamp: '2024-01-15T14:10:00Z',
					userId: 'admin1',
					userName: 'Admin User',
					userEmail: 'admin@flowcart.com',
					action: 'EXPORT',
					severity: 'MEDIUM',
					resource: 'Analytics',
					description: 'Exported business analytics report for Q4 2023',
					ipAddress: '10.0.0.1',
					userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
					metadata: { reportType: 'Q4_ANALYTICS', format: 'PDF' }
				},
				{
					logId: 'AUDIT-006',
					timestamp: '2024-01-15T14:05:00Z',
					userId: 'user4',
					userName: 'Lisa Wilson',
					userEmail: 'lisa@coffeecorner.com',
					businessId: '4',
					businessName: 'Coffee Corner',
					action: 'STATUS_CHANGE',
					severity: 'LOW',
					resource: 'Order',
					resourceId: 'ORD-003',
					description: 'Order status changed from PENDING to IN_PROGRESS',
					ipAddress: '192.168.1.103',
					userAgent: 'Mozilla/5.0 (iPad; CPU OS 15_0 like Mac OS X) AppleWebKit/605.1.15',
					metadata: { oldStatus: 'PENDING', newStatus: 'IN_PROGRESS' }
				},
				{
					logId: 'AUDIT-007',
					timestamp: '2024-01-15T14:00:00Z',
					userId: 'unknown',
					userName: 'Unknown User',
					userEmail: 'unknown@unknown.com',
					action: 'LOGIN',
					severity: 'CRITICAL',
					resource: 'Authentication',
					description: 'Failed login attempt with invalid credentials',
					ipAddress: '203.0.113.1',
					userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
					metadata: { reason: 'Invalid credentials', attempts: 5 }
				},
				{
					logId: 'AUDIT-008',
					timestamp: '2024-01-15T13:55:00Z',
					userId: 'user5',
					userName: 'David Brown',
					userEmail: 'david@tacotime.com',
					businessId: '5',
					businessName: 'Taco Time',
					action: 'DELETE',
					severity: 'HIGH',
					resource: 'Product',
					resourceId: 'PROD-023',
					description: 'Deleted product: Seasonal Taco Special',
					ipAddress: '192.168.1.104',
					userAgent: 'Mozilla/5.0 (Android 12; Mobile; rv:91.0) Gecko/91.0',
					metadata: { productName: 'Seasonal Taco Special', reason: 'End of season' }
				},
			];

			const mockStats: AuditStats = {
				totalLogs: 2847,
				criticalLogs: 12,
				highSeverityLogs: 156,
				mediumSeverityLogs: 423,
				lowSeverityLogs: 2256,
				uniqueUsers: 89,
				uniqueBusinesses: 45,
			};

			setAuditLogs(mockAuditLogs);
			setStats(mockStats);
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to load audit logs');
		} finally {
			setLoading(false);
		}
	};

	const getFilteredLogs = () => {
		let filtered = auditLogs;

		// Severity filter
		if (filter !== 'all') {
			filtered = filtered.filter(log => log.severity === filter.toUpperCase());
		}

		// Action filter
		if (actionFilter !== 'all') {
			filtered = filtered.filter(log => log.action === actionFilter.toUpperCase());
		}

		// Business filter
		if (businessFilter !== 'all') {
			filtered = filtered.filter(log => log.businessId === businessFilter);
		}

		// Search filter
		if (searchTerm) {
			const term = searchTerm.toLowerCase();
			filtered = filtered.filter(log => 
				log.description.toLowerCase().includes(term) ||
				log.userName.toLowerCase().includes(term) ||
				log.userEmail.toLowerCase().includes(term) ||
				log.businessName?.toLowerCase().includes(term) ||
				log.resource.toLowerCase().includes(term)
			);
		}

		return filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
	};

	const getSeverityColor = (severity: AuditSeverity) => {
		switch (severity) {
			case 'CRITICAL': return 'bg-red-100 text-red-800 border-red-200';
			case 'HIGH': return 'bg-orange-100 text-orange-800 border-orange-200';
			case 'MEDIUM': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
			case 'LOW': return 'bg-green-100 text-green-800 border-green-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const getActionColor = (action: AuditAction) => {
		switch (action) {
			case 'LOGIN': return 'bg-blue-100 text-blue-800 border-blue-200';
			case 'LOGOUT': return 'bg-gray-100 text-gray-800 border-gray-200';
			case 'CREATE': return 'bg-green-100 text-green-800 border-green-200';
			case 'UPDATE': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
			case 'DELETE': return 'bg-red-100 text-red-800 border-red-200';
			case 'PAYMENT': return 'bg-purple-100 text-purple-800 border-purple-200';
			case 'REFUND': return 'bg-orange-100 text-orange-800 border-orange-200';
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
			second: '2-digit',
		});
	};

	const exportAuditLogs = async () => {
		try {
			// This would be a real API call in production
			// await api.post('/api/audit/export', { filters: { filter, actionFilter, businessFilter, dateRange } });
			
			alert('Audit logs exported successfully!');
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to export audit logs');
		}
	};

	const filteredLogs = getFilteredLogs();

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading audit logs...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute>
			<Layout>
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Audit Logs</h1>
						<p className="text-gray-600 mt-1">System activity monitoring and security audit trail</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={exportAuditLogs}
							className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
						>
							📊 Export Logs
						</button>
						<button 
							onClick={loadAuditLogs}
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
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-4 mb-6">
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-gray-900">{stats?.totalLogs}</div>
						<div className="text-sm text-gray-600">Total Logs</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-red-600">{stats?.criticalLogs}</div>
						<div className="text-sm text-gray-600">Critical</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-orange-600">{stats?.highSeverityLogs}</div>
						<div className="text-sm text-gray-600">High</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-yellow-600">{stats?.mediumSeverityLogs}</div>
						<div className="text-sm text-gray-600">Medium</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-green-600">{stats?.lowSeverityLogs}</div>
						<div className="text-sm text-gray-600">Low</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-blue-600">{stats?.uniqueUsers}</div>
						<div className="text-sm text-gray-600">Users</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-purple-600">{stats?.uniqueBusinesses}</div>
						<div className="text-sm text-gray-600">Businesses</div>
					</div>
				</div>

				{/* Filters */}
				<div className="bg-white p-4 rounded-lg border border-gray-200 mb-6">
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
							<input
								type="text"
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								placeholder="Search logs..."
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
							/>
						</div>

						<div>
							<label className="block text-sm font-medium text-gray-700 mb-1">Severity</label>
							<select 
								value={filter}
								onChange={(e) => setFilter(e.target.value)}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
							>
								<option value="all">All Severities</option>
								<option value="critical">Critical</option>
								<option value="high">High</option>
								<option value="medium">Medium</option>
								<option value="low">Low</option>
							</select>
						</div>

						<div>
							<label className="block text-sm font-medium text-gray-700 mb-1">Action</label>
							<select 
								value={actionFilter}
								onChange={(e) => setActionFilter(e.target.value)}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
							>
								<option value="all">All Actions</option>
								<option value="login">Login</option>
								<option value="logout">Logout</option>
								<option value="create">Create</option>
								<option value="update">Update</option>
								<option value="delete">Delete</option>
								<option value="payment">Payment</option>
								<option value="refund">Refund</option>
								<option value="export">Export</option>
							</select>
						</div>

						<div>
							<label className="block text-sm font-medium text-gray-700 mb-1">Business</label>
							<select 
								value={businessFilter}
								onChange={(e) => setBusinessFilter(e.target.value)}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
							>
								<option value="all">All Businesses</option>
								<option value="1">Pizza Palace</option>
								<option value="2">Burger House</option>
								<option value="3">Sushi Express</option>
								<option value="4">Coffee Corner</option>
								<option value="5">Taco Time</option>
							</select>
						</div>

						<div>
							<label className="block text-sm font-medium text-gray-700 mb-1">Date Range</label>
							<select 
								value={dateRange}
								onChange={(e) => setDateRange(e.target.value)}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
							>
								<option value="1">Last 24 hours</option>
								<option value="7">Last 7 days</option>
								<option value="30">Last 30 days</option>
								<option value="90">Last 90 days</option>
							</select>
						</div>

						<div className="flex items-end">
							<button
								onClick={() => {
									setFilter('all');
									setActionFilter('all');
									setBusinessFilter('all');
									setDateRange('7');
									setSearchTerm('');
								}}
								className="w-full px-3 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
							>
								Clear Filters
							</button>
						</div>
					</div>
				</div>

				{/* Audit Logs Table */}
				<div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
					<div className="overflow-x-auto">
						<table className="w-full">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Business</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Severity</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Resource</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">IP Address</th>
								</tr>
							</thead>
							<tbody className="bg-white divide-y divide-gray-200">
								{filteredLogs.map((log) => (
									<tr key={log.logId} className="hover:bg-gray-50">
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{formatDate(log.timestamp)}</div>
											<div className="text-sm text-gray-500">#{log.logId}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm font-medium text-gray-900">{log.userName}</div>
											<div className="text-sm text-gray-500">{log.userEmail}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{log.businessName || 'N/A'}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getActionColor(log.action)}`}>
												{log.action}
											</span>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getSeverityColor(log.severity)}`}>
												{log.severity}
											</span>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{log.resource}</div>
											{log.resourceId && (
												<div className="text-sm text-gray-500">ID: {log.resourceId}</div>
											)}
										</td>
										<td className="px-6 py-4">
											<div className="text-sm text-gray-900 max-w-xs truncate">{log.description}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{log.ipAddress}</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>

				{filteredLogs.length === 0 && (
					<div className="text-center py-12">
						<div className="text-6xl mb-4">📋</div>
						<h3 className="text-xl font-semibold text-gray-900 mb-2">No audit logs found</h3>
						<p className="text-gray-600">No logs match the current filters</p>
					</div>
				)}

				{/* Pagination Info */}
				{filteredLogs.length > 0 && (
					<div className="mt-4 text-center text-sm text-gray-600">
						Showing {filteredLogs.length} of {stats?.totalLogs} audit logs
					</div>
				)}
			</Layout>
		</ProtectedRoute>
	);
}


