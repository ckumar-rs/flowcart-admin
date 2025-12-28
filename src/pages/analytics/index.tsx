import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessContext } from '@/lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';
import signalRService from '@/lib/signalr';


type AnalyticsData = {
	revenue: {
		today: number;
		week: number;
		month: number;
		year: number;
	};
	orders: {
		today: number;
		week: number;
		month: number;
		pending: number;
		completed: number;
		cancelled: number;
	};
	customers: {
		total: number;
		newThisMonth: number;
		repeat: number;
	};
	products: {
		total: number;
		popular: Array<{
			name: string;
			sales: number;
			revenue: number;
		}>;
	};
	trends: {
		daily: Array<{
			date: string;
			orders: number;
			revenue: number;
		}>;
		hourly: Array<{
			hour: number;
			orders: number;
		}>;
	};
};

type PowerBIReport = {
	id: string;
	name: string;
	description: string;
	embedUrl: string;
	reportId: string;
	workspaceId: string;
	isActive: boolean;
	lastRefresh: string;
};

export default function AnalyticsPage() {
	const [data, setData] = useState<AnalyticsData | null>(null);
	const [powerBIReports, setPowerBIReports] = useState<PowerBIReport[]>([]);
	const [selectedReport, setSelectedReport] = useState<PowerBIReport | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const { format } = useCurrencyFormatter();
	const [timeRange, setTimeRange] = useState('week'); // day, week, month, year
	const [showPowerBI, setShowPowerBI] = useState(false);
	const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);

	useEffect(() => {
		loadAnalytics();
		loadPowerBIReports();
		setupRealtimeConnection();
		
		return () => {
			// Cleanup SignalR connection when component unmounts
			const context = getCurrentBusinessContext();
			if (context?.businessId) {
				signalRService.leaveBusinessGroup(context.businessId);
			}
		};
	}, []);

	useEffect(() => {
		loadAnalytics();
	}, [timeRange]);

	const setupRealtimeConnection = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) return;

		try {
			// Join business group for real-time updates
			await signalRService.joinBusinessGroup(context.businessId);

			// Set up real-time event handlers for analytics
			signalRService.onNewOrder((newOrder: any) => {
				console.log('Real-time: New order for analytics', newOrder);
				// Update analytics data in real-time
				updateAnalyticsOnNewOrder(newOrder);
			});

			signalRService.onOrderStatusUpdate((orderId: string, status: string) => {
				console.log('Real-time: Order status update for analytics', orderId, status);
				// Update analytics data when order status changes
				updateAnalyticsOnStatusChange(status);
			});

			signalRService.onConnectionChange((connected: boolean) => {
				setIsRealtimeConnected(connected);
				if (connected) {
					console.log('Real-time: Connected to SignalR for analytics');
				} else {
					console.log('Real-time: Disconnected from SignalR for analytics');
				}
			});

		} catch (error) {
			console.error('Failed to setup real-time connection for analytics:', error);
		}
	};

	const updateAnalyticsOnNewOrder = (newOrder: any) => {
		setData(prev => {
			if (!prev) return prev;
			
			return {
				...prev,
				orders: {
					...prev.orders,
					today: prev.orders.today + 1,
					week: prev.orders.week + 1,
					month: prev.orders.month + 1,
					pending: prev.orders.pending + 1
				},
				revenue: {
					...prev.revenue,
					today: prev.revenue.today + newOrder.totalAmount,
					week: prev.revenue.week + newOrder.totalAmount,
					month: prev.revenue.month + newOrder.totalAmount,
					year: prev.revenue.year + newOrder.totalAmount
				}
			};
		});
	};

	const updateAnalyticsOnStatusChange = (status: string) => {
		setData(prev => {
			if (!prev) return prev;
			
			let updates = { ...prev };
			
			if (status === 'COMPLETED') {
				updates.orders = {
					...updates.orders,
					completed: updates.orders.completed + 1,
					pending: Math.max(0, updates.orders.pending - 1)
				};
			} else if (status === 'CANCELLED') {
				updates.orders = {
					...updates.orders,
					cancelled: updates.orders.cancelled + 1,
					pending: Math.max(0, updates.orders.pending - 1)
				};
			}
			
			return updates;
		});
	};

	const loadAnalytics = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) { 
			setError('No business context available'); 
			setLoading(false); 
			return; 
		}
		
		try {
			setLoading(true);
			setError('');
			
			// Real API call to backend for analytics
			const response = await api.get(`/api/analytics/business/${context.businessId}/time-range?timeRange=${timeRange}`);
			
			// Transform backend data to frontend format
			const backendData = response.data;
			const transformedData: AnalyticsData = {
				revenue: {
					today: Number(backendData.revenue?.today || 0),
					week: Number(backendData.revenue?.week || 0),
					month: Number(backendData.revenue?.month || 0),
					year: Number(backendData.revenue?.year || 0)
				},
				orders: {
					today: Number(backendData.orders?.today || 0),
					week: Number(backendData.orders?.week || 0),
					month: Number(backendData.orders?.month || 0),
					pending: Number(backendData.orders?.pending || 0),
					completed: Number(backendData.orders?.completed || 0),
					cancelled: Number(backendData.orders?.cancelled || 0)
				},
				customers: {
					total: Number(backendData.customers?.total || 0),
					newThisMonth: Number(backendData.customers?.newThisMonth || 0),
					repeat: Number(backendData.customers?.repeat || 0)
				},
				products: {
					total: Number(backendData.products?.total || 0),
					popular: (backendData.products?.popular || []).map((p: any) => ({
						name: p.name || p.productName || '',
						sales: Number(p.sales || p.orderCount || 0),
						revenue: Number(p.revenue || p.totalRevenue || 0)
					}))
				},
				trends: {
					daily: (backendData.trends?.daily || []).map((d: any) => ({
						date: d.date || new Date().toISOString(),
						orders: Number(d.orders || 0),
						revenue: Number(d.revenue || 0)
					})),
					hourly: (backendData.trends?.hourly || []).map((h: any) => ({
						hour: Number(h.hour || 0),
						orders: Number(h.orders || 0)
					}))
				}
			};
			
			console.log('Backend analytics data:', backendData);
			console.log('Transformed analytics data:', transformedData);
			
			setData(transformedData);
		} catch (e: any) {
			console.error('Failed to load analytics:', e);
			setError('Failed to load analytics data');
		} finally {
			setLoading(false);
		}
	};



	const loadPowerBIReports = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) return;
		
		try {
			// Real API call to backend for Power BI reports
			const response = await api.get(`/api/analytics/business/${context.businessId}/powerbi-reports`);
			setPowerBIReports(response.data as PowerBIReport[]);
		} catch (e: any) {
			console.error('Failed to load Power BI reports:', e);
			setError('Failed to load Power BI reports');
		}
	};



	const refreshPowerBIReport = async (reportId: string) => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) return;
		
		try {
			// Real API call to backend to refresh Power BI report
			await api.post(`/api/analytics/business/${context.businessId}/powerbi-reports/${reportId}/refresh`);
			
			setPowerBIReports(prev => prev.map(report => 
				report.id === reportId 
					? { ...report, lastRefresh: new Date().toISOString() }
					: report
			));
			
			alert('Power BI report refresh initiated!');
		} catch (e: any) {
			setError('Failed to refresh Power BI report');
		}
	};

	// Using the currency formatter from the hook instead of hardcoded USD

	const formatNumber = (num: number) => {
		return new Intl.NumberFormat('en-US').format(num);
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

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading analytics...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute>
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Analytics & Reports</h1>
						<p className="text-gray-600 mt-1">Business intelligence and performance insights</p>
					</div>
					<div className="flex items-center gap-4">
						{/* Real-time Connection Status */}
						<div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
							isRealtimeConnected 
								? 'bg-green-100 text-green-800 border border-green-200' 
								: 'bg-red-100 text-red-800 border border-red-200'
						}`}>
							<div className={`w-2 h-2 rounded-full ${isRealtimeConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
							<span>{isRealtimeConnected ? 'Live' : 'Offline'}</span>
						</div>
						
						<select 
							value={timeRange}
							onChange={(e) => setTimeRange(e.target.value)}
							className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						>
							<option value="day">Today</option>
							<option value="week">This Week</option>
							<option value="month">This Month</option>
							<option value="year">This Year</option>
						</select>
						<button 
							onClick={() => setShowPowerBI(true)}
							className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
						>
							📊 Power BI Reports
						</button>
						<button 
							onClick={loadAnalytics}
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

				{/* Key Metrics */}
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
					<div className="bg-white p-6 rounded-lg border border-gray-200">
						<div className="flex items-center justify-between">
							<div>
								<p className="text-sm font-medium text-gray-600">Revenue</p>
								<p className="text-2xl font-bold text-gray-900">{format(data?.revenue?.[timeRange as keyof typeof data.revenue] || 0)}</p>
								<p className="text-sm text-green-600">+12.5% from last period</p>
							</div>
							<div className="text-3xl">💰</div>
						</div>
					</div>

					<div className="bg-white p-6 rounded-lg border border-gray-200">
						<div className="flex items-center justify-between">
							<div>
								<p className="text-sm font-medium text-gray-600">Orders</p>
								<p className="text-2xl font-bold text-gray-900">{formatNumber(data?.orders?.[timeRange as keyof typeof data.orders] || 0)}</p>
								<p className="text-sm text-green-600">+8.3% from last period</p>
							</div>
							<div className="text-3xl">📦</div>
						</div>
					</div>

					<div className="bg-white p-6 rounded-lg border border-gray-200">
						<div className="flex items-center justify-between">
							<div>
								<p className="text-sm font-medium text-gray-600">Customers</p>
								<p className="text-2xl font-bold text-gray-900">{formatNumber(data?.customers?.total || 0)}</p>
								<p className="text-sm text-green-600">+{data?.customers?.newThisMonth || 0} new this month</p>
							</div>
							<div className="text-3xl">👥</div>
						</div>
					</div>

					<div className="bg-white p-6 rounded-lg border border-gray-200">
						<div className="flex items-center justify-between">
							<div>
								<p className="text-sm font-medium text-gray-600">Products</p>
								<p className="text-2xl font-bold text-gray-900">{formatNumber(data?.products?.total || 0)}</p>
								<p className="text-sm text-blue-600">Active inventory</p>
							</div>
							<div className="text-3xl">🏷️</div>
						</div>
					</div>
				</div>

				{/* Order Status Breakdown */}
				<div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
					<div className="bg-white p-6 rounded-lg border border-gray-200">
						<h3 className="text-lg font-semibold text-gray-900 mb-4">Order Status</h3>
						<div className="space-y-4">
							<div className="flex items-center justify-between">
								<div className="flex items-center">
									<div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
									<span className="text-sm text-gray-600">Completed</span>
								</div>
								<span className="text-sm font-medium text-gray-900">{formatNumber(data?.orders?.completed || 0)}</span>
							</div>
							<div className="flex items-center justify-between">
								<div className="flex items-center">
									<div className="w-3 h-3 bg-yellow-500 rounded-full mr-3"></div>
									<span className="text-sm text-gray-600">Pending</span>
								</div>
								<span className="text-sm font-medium text-gray-900">{formatNumber(data?.orders?.pending || 0)}</span>
							</div>
							<div className="flex items-center justify-between">
								<div className="flex items-center">
									<div className="w-3 h-3 bg-red-500 rounded-full mr-3"></div>
									<span className="text-sm text-gray-600">Cancelled</span>
								</div>
								<span className="text-sm font-medium text-gray-900">{formatNumber(data?.orders?.cancelled || 0)}</span>
							</div>
						</div>
					</div>

					<div className="bg-white p-6 rounded-lg border border-gray-200">
						<h3 className="text-lg font-semibold text-gray-900 mb-4">Top Products</h3>
						<div className="space-y-3">
							{data?.products?.popular?.slice(0, 5).map((product, index) => (
								<div key={index} className="flex items-center justify-between">
									<div className="flex items-center">
										<div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-3">
											<span className="text-xs font-medium text-blue-600">#{index + 1}</span>
										</div>
										<span className="text-sm text-gray-600 truncate max-w-32">{product.name}</span>
									</div>
									<span className="text-sm font-medium text-gray-900">{format(product.revenue)}</span>
								</div>
							))}
						</div>
					</div>

					<div className="bg-white p-6 rounded-lg border border-gray-200">
						<h3 className="text-lg font-semibold text-gray-900 mb-4">Customer Insights</h3>
						<div className="space-y-4">
							<div className="flex items-center justify-between">
								<span className="text-sm text-gray-600">Total Customers</span>
								<span className="text-sm font-medium text-gray-900">{formatNumber(data?.customers?.total || 0)}</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-sm text-gray-600">New This Month</span>
								<span className="text-sm font-medium text-gray-900">{formatNumber(data?.customers?.newThisMonth || 0)}</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-sm text-gray-600">Repeat Customers</span>
								<span className="text-sm font-medium text-gray-900">{formatNumber(data?.customers?.repeat || 0)}</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-sm text-gray-600">Retention Rate</span>
								<span className="text-sm font-medium text-gray-900">
									{data?.customers?.total ? Math.round((data.customers.repeat / data.customers.total) * 100) : 0}%
								</span>
							</div>
						</div>
					</div>
				</div>

				{/* Daily Trends Chart */}
				<div className="bg-white p-6 rounded-lg border border-gray-200 mb-8">
					<h3 className="text-lg font-semibold text-gray-900 mb-4">Daily Revenue Trends</h3>
					<div className="overflow-x-auto">
						<table className="w-full">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
									<th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Orders</th>
									<th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
									<th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Avg Order Value</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-gray-200">
								{data?.trends?.daily?.map((day, index) => (
									<tr key={index} className="hover:bg-gray-50">
										<td className="px-4 py-2 text-sm text-gray-900">{new Date(day.date).toLocaleDateString()}</td>
										<td className="px-4 py-2 text-sm text-gray-900">{formatNumber(day.orders)}</td>
										<td className="px-4 py-2 text-sm font-medium text-gray-900">{format(day.revenue)}</td>
										<td className="px-4 py-2 text-sm text-gray-900">{format(day.revenue / day.orders)}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>

				{/* Power BI Reports Modal */}
				{showPowerBI && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-6xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-6">
								<h2 className="text-2xl font-semibold">Power BI Reports</h2>
								<button 
									onClick={() => setShowPowerBI(false)}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>

							{/* Reports Grid */}
							<div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
								{powerBIReports.map((report) => (
									<div key={report.id} className="border border-gray-200 rounded-lg p-4">
										<div className="flex items-center justify-between mb-3">
											<h3 className="text-lg font-semibold text-gray-900">{report.name}</h3>
											<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
												report.isActive 
													? 'bg-green-100 text-green-800 border-green-200' 
													: 'bg-gray-100 text-gray-800 border-gray-200'
											}`}>
												{report.isActive ? 'Active' : 'Inactive'}
											</span>
										</div>
										<p className="text-sm text-gray-600 mb-3">{report.description}</p>
										<div className="text-xs text-gray-500 mb-3">
											Last refresh: {formatDate(report.lastRefresh)}
										</div>
										<div className="flex items-center gap-2">
											<button
												onClick={() => {
													setSelectedReport(report);
													// In production, this would embed the Power BI report
													alert(`Opening Power BI report: ${report.name}`);
												}}
												className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
											>
												Open Report
											</button>
											<button
												onClick={() => refreshPowerBIReport(report.id)}
												className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
											>
												Refresh
											</button>
										</div>
									</div>
								))}
							</div>

							{/* Power BI Embed Area */}
							{selectedReport && (
								<div className="border border-gray-200 rounded-lg p-4">
									<div className="flex items-center justify-between mb-4">
										<h3 className="text-lg font-semibold">{selectedReport.name}</h3>
										<button
											onClick={() => setSelectedReport(null)}
											className="text-gray-500 hover:text-gray-700"
										>
											Close
										</button>
									</div>
									<div className="bg-gray-100 rounded-lg p-8 text-center">
										<div className="text-6xl mb-4">📊</div>
										<h4 className="text-lg font-medium text-gray-900 mb-2">Power BI Report</h4>
										<p className="text-gray-600 mb-4">
											{selectedReport.description}
										</p>
										<div className="text-sm text-gray-500">
											Report ID: {selectedReport.reportId} | Workspace: {selectedReport.workspaceId}
										</div>
										<div className="mt-4 p-4 bg-white rounded border">
											<p className="text-sm text-gray-600">
												<strong>Note:</strong> In production, this area would embed the actual Power BI report using the Power BI JavaScript SDK.
											</p>
											<p className="text-sm text-gray-600 mt-2">
												Embed URL: {selectedReport.embedUrl}
											</p>
										</div>
									</div>
								</div>
							)}

							<div className="flex justify-end gap-4 pt-4 border-t border-gray-200">
								<button
									onClick={() => setShowPowerBI(false)}
									className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
								>
									Close
								</button>
								<button
									onClick={() => {
										// This would open Power BI service in production
										alert('Opening Power BI service...');
									}}
									className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
								>
									Open Power BI Service
								</button>
							</div>
						</div>
					</div>
				)}
		</ProtectedRoute>
	);
}
