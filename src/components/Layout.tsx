import Link from 'next/link';
import { ReactNode, useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/router';
import { getUser, getCurrentBusiness } from '@/lib/auth';
import { logout, getCurrentBusinessContext, getCurrentBusinessId } from '@/lib/api';
import signalRService from '@/lib/signalr';
import NotificationBell from './NotificationBell';
import VersionDisplay from './VersionDisplay';
import { CurrencyToggleCompact } from './CurrencyToggle';

export default function Layout({ children }: { children: ReactNode }) {
	const router = useRouter();
	const [sidebarOpen, setSidebarOpen] = useState(false);
	const [userRole, setUserRole] = useState('BUSINESS_ADMIN');
	const [currentBusiness, setCurrentBusiness] = useState<any>(null);
	const [isClient, setIsClient] = useState(false);
	const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
	const [businessContext, setBusinessContext] = useState<any>(null);

	useEffect(() => {
		setIsClient(true);
		const user = getUser();
		const business = getCurrentBusiness();
		const context = getCurrentBusinessContext();
		setUserRole(user?.role || 'BUSINESS_ADMIN');
		setCurrentBusiness(business);
		setBusinessContext(context);
		
		// Setup real-time connection for business admins
		if (context?.businessId && user?.role === 'BUSINESS_ADMIN') {
			setupRealtimeConnection(context.businessId);
		}

		// Cleanup function to disconnect SignalR when component unmounts
		return () => {
			if (signalRService.isConnectionActive()) {
				signalRService.disconnect();
			}
		};
	}, []);
	
	const setupRealtimeConnection = async (businessId: string) => {
		try {
			await signalRService.connect(businessId);
			
			signalRService.onConnectionChange((connected: boolean) => {
				setIsRealtimeConnected(connected);
			});
			
			// Set up real-time event handlers for global notifications
			signalRService.onNewOrder((newOrder: any) => {
				console.log('Layout: New order received', newOrder);
				// Could show a global notification here
			});
			
			signalRService.onOrderStatusUpdate((orderId: string, status: string) => {
				console.log('Layout: Order status updated', orderId, status);
				// Could show a global notification here
			});
			
		} catch (error) {
			console.error('Failed to setup real-time connection in Layout:', error);
		}
	};

	const handleLogout = async () => {
		try {
			await logout();
		} catch (error) {
			console.error('Logout error:', error);
		} finally {
			router.replace('/login');
		}
	};

	const isActive = useCallback((path: string) => router.pathname === path, [router.pathname]);

	// Memoize page title to prevent unnecessary re-renders
	const pageTitle = useMemo(() => {
		// Business Admin Routes
		if (router.pathname === '/') return 'Dashboard';
		if (router.pathname === '/analytics') return 'Analytics';
		if (router.pathname === '/orders') return 'Orders';
		if (router.pathname === '/orders/live') return 'Live Orders';
		if (router.pathname === '/orders/pending') return 'Pending Orders';
		if (router.pathname === '/products') return 'Products';
		if (router.pathname === '/categories') return 'Categories';
		if (router.pathname === '/customers') return 'Customers';
		if (router.pathname === '/inventory') return 'Inventory';
		if (router.pathname === '/admin/promotions') return 'Promotions';
		if (router.pathname === '/admin/staff') return 'Staff Management';
		if (router.pathname === '/admin/settings/business') return 'Business Settings';
		if (router.pathname === '/admin/settings/payment') return 'Payment Settings';
		if (router.pathname === '/admin/notifications') return 'Notifications';
		if (router.pathname === '/admin/notifications/templates') return 'Notification Templates';
		if (router.pathname === '/admin/version') return 'Version Information';
		if (router.pathname === '/admin/settings/notifications') return 'Notification Settings';
		if (router.pathname === '/admin/settings/print') return 'Print Settings';
		if (router.pathname === '/admin/orders/advanced') return 'Advanced Orders';
		if (router.pathname === '/admin/customers/loyalty') return 'Loyalty Program';
		if (router.pathname === '/admin/customers/feedback') return 'Customer Feedback';
		if (router.pathname === '/admin/customers/segmentation') return 'Customer Segmentation';
		if (router.pathname === '/admin/customers/communication') return 'Customer Communication';
		if (router.pathname === '/admin/analytics/advanced') return 'Advanced Analytics';
		if (router.pathname === '/admin/analytics/powerbi') return 'Power BI Integration';
		if (router.pathname === '/admin/analytics/realtime') return 'Real-time Dashboards';
		
		// Platform Owner Routes
		if (router.pathname === '/owner/analytics') return 'Global Analytics';
		if (router.pathname === '/owner/analytics/advanced') return 'Advanced Business Analytics';
		if (router.pathname === '/owner/analytics/health') return 'Platform Health Monitoring';
		if (router.pathname === '/owner/businesses') return 'Business Management';
		if (router.pathname === '/owner/subscriptions') return 'Subscription Management';
		if (router.pathname === '/owner/plans') return 'Manage Plans';
		if (router.pathname === '/owner/tickets') return 'Support Tickets';
		if (router.pathname === '/owner/staff') return 'Staff Management';
		if (router.pathname === '/owner/settings') return 'System Settings';
		if (router.pathname === '/owner/api') return 'API Management';
		if (router.pathname === '/owner/security') return 'Security Management';
		if (router.pathname === '/owner/reports') return 'Reports & Analytics';
		
		// Default fallback
		return 'Dashboard';
	}, [router.pathname]);

	return (
				<div className="min-h-screen bg-gray-50 flex">
			{/* Mobile sidebar overlay */}
			{sidebarOpen && (
				<div
					className="fixed inset-0 z-40 bg-gray-600 bg-opacity-75 lg:hidden"
					onClick={() => setSidebarOpen(false)}
				/>
			)}

			{/* Sidebar */}
			<div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 lg:inset-0 ${
				sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
			}`}>
				{/* Sidebar Header */}
				<div className="flex items-center justify-between h-16 px-6 border-b border-gray-200">
					<div className="flex items-center">
						<div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
							<span className="text-white font-bold text-sm">FC</span>
						</div>
						<div className="ml-3">
							<h1 className="text-lg font-semibold text-gray-900">FlowCart</h1>
							<p className="text-xs text-gray-500">
								{isClient ? (
									userRole === 'PLATFORM_OWNER' ? 'Platform Admin' : 
									currentBusiness ? `${currentBusiness.businessName}` : 'Admin Panel'
								) : 'Admin Panel'}
							</p>
						</div>
					</div>
					<button
						onClick={() => setSidebarOpen(false)}
						className="lg:hidden p-1 rounded-md text-gray-400 hover:text-gray-600"
					>
						<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
						</svg>
					</button>
				</div>

				{/* Sidebar Navigation */}
				<nav className="mt-6 px-3">
					<div className="space-y-6">
						{/* Main Navigation */}
						<div className="space-y-1">
							<h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Main</h3>
							<div className="mt-2 space-y-1">
								{/* Dashboard */}
								<Link
									href="/"
									className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
										isActive('/') 
											? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
											: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
									}`}
								>
									<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5a2 2 0 012-2h4a2 2 0 012 2v6H8V5z" />
									</svg>
									Dashboard
								</Link>

								{/* Analytics - Only for Business Admins (Platform Owners have Global Analytics in Analytics & Reports section) */}
								{isClient && userRole !== 'PLATFORM_OWNER' && (
									<Link
										href="/analytics"
										className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
											isActive('/analytics')
												? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
												: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
										}`}
									>
										<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
										</svg>
										Analytics
									</Link>
								)}
							</div>
						</div>

						{/* Business Operations - Only for Business Admins */}
						{isClient && userRole === 'BUSINESS_ADMIN' && (
							<>
								{/* Orders Management */}
								<div className="space-y-1">
									<h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Orders</h3>
									<div className="mt-2 space-y-1">
										<Link
											href="/orders"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/orders') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
											</svg>
											All Orders
										</Link>
										<Link
											href="/orders/live"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/orders/live') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
											</svg>
											Live Orders
										</Link>
										<Link
											href="/orders/pending"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/orders/pending') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
											</svg>
											Pending Orders
										</Link>
									</div>
								</div>

								{/* Product Management */}
								<div className="space-y-1">
									<h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Products</h3>
									<div className="mt-2 space-y-1">
										<Link
											href="/products"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/products') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
											</svg>
											Products
										</Link>
										<Link
											href="/categories"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/categories') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
											</svg>
											Categories
										</Link>
										<Link
											href="/inventory"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/inventory') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-14 0h14" />
											</svg>
											Inventory
										</Link>
									</div>
								</div>
							</>
						)}

								{/* Business Management - Only for Business Admins */}
								{isClient && userRole === 'BUSINESS_ADMIN' && (
									<div className="space-y-1">
										<h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Business Management</h3>
										<div className="mt-2 space-y-1">
											<Link
												href="/customers"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/customers') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
												</svg>
												Customers
											</Link>
											<Link
												href="/admin/promotions"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/promotions') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
												</svg>
												Promotions
											</Link>
											<Link
												href="/admin/staff"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/staff') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
												</svg>
												Staff
											</Link>
										</div>
									</div>
								)}

								{/* Business Settings - Only for Business Admins */}
								{isClient && userRole === 'BUSINESS_ADMIN' && (
									<div className="space-y-1">
										<h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Business Settings</h3>
										<div className="mt-2 space-y-1">
											<Link
												href="/admin/settings/business"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/settings/business') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
												</svg>
												Business Settings
											</Link>
											<Link
												href="/admin/settings/payment"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/settings/payment') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
												</svg>
												Payment Settings
											</Link>
											<Link
												href="/admin/notifications"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/notifications') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM4 19h6v-2H4v2zM4 15h6v-2H4v2zM4 11h6V9H4v2zM4 7h6V5H4v2zM10 5v2h10V5H10zM10 9v2h10V9H10zM10 13v2h10v-2H10zM10 17v2h10v-2H10z" />
												</svg>
												Notifications
											</Link>
											<Link
												href="/admin/notifications/templates"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/notifications/templates') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
												</svg>
												Notification Templates
											</Link>
											<Link
												href="/admin/version"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/version') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
												</svg>
												Version Information
											</Link>
											<Link
												href="/admin/settings/notifications"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/settings/notifications') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
												</svg>
												Notification Settings
											</Link>
											<Link
												href="/admin/settings/print"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/settings/print') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
												</svg>
												Print Settings
											</Link>
										</div>
									</div>
								)}

								{/* Advanced Features - Only for Business Admins */}
								{isClient && userRole === 'BUSINESS_ADMIN' && (
									<div className="space-y-1 border-t border-gray-200 pt-6">
										<h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Advanced Features</h3>
										<div className="mt-2 space-y-1">
											<Link
												href="/admin/orders/advanced"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/orders/advanced') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
												</svg>
												Advanced Orders
											</Link>
											<Link
												href="/admin/customers/loyalty"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/customers/loyalty') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
												</svg>
												Loyalty Program
											</Link>
											<Link
												href="/admin/customers/feedback"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/customers/feedback') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
												</svg>
												Customer Feedback
											</Link>
											<Link
												href="/admin/analytics/advanced"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/analytics/advanced') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
												</svg>
												Advanced Analytics
											</Link>
											<Link
												href="/admin/customers/segmentation"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/customers/segmentation') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
												</svg>
												Customer Segmentation
											</Link>
											<Link
												href="/admin/customers/communication"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/customers/communication') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
												</svg>
												Customer Communication
											</Link>
											<Link
												href="/admin/analytics/powerbi"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/analytics/powerbi') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
												</svg>
												Power BI Integration
											</Link>
											<Link
												href="/admin/analytics/location"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/analytics/location') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
												</svg>
												Location Analytics
											</Link>
											<Link
												href="/admin/analytics/realtime"
												className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
													isActive('/admin/analytics/realtime') 
														? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
														: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
												}`}
											>
												<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
												</svg>
												Real-time Dashboards
											</Link>
										</div>
									</div>
								)}

						{/* Platform Owner Sections */}
						{isClient && userRole === 'PLATFORM_OWNER' && (
							<>
								{/* Business Management */}
								<div className="space-y-1">
									<h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Business Management</h3>
									<div className="mt-2 space-y-1">
										<Link
											href="/owner/businesses"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/owner/businesses') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
											</svg>
											Businesses
										</Link>
										<Link
											href="/owner/subscriptions"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/owner/subscriptions') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
											</svg>
											Subscriptions
										</Link>
										<Link
											href="/owner/plans"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/owner/plans') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
											</svg>
											Manage Plans
										</Link>
									</div>
								</div>


								{/* Platform Operations */}
								<div className="space-y-1">
									<h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Platform Operations</h3>
									<div className="mt-2 space-y-1">
										<Link
											href="/owner/tickets"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/owner/tickets') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
											</svg>
											Support Tickets
										</Link>
										<Link
											href="/owner/staff"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/owner/staff') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
											</svg>
											Manage Staff
										</Link>
									</div>
								</div>

								{/* System Administration */}
								<div className="space-y-1 border-t border-gray-200 pt-6">
									<h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">System Administration</h3>
									<div className="mt-2 space-y-1">
										<Link
											href="/owner/settings"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/owner/settings') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
											</svg>
											System Settings
										</Link>
										<Link
											href="/owner/api"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/owner/api') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
											</svg>
											API Management
										</Link>
										<Link
											href="/owner/security"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/owner/security') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
											</svg>
											Security
										</Link>
									</div>
								</div>

								
								{/* Platform Analytics */}
								<div className="space-y-1">
									<h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Analytics & Reports</h3>
									<div className="mt-2 space-y-1">
										<Link
											href="/owner/analytics"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/owner/analytics') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
											</svg>
											Global Analytics
										</Link>
										<Link
											href="/owner/reports"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/owner/reports') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
											</svg>
											Reports
										</Link>
										<Link
											href="/owner/analytics/advanced"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/owner/analytics/advanced') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
											</svg>
											Advanced Analytics
										</Link>
										<Link
											href="/owner/analytics/health"
											className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
												isActive('/owner/analytics/health') 
													? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' 
													: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
											}`}
										>
											<svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
											</svg>
											Health Monitoring
										</Link>
									</div>
								</div>
							</>
						)}
					</div>
				</nav>
			</div>

			{/* Main Content */}
			<div className="flex-1 lg:pl-64">
				{/* Top Header */}
				<header className="bg-white shadow-sm border-b border-gray-200">
					<div className="flex items-center justify-between h-16 px-4 sm:px-6 lg:px-8">
						{/* Mobile menu button */}
						<button
							onClick={() => setSidebarOpen(true)}
							className="lg:hidden p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
						>
							<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
							</svg>
						</button>

						{/* Page title */}
						<div className="flex-1 min-w-0">
							<h2 className="text-lg font-medium text-gray-900 truncate">
								{pageTitle}
							</h2>
							{currentBusiness && userRole !== 'PLATFORM_OWNER' && (
								<p className="text-sm text-gray-500 truncate">
									{currentBusiness.businessName} • {currentBusiness.role}
								</p>
							)}
						</div>

													{/* Right side actions */}
							<div className="flex items-center space-x-4">
								{/* Currency Toggle */}
								<CurrencyToggleCompact />
								
								{/* Version Display */}
								<VersionDisplay />
								
								{/* Notification Bell */}
								{isClient && userRole === 'BUSINESS_ADMIN' && (
									<NotificationBell />
								)}
							
							{/* Real-time connection indicator */}
							{isClient && userRole === 'BUSINESS_ADMIN' && (
								<div className="flex items-center space-x-2">
									<div className={`w-2 h-2 rounded-full ${
										isRealtimeConnected ? 'bg-green-500' : 'bg-red-500'
									}`}></div>
									<span className="text-xs text-gray-500">
										{isRealtimeConnected ? 'Live' : 'Offline'}
									</span>
								</div>
							)}
							
							{/* Business context info */}
							{businessContext && (
								<div className="text-xs text-gray-500">
									<span className="font-medium">{businessContext.businessName}</span>
									<span className="mx-1">•</span>
									<span className="capitalize">{businessContext.role.toLowerCase()}</span>
								</div>
							)}
							
							<button
								onClick={handleLogout}
								className="flex items-center px-3 py-2 text-sm font-medium text-red-600 hover:text-red-800 hover:bg-red-50 rounded-md transition-colors"
							>
								<svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
								</svg>
								Logout
							</button>
						</div>
					</div>
				</header>

				{/* Page content */}
				<main className="flex-1 py-6">
					<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
						{children}
					</div>
				</main>
			</div>
		</div>
	);
}
