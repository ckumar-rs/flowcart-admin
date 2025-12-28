import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';

type GlobalStats = {
	totalBusinesses: number;
	activeBusinesses: number;
	totalOrders: number;
	totalRevenue: number;
	averageOrderValue: number;
	totalCustomers: number;
	platformRevenue: number;
	subscriptionRevenue: number;
	commissionRevenue: number;
};

type BusinessPerformance = {
	businessId: string;
	businessName: string;
	orderCount: number;
	revenue: number;
	customerCount: number;
	subscriptionStatus: string;
	lastOrderDate: string;
};

type RevenueData = {
	date: string;
	revenue: number;
	orders: number;
};

type RevenueBreakdown = {
	period: string;
	amount: number;
	color: string;
};

type TopBusinesses = {
	businessId: string;
	businessName: string;
	revenue: number;
	orderCount: number;
	customerCount: number;
};

export default function GlobalAnalyticsPage() {
	const [stats, setStats] = useState<GlobalStats | null>(null);
	const [businessPerformance, setBusinessPerformance] = useState<BusinessPerformance[]>([]);
	const [revenueData, setRevenueData] = useState<RevenueBreakdown[]>([]);
	const [topBusinesses, setTopBusinesses] = useState<TopBusinesses[]>([]);
	const [loading, setLoading] = useState(true);
	const { format } = useCurrencyFormatter();
	const [error, setError] = useState('');
	const [timeRange, setTimeRange] = useState('30'); // days

	useEffect(() => {
		loadGlobalAnalytics();
	}, [timeRange]);

	const loadGlobalAnalytics = async () => {
		try {
			setLoading(true);
			setError('');

			// Real API call to get global analytics
			const response = await api.get('/api/platform-owner/analytics/global', {
				params: {
					startDate: new Date(Date.now() - parseInt(timeRange) * 24 * 60 * 60 * 1000).toISOString(),
					endDate: new Date().toISOString()
				}
			});
			const apiData = response.data;
			
			// Transform API data to match our types
			const transformedStats: GlobalStats = {
				totalBusinesses: apiData.businessMetrics?.totalBusinesses || 0,
				activeBusinesses: apiData.activeBusinesses || 0,
				totalOrders: apiData.totalOrders || 0,
				totalRevenue: apiData.totalRevenue || 0,
				averageOrderValue: apiData.businessMetrics?.avgOrderValue || 0,
				totalCustomers: apiData.businessMetrics?.totalCustomers || 0,
				platformRevenue: apiData.platformRevenue || 0,
				subscriptionRevenue: apiData.revenueBreakdown?.subscriptionRevenue || 0,
				commissionRevenue: apiData.revenueBreakdown?.commissionRevenue || 0,
			};

			// Transform business performance data
			const transformedBusinessPerformance: BusinessPerformance[] = apiData.recentBusinessPerformance?.map((business: any) => ({
				businessId: business.businessId,
				businessName: business.businessName,
				orders: business.orders,
				revenue: business.revenue,
				customers: business.customers,
				subscription: business.subscription,
				lastOrder: business.lastOrder
			})) || [];

			// Transform revenue data
			const transformedRevenueData: RevenueBreakdown[] = [
				{
					period: 'Subscription Revenue',
					amount: apiData.revenueBreakdown?.subscriptionRevenue || 0,
					color: 'blue'
				},
				{
					period: 'Commission Revenue',
					amount: apiData.revenueBreakdown?.commissionRevenue || 0,
					color: 'green'
				}
			];

			// Transform top businesses data
			const transformedTopBusinesses: TopBusinesses[] = apiData.topPerformingBusinesses?.map((business: any) => ({
				businessId: business.businessId,
				businessName: business.businessName,
				revenue: business.revenue,
				orderCount: business.orders,
				customerCount: business.customers,
				avgOrder: business.avgOrder
			})) || [];

			setStats(transformedStats);
			setBusinessPerformance(transformedBusinessPerformance);
			setRevenueData(transformedRevenueData);
			setTopBusinesses(transformedTopBusinesses);
		} catch (e: any) {
			console.error('Error loading global analytics:', e);
			setError('Failed to load analytics');
		} finally {
			setLoading(false);
		}
	};

	// Using the currency formatter from the hook instead of hardcoded USD

	const formatNumber = (num: number) => {
		return new Intl.NumberFormat('en-US').format(num);
	};

	const getGrowthRate = (current: number, previous: number) => {
		if (previous === 0) return 100;
		return ((current - previous) / previous) * 100;
	};

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading global analytics...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute>
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Global Analytics</h1>
						<p className="text-gray-600 mt-1">Platform-wide performance insights</p>
					</div>
					<div className="flex items-center gap-4">
						<select 
							value={timeRange}
							onChange={(e) => setTimeRange(e.target.value)}
							className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						>
							<option value="7">Last 7 days</option>
							<option value="30">Last 30 days</option>
							<option value="90">Last 90 days</option>
							<option value="365">Last year</option>
						</select>
						<button 
							onClick={loadGlobalAnalytics}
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
								<p className="text-sm font-medium text-gray-600">Total Revenue</p>
								<p className="text-2xl font-bold text-gray-900">{format(stats?.totalRevenue || 0)}</p>
								<p className="text-sm text-green-600">+12.5% from last month</p>
							</div>
							<div className="text-3xl">💰</div>
						</div>
					</div>

					<div className="bg-white p-6 rounded-lg border border-gray-200">
						<div className="flex items-center justify-between">
							<div>
								<p className="text-sm font-medium text-gray-600">Platform Revenue</p>
								<p className="text-2xl font-bold text-gray-900">{format(stats?.platformRevenue || 0)}</p>
								<p className="text-sm text-green-600">+8.3% from last month</p>
							</div>
							<div className="text-3xl">📈</div>
						</div>
					</div>

					<div className="bg-white p-6 rounded-lg border border-gray-200">
						<div className="flex items-center justify-between">
							<div>
								<p className="text-sm font-medium text-gray-600">Active Businesses</p>
								<p className="text-2xl font-bold text-gray-900">{formatNumber(stats?.activeBusinesses || 0)}</p>
								<p className="text-sm text-green-600">+5.2% from last month</p>
							</div>
							<div className="text-3xl">🏢</div>
						</div>
					</div>

					<div className="bg-white p-6 rounded-lg border border-gray-200">
						<div className="flex items-center justify-between">
							<div>
								<p className="text-sm font-medium text-gray-600">Total Orders</p>
								<p className="text-2xl font-bold text-gray-900">{formatNumber(stats?.totalOrders || 0)}</p>
								<p className="text-sm text-green-600">+15.7% from last month</p>
							</div>
							<div className="text-3xl">📦</div>
						</div>
					</div>
				</div>

				{/* Revenue Breakdown */}
				<div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
					<div className="bg-white p-6 rounded-lg border border-gray-200">
						<h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Breakdown</h3>
						<div className="space-y-4">
							<div className="flex items-center justify-between">
								<div className="flex items-center">
									<div className="w-3 h-3 bg-blue-500 rounded-full mr-3"></div>
									<span className="text-sm text-gray-600">Subscription Revenue</span>
								</div>
								<span className="text-sm font-medium text-gray-900">{format(stats?.subscriptionRevenue || 0)}</span>
							</div>
							<div className="flex items-center justify-between">
								<div className="flex items-center">
									<div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
									<span className="text-sm text-gray-600">Commission Revenue</span>
								</div>
								<span className="text-sm font-medium text-gray-900">{format(stats?.commissionRevenue || 0)}</span>
							</div>
							<div className="pt-4 border-t border-gray-200">
								<div className="flex items-center justify-between">
									<span className="text-sm font-medium text-gray-900">Total Platform Revenue</span>
									<span className="text-sm font-bold text-gray-900">{format(stats?.platformRevenue || 0)}</span>
								</div>
							</div>
						</div>
					</div>

					<div className="bg-white p-6 rounded-lg border border-gray-200">
						<h3 className="text-lg font-semibold text-gray-900 mb-4">Business Metrics</h3>
						<div className="space-y-4">
							<div className="flex items-center justify-between">
								<span className="text-sm text-gray-600">Total Businesses</span>
								<span className="text-sm font-medium text-gray-900">{formatNumber(stats?.totalBusinesses || 0)}</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-sm text-gray-600">Active Businesses</span>
								<span className="text-sm font-medium text-gray-900">{formatNumber(stats?.activeBusinesses || 0)}</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-sm text-gray-600">Total Customers</span>
								<span className="text-sm font-medium text-gray-900">{formatNumber(stats?.totalCustomers || 0)}</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-sm text-gray-600">Avg Order Value</span>
								<span className="text-sm font-medium text-gray-900">{format(stats?.averageOrderValue || 0)}</span>
							</div>
						</div>
					</div>

					<div className="bg-white p-6 rounded-lg border border-gray-200">
						<h3 className="text-lg font-semibold text-gray-900 mb-4">Growth Metrics</h3>
						<div className="space-y-4">
							<div className="flex items-center justify-between">
								<span className="text-sm text-gray-600">Revenue Growth</span>
								<span className="text-sm font-medium text-green-600">+12.5%</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-sm text-gray-600">Order Growth</span>
								<span className="text-sm font-medium text-green-600">+15.7%</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-sm text-gray-600">Business Growth</span>
								<span className="text-sm font-medium text-green-600">+5.2%</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-sm text-gray-600">Customer Growth</span>
								<span className="text-sm font-medium text-green-600">+18.3%</span>
							</div>
						</div>
					</div>
				</div>

				{/* Top Performing Businesses */}
				<div className="bg-white border border-gray-200 rounded-lg overflow-hidden mb-8">
					<div className="px-6 py-4 border-b border-gray-200">
						<h3 className="text-lg font-semibold text-gray-900">Top Performing Businesses</h3>
					</div>
					<div className="overflow-x-auto">
						<table className="w-full">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Business</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Revenue</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Orders</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customers</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Avg Order</th>
								</tr>
							</thead>
							<tbody className="bg-white divide-y divide-gray-200">
								{topBusinesses.map((business, index) => (
									<tr key={business.businessId} className="hover:bg-gray-50">
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="flex items-center">
												<div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center mr-3">
													<span className="text-sm font-medium text-blue-600">#{index + 1}</span>
												</div>
												<div>
													<div className="text-sm font-medium text-gray-900">{business.businessName}</div>
													<div className="text-sm text-gray-500">ID: {business.businessId}</div>
												</div>
											</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm font-medium text-gray-900">{format(business.revenue)}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{formatNumber(business.orderCount)}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{formatNumber(business.customerCount)}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{format(business.revenue / business.orderCount)}</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>

				{/* Recent Business Performance */}
				<div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
					<div className="px-6 py-4 border-b border-gray-200">
						<h3 className="text-lg font-semibold text-gray-900">Recent Business Performance</h3>
					</div>
					<div className="overflow-x-auto">
						<table className="w-full">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Business</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Orders</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Revenue</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customers</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subscription</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Order</th>
								</tr>
							</thead>
							<tbody className="bg-white divide-y divide-gray-200">
								{businessPerformance.map((business) => (
									<tr key={business.businessId} className="hover:bg-gray-50">
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm font-medium text-gray-900">{business.businessName}</div>
											<div className="text-sm text-gray-500">ID: {business.businessId}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{formatNumber(business.orderCount)}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm font-medium text-gray-900">{format(business.revenue)}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{formatNumber(business.customerCount)}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
												business.subscriptionStatus === 'PREMIUM' 
													? 'bg-purple-100 text-purple-800 border-purple-200' 
													: 'bg-blue-100 text-blue-800 border-blue-200'
											}`}>
												{business.subscriptionStatus}
											</span>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">
												{new Date(business.lastOrderDate).toLocaleDateString()}
											</div>
											<div className="text-sm text-gray-500">
												{new Date(business.lastOrderDate).toLocaleTimeString()}
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>
		</ProtectedRoute>
	);
}


