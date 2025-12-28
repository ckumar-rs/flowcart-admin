import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/router';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessContext } from '@/lib/api';
import signalRService from '@/lib/signalr';
import { getUser } from '@/lib/auth';
import { useCurrencyFormat } from '@/contexts/CurrencyContext';
import { useCurrencyDisplay } from '@/hooks/useCurrencyDisplay';
import WidgetRenderer from '@/components/WidgetRenderer';

type DashboardStats = {
	totalOrders: number;
	pendingOrders: number;
	totalRevenue: number;
	totalCustomers: number;
	recentOrders: Array<{
		orderId: string;
		orderNumber: string;
		customerName: string;
		totalAmount: number;
		status: string;
		createdAt: string;
	}>;
};

export default function DashboardPage() {
	const router = useRouter();
	const [stats, setStats] = useState<DashboardStats | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
	const [businessContext, setBusinessContext] = useState<any>(null);
	const [widgets, setWidgets] = useState<any[]>([]);
	const [useWidgetLayout, setUseWidgetLayout] = useState(false);
	const { format } = useCurrencyFormat();

	useEffect(() => {
		const user = getUser();
		const context = getCurrentBusinessContext();
		console.log('Dashboard: Business context loaded:', context);
		console.log('Dashboard: localStorage fc_current_business_id:', localStorage.getItem('fc_current_business_id'));
		console.log('Dashboard: localStorage fc_user:', localStorage.getItem('fc_user'));
		setBusinessContext(context);
		
		// Check if user is platform owner and redirect to platform owner dashboard
		if (user?.role === 'PLATFORM_OWNER') {
			console.log('Dashboard: Platform owner detected, redirecting to platform owner dashboard');
			router.replace('/owner/dashboard');
			return;
		}
		
		if (context?.businessId) {
			console.log('Dashboard: Loading data for business:', context.businessId);
			loadDashboardData();
			loadWidgets();
			setupRealtimeConnection();
		} else {
			console.log('Dashboard: No business context found');
			setError('No business context available. Please log in as a business admin or use "View Admin Panel" from the platform owner dashboard.');
			setLoading(false);
		}
	}, [router]);

	const setupRealtimeConnection = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) return;
		
		try {
			await signalRService.connect(context.businessId);
			
			signalRService.onConnectionChange((connected: boolean) => {
				setIsRealtimeConnected(connected);
			});
			
			signalRService.onNewOrder((orderData: any) => {
				console.log('Dashboard: New order received', orderData);
				loadDashboardData(); // Refresh dashboard data
			});
			
		} catch (error) {
			console.error('Failed to setup real-time connection for dashboard:', error);
		}
	};

	const loadDashboardData = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) { 
			setError('No business context available'); 
			setLoading(false); 
			return; 
		}
		
		try {
			setLoading(true);
			setError('');
			
			console.log('Dashboard: Loading stats for business:', context.businessId);
			
			// Load basic business stats from the stats endpoint
			const statsResponse = await api.get(`/api/business/${context.businessId}/stats`);
			const businessStats = statsResponse.data;
			console.log('Dashboard: Stats loaded:', businessStats);
			
			console.log('Dashboard: Loading orders for business:', context.businessId);
			
			// Load recent orders from the orders endpoint
			const ordersResponse = await api.get(`/api/order/business/${context.businessId}?pageNumber=1&pageSize=5`);
			const ordersData = ordersResponse.data;
			console.log('Dashboard: Orders loaded:', ordersData);
			
			// Transform API data to dashboard stats format
			const dashboardStats: DashboardStats = {
				totalOrders: businessStats.totalOrders || 0,
				pendingOrders: businessStats.pendingOrders || 0,
				totalRevenue: businessStats.totalRevenue || 0,
				totalCustomers: businessStats.totalCustomers || 0,
				recentOrders: (ordersData.orders || []).map((order: any) => ({
					orderId: order.orderId || '',
					orderNumber: order.orderNumber || '',
					customerName: order.customerName || 'Unknown',
					totalAmount: order.totalAmount || 0,
					status: order.orderStatus || 'PENDING',
					createdAt: order.createdAt || new Date().toISOString()
				}))
			};
			
			setStats(dashboardStats);
		} catch (e: any) {
			console.error('Failed to load dashboard data:', e);
			console.log('Error details:', e.response?.data);
			setError('Failed to load dashboard data. Please check your connection and try again.');
		} finally {
			setLoading(false);
		}
	};

	const loadWidgets = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) return;
		
		try {
			const response = await api.get(`/api/admin/analytics/realtime/widgets?businessId=${context.businessId}`);
			const loadedWidgets = response.data || [];
			setWidgets(loadedWidgets);
			
			// Auto-enable widget layout if widgets exist
			if (loadedWidgets.length > 0 && !useWidgetLayout) {
				setUseWidgetLayout(true);
			}
		} catch (err: any) {
			console.error('Failed to load widgets:', err);
			// Don't show error to user, just use default layout
		}
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case 'PENDING': return 'bg-yellow-100 text-yellow-800';
					case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800';
		case 'READY': return 'bg-green-100 text-green-800';
		case 'COMPLETED': return 'bg-green-100 text-green-800';
			case 'CANCELLED': return 'bg-red-100 text-red-800';
			default: return 'bg-gray-100 text-gray-800';
		}
	};

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading dashboard...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute>
			<div className="space-y-6">
				{/* Removed Currency Test/Debug components */}
				
				{/* Header */}
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
						<p className="text-gray-600 mt-1">
							Welcome back! Here's what's happening with your business.
							{isRealtimeConnected && (
								<span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
									🟢 Live Updates
								</span>
							)}
						</p>
					</div>
					<div className="flex items-center gap-4">
						{widgets.length > 0 && (
							<button 
								onClick={() => setUseWidgetLayout(!useWidgetLayout)}
								className={`px-4 py-2 rounded-lg transition-colors ${
									useWidgetLayout 
										? 'bg-blue-600 text-white hover:bg-blue-700' 
										: 'bg-gray-200 text-gray-700 hover:bg-gray-300'
								}`}
								title={useWidgetLayout ? 'Switch to default layout' : 'Switch to widget layout'}
							>
								{useWidgetLayout ? '📊 Widget View' : '📋 Default View'}
							</button>
						)}
						<button 
							onClick={() => router.push('/admin/analytics/widgets')}
							className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
							title="Customize Dashboard Widgets"
						>
							⚙️ Customize
						</button>
						<button 
							onClick={() => {
								loadDashboardData();
								loadWidgets();
							}}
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

				{/* Widget-based Layout */}
				{useWidgetLayout && widgets.length > 0 ? (
					<div className="grid grid-cols-12 gap-6 auto-rows-fr">
						{widgets
							.filter(w => w.isVisible)
							.sort((a, b) => {
								// Sort by Y position first, then X position
								if (a.positionY !== b.positionY) return a.positionY - b.positionY;
								return a.positionX - b.positionX;
							})
							.map((widget) => (
								<div
									key={widget.id}
									className={`col-span-${Math.min(widget.width || 6, 12)} row-span-${widget.height || 2}`}
									style={{
										gridColumn: `span ${Math.min(widget.width || 6, 12)}`,
										gridRow: `span ${widget.height || 2}`
									}}
								>
									<WidgetRenderer widget={widget} />
								</div>
							))}
					</div>
				) : (
					<>
				{/* Stats Cards - Default Layout */}
				{stats && (
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
						<div className="bg-white p-6 rounded-lg shadow-sm border">
							<div className="flex items-center">
								<div className="p-2 bg-blue-100 rounded-lg">
									<svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
									</svg>
								</div>
								<div className="ml-4">
									<p className="text-sm font-medium text-gray-600">Total Orders</p>
									<p className="text-2xl font-semibold text-gray-900">{stats.totalOrders}</p>
								</div>
							</div>
						</div>

						<div className="bg-white p-6 rounded-lg shadow-sm border">
							<div className="flex items-center">
								<div className="p-2 bg-yellow-100 rounded-lg">
									<svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
									</svg>
								</div>
								<div className="ml-4">
									<p className="text-sm font-medium text-gray-600">Pending Orders</p>
									<p className="text-2xl font-semibold text-gray-900">{stats.pendingOrders}</p>
								</div>
							</div>
						</div>

						<div className="bg-white p-6 rounded-lg shadow-sm border">
							<div className="flex items-center">
								<div className="p-2 bg-green-100 rounded-lg">
									<svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
									</svg>
								</div>
								<div className="ml-4">
									<p className="text-sm font-medium text-gray-600">Total Revenue</p>
									<p className="text-2xl font-semibold text-gray-900">{format(stats.totalRevenue)}</p>
								</div>
							</div>
						</div>

						<div className="bg-white p-6 rounded-lg shadow-sm border">
							<div className="flex items-center">
								<div className="p-2 bg-purple-100 rounded-lg">
									<svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
									</svg>
								</div>
								<div className="ml-4">
									<p className="text-sm font-medium text-gray-600">Total Customers</p>
									<p className="text-2xl font-semibold text-gray-900">{stats.totalCustomers}</p>
								</div>
							</div>
						</div>
					</div>
				)}
					</>
				)}

				{/* Recent Orders - Only show in default layout */}
				{!useWidgetLayout && (
				<>
				{stats && (
					<div className="bg-white rounded-lg shadow-sm border">
						<div className="px-6 py-4 border-b border-gray-200">
							<h3 className="text-lg font-medium text-gray-900">Recent Orders</h3>
						</div>
						{stats.recentOrders.length > 0 ? (
							<div className="overflow-x-auto">
								<table className="min-w-full divide-y divide-gray-200">
									<thead className="bg-gray-50">
										<tr>
											<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
												Order
											</th>
											<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
												Customer
											</th>
											<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
												Amount
											</th>
											<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
												Status
											</th>
											<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
												Date
											</th>
										</tr>
									</thead>
									<tbody className="bg-white divide-y divide-gray-200">
										{stats.recentOrders.map((order) => (
											<tr key={order.orderId} className="hover:bg-gray-50">
												<td className="px-6 py-4 whitespace-nowrap">
													<div className="text-sm font-medium text-gray-900">
														#{order.orderNumber}
													</div>
												</td>
												<td className="px-6 py-4 whitespace-nowrap">
													<div className="text-sm text-gray-900">{order.customerName}</div>
												</td>
												<td className="px-6 py-4 whitespace-nowrap">
													<div className="text-sm font-medium text-gray-900">
														{format(order.totalAmount)}
													</div>
												</td>
												<td className="px-6 py-4 whitespace-nowrap">
													<span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(order.status)}`}>
														{order.status}
													</span>
												</td>
												<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
													{new Date(order.createdAt).toLocaleDateString()}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						) : (
							<div className="px-6 py-8 text-center">
								<div className="text-6xl mb-4">📦</div>
								<h3 className="text-lg font-medium text-gray-900 mb-2">No Recent Orders</h3>
								<p className="text-gray-600">Orders will appear here once customers start placing them.</p>
							</div>
						)}
					</div>
				)}
				</>
				)}

				{/* Quick Actions - Only show in default layout */}
				{!useWidgetLayout && (
				<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
					<div className="bg-white p-6 rounded-lg shadow-sm border">
						<h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
						<div className="space-y-3">
							<button
								onClick={() => router.push('/orders/live')}
								className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
							>
								View Live Orders
							</button>
							<button
								onClick={() => router.push('/products')}
								className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
							>
								Manage Products
							</button>
							<button
								onClick={() => router.push('/customers')}
								className="w-full px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors"
							>
								View Customers
							</button>
						</div>
					</div>

					<div className="bg-white p-6 rounded-lg shadow-sm border">
						<h3 className="text-lg font-medium text-gray-900 mb-4">Business Info</h3>
						{businessContext && (
							<div className="space-y-2">
								<div>
									<p className="text-sm font-medium text-gray-700">Business Name</p>
									<p className="text-sm text-gray-900">{businessContext.businessName}</p>
								</div>
								<div>
									<p className="text-sm font-medium text-gray-700">Role</p>
									<p className="text-sm text-gray-900 capitalize">{businessContext.role.toLowerCase()}</p>
								</div>
								<div>
									<p className="text-sm font-medium text-gray-700">Status</p>
									<p className="text-sm text-gray-900 capitalize">{businessContext.status.toLowerCase()}</p>
								</div>
							</div>
						)}
					</div>

					<div className="bg-white p-6 rounded-lg shadow-sm border">
						<h3 className="text-lg font-medium text-gray-900 mb-4">System Status</h3>
						<div className="space-y-2">
							<div className="flex items-center justify-between">
								<span className="text-sm text-gray-700">Real-time Connection</span>
								<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
									isRealtimeConnected 
										? 'bg-green-100 text-green-800' 
										: 'bg-red-100 text-red-800'
								}`}>
									{isRealtimeConnected ? 'Connected' : 'Disconnected'}
								</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-sm text-gray-700">API Status</span>
								<span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
									Online
								</span>
							</div>
						</div>
					</div>
				</div>
				)}
			</div>
		</ProtectedRoute>
	);
}
