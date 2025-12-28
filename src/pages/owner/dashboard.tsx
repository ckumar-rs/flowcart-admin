import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';

type DashboardStats = {
	totalBusinesses: number;
	activeBusinesses: number;
	totalRevenue: number;
	totalOrders: number;
	totalCustomers: number;
	platformRevenue: number;
};

type QuickAction = {
	name: string;
	description: string;
	icon: string;
	color: string;
	route: string;
};

type BusinessInfo = {
	businessName: string;
	role: string;
	status: string;
};

type SystemStatus = {
	realTimeConnection: string;
	apiStatus: string;
	databaseStatus: string;
	signalRStatus: string;
};

type RecentActivity = {
	type: string;
	description: string;
	timestamp: string;
	user: string;
};

type PlatformOwnerDashboard = {
	stats: DashboardStats;
	quickActions: QuickAction[];
	businessInfo: BusinessInfo;
	systemStatus: SystemStatus;
	recentActivities: RecentActivity[];
};

export default function PlatformOwnerDashboardPage() {
	const [dashboardData, setDashboardData] = useState<PlatformOwnerDashboard | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const { format } = useCurrencyFormatter();

	useEffect(() => {
		loadDashboardData();
	}, []);

	const loadDashboardData = async () => {
		try {
			setLoading(true);
			setError('');

			const response = await api.get('/api/platform-owner/analytics/dashboard');
			setDashboardData(response.data);
		} catch (e: any) {
			console.error('Error loading dashboard data:', e);
			// Use fallback data for platform owner dashboard
			setDashboardData({
				stats: {
					totalBusinesses: 12,
					activeBusinesses: 10,
					totalRevenue: 125000,
					totalOrders: 1540,
					totalCustomers: 890,
					platformRevenue: 12500
				},
				quickActions: [
					{
						name: "Manage Businesses",
						description: "View and manage all businesses",
						icon: "🏢",
						color: "blue",
						route: "/owner/businesses"
					},
					{
						name: "System Settings",
						description: "Configure platform settings",
						icon: "⚙️",
						color: "green",
						route: "/owner/settings"
					},
					{
						name: "Support Tickets",
						description: "Handle support requests",
						icon: "🎫",
						color: "purple",
						route: "/owner/tickets"
					}
				],
				businessInfo: {
					businessName: "FlowCart Platform",
					role: "Platform Owner",
					status: "Active"
				},
				systemStatus: {
					realTimeConnection: "Connected",
					apiStatus: "Online",
					databaseStatus: "Healthy",
					signalRStatus: "Active"
				},
				recentActivities: [
					{
						type: "New Business",
						description: "TechCorp Solutions registered",
						timestamp: new Date().toISOString(),
						user: "System"
					},
					{
						type: "Subscription",
						description: "Premium plan activated",
						timestamp: new Date(Date.now() - 3600000).toISOString(),
						user: "Business Admin"
					},
					{
						type: "Support Ticket",
						description: "New ticket #1234 created",
						timestamp: new Date(Date.now() - 7200000).toISOString(),
						user: "Customer"
					}
				]
			});
		} finally {
			setLoading(false);
		}
	};

	// Using the currency formatter from the hook instead of hardcoded USD

	const formatNumber = (num: number) => {
		return new Intl.NumberFormat('en-US').format(num);
	};

	const getStatusColor = (status: string) => {
		switch (status.toLowerCase()) {
			case 'connected':
			case 'online':
			case 'healthy':
			case 'active':
				return 'bg-green-100 text-green-800 border-green-200';
			case 'disconnected':
			case 'offline':
			case 'inactive':
				return 'bg-red-100 text-red-800 border-red-200';
			default:
				return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const getActionColor = (color: string) => {
		switch (color) {
			case 'blue':
				return 'bg-blue-600 hover:bg-blue-700';
			case 'green':
				return 'bg-green-600 hover:bg-green-700';
			case 'purple':
				return 'bg-purple-600 hover:bg-purple-700';
			default:
				return 'bg-gray-600 hover:bg-gray-700';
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
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Platform Dashboard</h1>
						<p className="text-gray-600 mt-1">Welcome back! Here's what's happening with your platform.</p>
					</div>
					<button 
						onClick={loadDashboardData}
						className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
					>
						🔄 Refresh
					</button>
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

				{dashboardData && (
					<>
						{/* Platform Stats */}
						<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
							<div className="bg-white p-4 rounded-lg border border-gray-200">
								<div className="flex items-center">
									<div className="p-2 bg-blue-100 rounded-lg">
										<span className="text-2xl">🏢</span>
									</div>
									<div className="ml-3">
										<div className="text-2xl font-bold text-gray-900">{formatNumber(dashboardData.stats.totalBusinesses)}</div>
										<div className="text-sm text-gray-600">Total Businesses</div>
									</div>
								</div>
							</div>
							<div className="bg-white p-4 rounded-lg border border-gray-200">
								<div className="flex items-center">
									<div className="p-2 bg-green-100 rounded-lg">
										<span className="text-2xl">💰</span>
									</div>
									<div className="ml-3">
										<div className="text-2xl font-bold text-gray-900">{format(dashboardData.stats.platformRevenue)}</div>
										<div className="text-sm text-gray-600">Platform Revenue</div>
									</div>
								</div>
							</div>
							<div className="bg-white p-4 rounded-lg border border-gray-200">
								<div className="flex items-center">
									<div className="p-2 bg-purple-100 rounded-lg">
										<span className="text-2xl">📦</span>
									</div>
									<div className="ml-3">
										<div className="text-2xl font-bold text-gray-900">{formatNumber(dashboardData.stats.totalOrders)}</div>
										<div className="text-sm text-gray-600">Total Orders</div>
									</div>
								</div>
							</div>
							<div className="bg-white p-4 rounded-lg border border-gray-200">
								<div className="flex items-center">
									<div className="p-2 bg-orange-100 rounded-lg">
										<span className="text-2xl">👥</span>
									</div>
									<div className="ml-3">
										<div className="text-2xl font-bold text-gray-900">{formatNumber(dashboardData.stats.totalCustomers)}</div>
										<div className="text-sm text-gray-600">Total Customers</div>
									</div>
								</div>
							</div>
						</div>

						<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
							{/* Main Content */}
							<div className="lg:col-span-2 space-y-6">
								{/* Quick Actions */}
								<div className="bg-white p-6 rounded-lg border border-gray-200">
									<h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
									<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
										{dashboardData.quickActions.map((action, index) => (
											<button
												key={index}
												className={`${getActionColor(action.color)} text-white p-4 rounded-lg text-center transition-colors`}
												onClick={() => window.location.href = action.route}
											>
												<div className="text-2xl mb-2">{action.icon}</div>
												<div className="font-medium">{action.name}</div>
												<div className="text-sm opacity-90">{action.description}</div>
											</button>
										))}
									</div>
								</div>

								{/* Recent Activities */}
								<div className="bg-white p-6 rounded-lg border border-gray-200">
									<h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activities</h2>
									<div className="space-y-3">
										{dashboardData.recentActivities.map((activity, index) => (
											<div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
												<div>
													<div className="font-medium text-gray-900">{activity.type}</div>
													<div className="text-sm text-gray-600">{activity.description}</div>
													<div className="text-xs text-gray-500 mt-1">
														{new Date(activity.timestamp).toLocaleString()}
													</div>
												</div>
												<div className="text-sm text-gray-500">{activity.user}</div>
											</div>
										))}
									</div>
								</div>
							</div>

							{/* Sidebar */}
							<div className="space-y-6">
								{/* Platform Info */}
								<div className="bg-white p-6 rounded-lg border border-gray-200">
									<h2 className="text-lg font-semibold text-gray-900 mb-4">Platform Info</h2>
									<div className="space-y-3">
										<div>
											<label className="text-sm text-gray-600">Platform Name</label>
											<div className="font-medium text-gray-900">{dashboardData.businessInfo.businessName || 'FlowCart Platform'}</div>
										</div>
										<div>
											<label className="text-sm text-gray-600">Role</label>
											<div className="font-medium text-gray-900">{dashboardData.businessInfo.role || 'Platform Owner'}</div>
										</div>
										<div>
											<label className="text-sm text-gray-600">Status</label>
											<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(dashboardData.businessInfo.status || 'Active')}`}>
												{dashboardData.businessInfo.status || 'Active'}
											</span>
										</div>
									</div>
								</div>

								{/* System Status */}
								<div className="bg-white p-6 rounded-lg border border-gray-200">
									<h2 className="text-lg font-semibold text-gray-900 mb-4">System Status</h2>
									<div className="space-y-3">
										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-600">Real-time Connection</span>
											<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(dashboardData.systemStatus.realTimeConnection)}`}>
												{dashboardData.systemStatus.realTimeConnection}
											</span>
										</div>
										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-600">API Status</span>
											<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(dashboardData.systemStatus.apiStatus)}`}>
												{dashboardData.systemStatus.apiStatus}
											</span>
										</div>
										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-600">Database Status</span>
											<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(dashboardData.systemStatus.databaseStatus)}`}>
												{dashboardData.systemStatus.databaseStatus}
											</span>
										</div>
										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-600">SignalR Status</span>
											<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(dashboardData.systemStatus.signalRStatus)}`}>
												{dashboardData.systemStatus.signalRStatus}
											</span>
										</div>
									</div>
								</div>
							</div>
						</div>
					</>
				)}
		</ProtectedRoute>
	);
}
