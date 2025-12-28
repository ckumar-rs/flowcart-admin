import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessContext } from '@/lib/api';
import signalRService from '@/lib/signalr';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';

type OrderStatus = 'PENDING' | 'IN_PROGRESS' | 'READY' | 'COMPLETED' | 'CANCELLED';

type LiveOrder = {
	id: string; // Changed from orderId to match backend
	orderNumber: string;
	customerName: string;
	customerPhone: string;
	amount: number; // Changed from totalAmount to match backend
	status: string; // Changed from OrderStatus enum to string to match backend
	timestamp: string; // Changed from createdAt to match backend
	items: number;
	orderItems: Array<{
		productName: string;
		quantity: number;
		unitPrice: number;
	}>;
};

export default function LiveOrdersPage() {
	const [orders, setOrders] = useState<LiveOrder[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
	const [businessContext, setBusinessContext] = useState<any>(null);
	const { format } = useCurrencyFormatter();

	useEffect(() => {
		const context = getCurrentBusinessContext();
		setBusinessContext(context);
		
		if (context?.businessId) {
			loadLiveOrders();
			setupRealtimeConnection();
		}
	}, []);

	const setupRealtimeConnection = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) return;
		
		try {
			await signalRService.connect(context.businessId);
			
			signalRService.onConnectionChange((connected: boolean) => {
				setIsRealtimeConnected(connected);
			});
			
			signalRService.onNewOrder((orderData: any) => {
				console.log('Real-time: New live order received', orderData);
				showNotification('New Order', `Order #${orderData.orderNumber} received`, 'success');
				loadLiveOrders(); // Refresh orders list
			});
			
			signalRService.onOrderStatusUpdate((orderId: string, status: string) => {
				console.log('Real-time: Live order status updated', orderId, status);
				showNotification('Status Updated', `Order status updated to ${status}`, 'info');
				loadLiveOrders(); // Refresh orders list
			});
			
		} catch (error) {
			console.error('Failed to setup real-time connection for live orders:', error);
		}
	};

	const showNotification = (title: string, message: string, type: 'success' | 'info' | 'warning' | 'error') => {
		// Create a simple notification
		const notification = document.createElement('div');
		notification.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 ${
			type === 'success' ? 'bg-green-500 text-white' :
			type === 'info' ? 'bg-blue-500 text-white' :
			type === 'warning' ? 'bg-yellow-500 text-white' :
			'bg-red-500 text-white'
		}`;
		notification.innerHTML = `
			<div class="font-semibold">${title}</div>
			<div class="text-sm">${message}</div>
		`;
		
		document.body.appendChild(notification);
		
		// Remove notification after 5 seconds
		setTimeout(() => {
			document.body.removeChild(notification);
		}, 5000);
	};

	const loadLiveOrders = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) { 
			setError('No business context available'); 
			setLoading(false); 
			return; 
		}
		
		try {
			setLoading(true);
			setError('');
			
			// Real API call to backend for live orders
			const response = await api.get(`/api/order/business/${context.businessId}/live`);
			setOrders(response.data as LiveOrder[]);
		} catch (e: any) {
			console.error('Failed to load live orders:', e);
			setError('Failed to load live orders');
		} finally {
			setLoading(false);
		}
	};

	const updateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
		try {
			// Real API call to backend
			await api.patch(`/api/order/${orderId}/status`, { status: newStatus });
			
			// Update local state
			setOrders(prev => prev.map(order => 
				order.id === orderId 
					? { ...order, status: newStatus }
					: order
			));
			
			showNotification('Status Updated', `Order #${orderId} status updated to ${newStatus}`, 'info');
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to update order status');
			showNotification('Error', 'Failed to update order status', 'error');
		}
	};

	const getStatusColor = (status: string) => {
		switch (status.toLowerCase()) {
			case 'pending': return 'bg-yellow-100 text-yellow-800';
			case 'in_progress': return 'bg-blue-100 text-blue-800';
			case 'ready': return 'bg-green-100 text-green-800';
			case 'completed': return 'bg-green-100 text-green-800';
			case 'cancelled': return 'bg-red-100 text-red-800';
			default: return 'bg-gray-100 text-gray-800';
		}
	};

	const formatTime = (dateString: string) => {
		return new Date(dateString).toLocaleTimeString('en-US', {
			hour: '2-digit',
			minute: '2-digit',
			hour12: true
		});
	};

	return (
		<ProtectedRoute>
			<div className="space-y-6">
				{/* Header with real-time status */}
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Live Orders</h1>
						<p className="text-gray-600 mt-1">
							Real-time order management
							{isRealtimeConnected && (
								<span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
									🟢 Live Updates
								</span>
							)}
						</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={loadLiveOrders}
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

				{/* Live Orders Grid */}
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
					{loading && (
						<div className="col-span-full flex items-center justify-center p-8">
							<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
							<span className="ml-2 text-gray-600">Loading live orders...</span>
						</div>
					)}
					
					{!loading && !error && orders.length === 0 && (
						<div className="col-span-full text-center py-12">
							<div className="text-6xl mb-4">📦</div>
							<h3 className="text-xl font-semibold text-gray-900 mb-2">No live orders</h3>
							<p className="text-gray-600">Waiting for new orders...</p>
						</div>
					)}
					
					{!loading && !error && orders.map((order) => (
						<div key={order.id} className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-md transition-shadow">
							<div className="flex items-center justify-between mb-4">
								<div>
									<h3 className="text-lg font-semibold text-gray-900">
										#{order.orderNumber}
									</h3>
									<p className="text-sm text-gray-500">
										{formatTime(order.timestamp)}
									</p>
								</div>
								<span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(order.status)}`}>
									{order.status}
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
										{order.orderItems.slice(0, 2).map(item => `${item.productName} (x${item.quantity})`).join(', ')}
										{order.orderItems.length > 2 && ` +${order.orderItems.length - 2} more`}
									</div>
								</div>
								
								<div>
									<p className="text-sm font-medium text-gray-700">Total</p>
									<p className="text-lg font-semibold text-gray-900">
										{format(order.amount)}
									</p>
								</div>
							</div>
							
							<div className="flex gap-2">
								{order.status === 'PENDING' && (
									<button
										onClick={() => updateOrderStatus(order.id, 'IN_PROGRESS')}
										className="flex-1 px-3 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
									>
										Start Preparing
									</button>
								)}
								
								{order.status === 'IN_PROGRESS' && (
									<button
										onClick={() => updateOrderStatus(order.id, 'READY')}
										className="flex-1 px-3 py-2 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors"
									>
										Mark Ready
									</button>
								)}
								
								<button
									onClick={() => updateOrderStatus(order.id, 'CANCELLED')}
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
