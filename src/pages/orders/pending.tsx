import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessContext } from '@/lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';
import type { OrderDto } from '@/lib/types';

export default function PendingOrdersPage() {
	const [orders, setOrders] = useState<OrderDto[]>([]);
	const [loading, setLoading] = useState(true);
	const { format } = useCurrencyFormatter();
	const [error, setError] = useState('');
	const [selectedStatus, setSelectedStatus] = useState('PENDING');
	const [businessContext, setBusinessContext] = useState<any>(null);

	useEffect(() => {
		const context = getCurrentBusinessContext();
		setBusinessContext(context);
		
		if (context?.businessId) {
			loadPendingOrders();
		}
	}, []);

	useEffect(() => {
		if (businessContext?.businessId) {
			loadPendingOrders();
		}
	}, [selectedStatus, businessContext]);

	const loadPendingOrders = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) { 
			setError('No business context available'); 
			setLoading(false); 
			return; 
		}
		
		try {
			setLoading(true);
			setError('');
			
			// Get all orders and filter for pending ones
			const res = await api.get(`/api/order/business/${context.businessId}?pageSize=100`);
			const allOrders = res.data.orders || [];
			
			console.log('=== PENDING ORDERS DEBUG ===');
			console.log('All orders:', allOrders);
			console.log('Selected status:', selectedStatus);
			
			// Filter for pending orders based on selected status
			const pendingOrders = allOrders.filter((order: OrderDto) => {
				const matches = order.orderStatus === selectedStatus || 
					(selectedStatus === 'PENDING' && ['PENDING', 'IN_PROGRESS'].includes(order.orderStatus));
				console.log(`Order ${order.orderNumber}: status=${order.orderStatus}, matches=${matches}`);
				return matches;
			});
			
			console.log('Filtered orders:', pendingOrders);
			
			setOrders(pendingOrders);
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to load pending orders');
		} finally {
			setLoading(false);
		}
	};

	const updateOrderStatus = async (orderId: string, newStatus: string) => {
		try {
			await api.patch(`/api/order/${orderId}/status`, { status: newStatus });
			loadPendingOrders(); // Refresh the list
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to update order status');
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

	return (
		<ProtectedRoute>
			<div className="space-y-6">
				{/* Header */}
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Pending Orders</h1>
						<p className="text-gray-600 mt-1">Manage orders that need attention</p>
					</div>
					<div className="flex items-center gap-4">
						<select
							value={selectedStatus}
							onChange={(e) => setSelectedStatus(e.target.value)}
							className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						>
							<option value="PENDING">Pending</option>
							<option value="IN_PROGRESS">In Progress</option>
							<option value="READY">Ready</option>
						</select>
						<button 
							onClick={loadPendingOrders}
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

				{/* Orders Grid */}
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
					{loading && (
						<div className="col-span-full flex items-center justify-center p-8">
							<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
							<span className="ml-2 text-gray-600">Loading orders...</span>
						</div>
					)}
					
					{!loading && !error && orders.length === 0 && (
						<div className="col-span-full text-center py-12">
							<div className="text-6xl mb-4">📦</div>
							<h3 className="text-xl font-semibold text-gray-900 mb-2">No pending orders</h3>
							<p className="text-gray-600">All orders are up to date!</p>
						</div>
					)}
					
					{!loading && !error && orders.map((order) => (
						<div key={order.orderId} className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-md transition-shadow">
							<div className="flex items-center justify-between mb-4">
								<div>
									<h3 className="text-lg font-semibold text-gray-900">
										#{order.orderNumber}
									</h3>
									<p className="text-sm text-gray-500">
										{new Date(order.createdAt).toLocaleString()}
									</p>
								</div>
								<span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(order.orderStatus)}`}>
									{order.orderStatus}
								</span>
							</div>
							
							<div className="space-y-3 mb-4">
								<div>
									<p className="text-sm font-medium text-gray-700">Customer</p>
									<p className="text-sm text-gray-900">{order.customerName}</p>
									<p className="text-sm text-gray-500">{order.customerPhone}</p>
								</div>
								
								<div>
									<p className="text-sm font-medium text-gray-700">Items</p>
									<div className="text-sm text-gray-900">
										{/* Since OrderDto doesn't have items, we'll show order details instead */}
										Order #{order.orderNumber} • {order.orderType}
									</div>
								</div>
								
								<div>
									<p className="text-sm font-medium text-gray-700">Total</p>
									<p className="text-lg font-semibold text-gray-900">
										{format(order.totalAmount)}
									</p>
								</div>
							</div>
							
							<div className="flex gap-2">
								{order.orderStatus === 'PENDING' && (
									<button
										onClick={() => updateOrderStatus(order.orderId, 'IN_PROGRESS')}
										className="flex-1 px-3 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
									>
										Start Preparing
									</button>
								)}
								
								{order.orderStatus === 'IN_PROGRESS' && (
									<button
										onClick={() => updateOrderStatus(order.orderId, 'READY')}
										className="flex-1 px-3 py-2 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors"
									>
										Mark Ready
									</button>
								)}
								
								<button
									onClick={() => updateOrderStatus(order.orderId, 'CANCELLED')}
									className="px-3 py-2 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 transition-colors"
								>
									Cancel
								</button>
							</div>
						</div>
					))}
				</div>
			</div>
		</ProtectedRoute>
	);
}
