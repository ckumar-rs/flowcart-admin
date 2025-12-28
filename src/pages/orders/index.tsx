import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessContext } from '@/lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';

type OrderStatus = 'PENDING' | 'IN_PROGRESS' | 'READY' | 'COMPLETED' | 'CANCELLED' | 'REFUNDED';
type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

type OrderDto = {
	orderId: string;
	orderNumber: string;
	businessId: string;
	customerName: string;
	customerPhone: string;
	customerEmail?: string;
	orderStatus: string; // Changed from status: OrderStatus to match backend
	paymentStatus: string; // Changed from PaymentStatus enum to string to match backend
	totalAmount: number;
	orderItems: OrderItemDto[];
	createdAt: string;
	updatedAt: string;
};

type OrderItemDto = {
	orderItemId: string;
	productId: string;
	productName: string;
	quantity: number;
	unitPrice: number;
	totalPrice: number;
};

type OrderListDto = {
	orders: OrderDto[];
	totalCount: number;
	pageNumber: number;
	pageSize: number;
	totalPages: number;
};

export default function OrdersPage() {
	const [data, setData] = useState<OrderListDto | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [page, setPage] = useState(1);
	const [selectedOrder, setSelectedOrder] = useState<OrderDto | null>(null);
	const { format } = useCurrencyFormatter();
	const [showCancelModal, setShowCancelModal] = useState(false);
	const [showRefundModal, setShowRefundModal] = useState(false);
	const [cancelReason, setCancelReason] = useState('');
	const [refundAmount, setRefundAmount] = useState('');
	const [refundReason, setRefundReason] = useState('');
	const [statusFilter, setStatusFilter] = useState('all');
	const [businessContext, setBusinessContext] = useState<any>(null);

	useEffect(() => {
		const context = getCurrentBusinessContext();
		console.log('Business context in Orders page:', context);
		setBusinessContext(context);
		
		if (context?.businessId) {
			console.log('Loading orders with business ID:', context.businessId);
			loadOrders();
		} else {
			console.error('No business context available');
			setError('No business context available. Please log in again.');
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		if (businessContext?.businessId) {
			loadOrders();
		}
	}, [page, statusFilter, businessContext]);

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

	const loadOrders = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) { 
			setError('No business context available'); 
			setLoading(false); 
			return; 
		}
		
		try {
			setLoading(true);
			setError('');
			
			console.log('=== ORDERS API DEBUG ===');
			console.log('Business context:', context);
			console.log('Business ID:', context.businessId);
			console.log('API base URL:', process.env.NEXT_PUBLIC_API_BASE_URL || 'https://localhost:53898');
			
			const apiUrl = `/api/order/business/${context.businessId}?pageNumber=${page}&pageSize=20`;
			console.log('Full API URL:', apiUrl);
			
			// Check authentication token
			const token = localStorage.getItem('fc_token');
			console.log('Auth token exists:', !!token);
			if (token) {
				console.log('Token preview:', token.substring(0, 20) + '...');
			}
			
			// Real API call to backend - Fixed URL structure
			console.log('Making API call...');
			const response = await api.get(apiUrl);
			console.log('API call successful!');
			console.log('Response status:', response.status);
			console.log('Response data:', response.data);
			setData(response.data as OrderListDto);
		} catch (e: any) {
			console.error('=== API ERROR ===');
			console.error('Error object:', e);
			console.error('Error message:', e?.message);
			console.error('Error status:', e?.response?.status);
			console.error('Error status text:', e?.response?.statusText);
			console.error('Error data:', e?.response?.data);
			console.error('Error headers:', e?.response?.headers);
			
			let errorMessage = 'Failed to load orders';
			if (e?.response?.status === 401) {
				errorMessage = 'Authentication failed. Please log in again.';
			} else if (e?.response?.status === 403) {
				errorMessage = 'Access denied. You do not have permission to view orders.';
			} else if (e?.response?.status === 404) {
				errorMessage = 'Orders endpoint not found. Please check the API configuration.';
			} else if (e?.response?.data?.message) {
				errorMessage = e.response.data.message;
			} else if (e?.message) {
				errorMessage = e.message;
			}
			
			setError(errorMessage);
		} finally {
			setLoading(false);
		}
	};

	const cancelOrder = async (orderId: string, reason: string) => {
		try {
			await api.patch(`/api/order/${orderId}/cancel`, { reason });
			showNotification('Order Cancelled', `Order #${orderId} has been cancelled`, 'success');
			loadOrders(); // Refresh orders list
			setShowCancelModal(false);
			setCancelReason('');
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to cancel order');
			showNotification('Error', 'Failed to cancel order', 'error');
		}
	};

	const refundOrder = async (orderId: string, amount: string, reason: string) => {
		try {
			await api.patch(`/api/order/${orderId}/refund`, { 
				refundAmount: parseFloat(amount), 
				reason 
			});
			showNotification('Refund Processed', `Refund of $${amount} processed for order #${orderId}`, 'success');
			loadOrders(); // Refresh orders list
			setShowRefundModal(false);
			setRefundAmount('');
			setRefundReason('');
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to process refund');
			showNotification('Error', 'Failed to process refund', 'error');
		}
	};

	const getStatusColor = (status: string) => {
		switch (status.toUpperCase()) {
			case 'PENDING': return 'bg-yellow-100 text-yellow-800';
			case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800';
			case 'READY': return 'bg-green-100 text-green-800';
			case 'COMPLETED': return 'bg-green-100 text-green-800';
			case 'CANCELLED': return 'bg-red-100 text-red-800';
			case 'REFUNDED': return 'bg-purple-100 text-purple-800';
			default: return 'bg-gray-100 text-gray-800';
		}
	};

	const getPaymentStatusColor = (status: string) => {
		switch (status.toUpperCase()) {
			case 'PENDING': return 'bg-yellow-100 text-yellow-800';
			case 'PAID': return 'bg-green-100 text-green-800';
			case 'FAILED': return 'bg-red-100 text-red-800';
			case 'REFUNDED': return 'bg-purple-100 text-purple-800';
			default: return 'bg-gray-100 text-gray-800';
		}
	};

	const getFilteredOrders = () => {
		if (!data?.orders) return [];
		
		if (statusFilter === 'all') return data.orders;
		
		return data.orders.filter(order => order.orderStatus === statusFilter);
	};

	const filteredOrders = getFilteredOrders();

	return (
		<ProtectedRoute>
			<div className="space-y-6">
				{/* Header with real-time status */}
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Orders</h1>
						<p className="text-gray-600 mt-1">
							Manage customer orders and process refunds
						</p>
					</div>
					<div className="flex items-center gap-4">
						<select
							value={statusFilter}
							onChange={(e) => setStatusFilter(e.target.value)}
							className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						>
							<option value="all">All Orders</option>
							<option value="PENDING">Pending</option>
							<option value="IN_PROGRESS">In Progress</option>
							<option value="READY">Ready</option>
							<option value="COMPLETED">Completed</option>
							<option value="CANCELLED">Cancelled</option>
							<option value="REFUNDED">Refunded</option>
						</select>
						<button 
							onClick={loadOrders}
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

				{/* Orders Table */}
				<div className="bg-white shadow-sm rounded-lg overflow-hidden">
					{loading && (
						<div className="flex items-center justify-center p-8">
							<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
							<span className="ml-2 text-gray-600">Loading orders...</span>
						</div>
					)}
					
					{!loading && !error && (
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
											Items
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Total
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Status
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Payment
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Date
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Actions
										</th>
									</tr>
								</thead>
								<tbody className="bg-white divide-y divide-gray-200">
									{filteredOrders.map((order) => (
										<tr key={order.orderId} className="hover:bg-gray-50">
											<td className="px-6 py-4 whitespace-nowrap">
												<div>
													<div className="text-sm font-medium text-gray-900">
														#{order.orderNumber}
													</div>
													<div className="text-sm text-gray-500">
														ID: {order.orderId.slice(0, 8)}...
													</div>
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div>
													<div className="text-sm font-medium text-gray-900">
														{order.customerName}
													</div>
													<div className="text-sm text-gray-500">
														{order.customerPhone}
													</div>
													{order.customerEmail && (
														<div className="text-sm text-gray-500">
															{order.customerEmail}
														</div>
													)}
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm text-gray-900">
													{order.orderItems.length} items
												</div>
												<div className="text-sm text-gray-500">
													{order.orderItems.slice(0, 2).map(item => item.productName).join(', ')}
													{order.orderItems.length > 2 && '...'}
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm font-medium text-gray-900">
													{format(order.totalAmount)}
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(order.orderStatus)}`}>
													{order.orderStatus}
												</span>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPaymentStatusColor(order.paymentStatus)}`}>
													{order.paymentStatus}
												</span>
											</td>
											<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
												{new Date(order.createdAt).toLocaleDateString()}
												<br />
												<span className="text-gray-500">
													{new Date(order.createdAt).toLocaleTimeString()}
												</span>
											</td>
											<td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
												<div className="flex space-x-2">
													<button 
														onClick={() => setSelectedOrder(order)}
														className="text-blue-600 hover:text-blue-900 text-xs"
													>
														View
													</button>
													{order.orderStatus === 'PENDING' && (
														<button 
															onClick={() => {
																setSelectedOrder(order);
																setShowCancelModal(true);
															}}
															className="text-red-600 hover:text-red-900 text-xs"
														>
															Cancel
														</button>
													)}
													{order.paymentStatus === 'PAID' && (
														<button 
															onClick={() => {
																setSelectedOrder(order);
																setShowRefundModal(true);
															}}
															className="text-purple-600 hover:text-purple-900 text-xs"
														>
															Refund
														</button>
													)}
												</div>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</div>

				{/* Pagination */}
				{data && (
					<div className="flex items-center justify-between">
						<div className="text-sm text-gray-700">
							Showing {((data.pageNumber - 1) * data.pageSize) + 1} to {Math.min(data.pageNumber * data.pageSize, data.totalCount)} of {data.totalCount} orders
						</div>
						<div className="flex items-center gap-2">
							<button 
								disabled={page <= 1} 
								onClick={() => setPage(p => Math.max(1, p-1))} 
								className="px-3 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
							>
								Previous
							</button>
							<span className="px-3 py-2 text-sm text-gray-700">
								Page {data.pageNumber} of {data.totalPages}
							</span>
							<button 
								disabled={page >= data.totalPages} 
								onClick={() => setPage(p => Math.min(data.totalPages, p+1))} 
								className="px-3 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
							>
								Next
							</button>
						</div>
					</div>
				)}

				{/* Cancel Order Modal */}
				{showCancelModal && selectedOrder && (
					<div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
						<div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
							<div className="mt-3">
								<h3 className="text-lg font-medium text-gray-900 mb-4">Cancel Order</h3>
								<p className="text-sm text-gray-600 mb-4">
									Are you sure you want to cancel order #{selectedOrder.orderNumber}?
								</p>
								<div className="mb-4">
									<label className="block text-sm font-medium text-gray-700 mb-2">Reason for cancellation</label>
									<textarea
										value={cancelReason}
										onChange={(e) => setCancelReason(e.target.value)}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
										rows={3}
										placeholder="Enter reason for cancellation..."
									/>
								</div>
								<div className="flex justify-end space-x-3">
									<button
										onClick={() => {
											setShowCancelModal(false);
											setCancelReason('');
										}}
										className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
									>
										Cancel
									</button>
									<button
										onClick={() => cancelOrder(selectedOrder.orderId, cancelReason)}
										className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
									>
										Confirm Cancel
									</button>
								</div>
							</div>
						</div>
					</div>
				)}

				{/* Refund Order Modal */}
				{showRefundModal && selectedOrder && (
					<div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
						<div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
							<div className="mt-3">
								<h3 className="text-lg font-medium text-gray-900 mb-4">Process Refund</h3>
								<p className="text-sm text-gray-600 mb-4">
									Process refund for order #{selectedOrder.orderNumber}
								</p>
								<div className="mb-4">
									<label className="block text-sm font-medium text-gray-700 mb-2">Refund Amount</label>
									<input
										type="number"
										value={refundAmount}
										onChange={(e) => setRefundAmount(e.target.value)}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
										placeholder="Enter refund amount..."
										step="0.01"
										max={selectedOrder.totalAmount}
									/>
								</div>
								<div className="mb-4">
									<label className="block text-sm font-medium text-gray-700 mb-2">Reason for refund</label>
									<textarea
										value={refundReason}
										onChange={(e) => setRefundReason(e.target.value)}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
										rows={3}
										placeholder="Enter reason for refund..."
									/>
								</div>
								<div className="flex justify-end space-x-3">
									<button
										onClick={() => {
											setShowRefundModal(false);
											setRefundAmount('');
											setRefundReason('');
										}}
										className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
									>
										Cancel
									</button>
									<button
										onClick={() => refundOrder(selectedOrder.orderId, refundAmount, refundReason)}
										className="px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-md hover:bg-purple-700"
									>
										Process Refund
									</button>
								</div>
							</div>
						</div>
					</div>
				)}
			</div>
		</ProtectedRoute>
	);
}
