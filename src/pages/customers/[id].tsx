import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessContext } from '@/lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';

type CustomerDto = {
	customerId: string;
	businessId: string;
	firstName: string;
	lastName: string;
	mobileNumber: string;
	email?: string;
	address?: string;
	city?: string;
	state?: string;
	postalCode?: string;
	country?: string;
	dateOfBirth?: string;
	gender?: string;
	status: string;
	totalSpent: number;
	totalOrders: number;
	lastOrderDate: string;
	createdAt: string;
	updatedAt: string;
};

type OrderDto = {
	orderId: string;
	orderNumber: string;
	orderType: string;
	status: string;
	paymentStatus: string;
	totalAmount: number;
	orderDate: string;
};

export default function CustomerProfilePage() {
	const router = useRouter();
	const { id } = router.query;
	const [customer, setCustomer] = useState<CustomerDto | null>(null);
	const [orders, setOrders] = useState<OrderDto[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const { format } = useCurrencyFormatter();

	useEffect(() => {
		if (!id) return;

		const loadCustomerData = async () => {
			const context = getCurrentBusinessContext();
			if (!context?.businessId) {
				setError('No business context available');
				setLoading(false);
				return;
			}

			setLoading(true);
			setError('');
			try {
				// Load customer details
				const customerRes = await api.get(`/api/customer/${id}?businessId=${context.businessId}`);
				console.log('Loaded customer:', customerRes.data);
				setCustomer(customerRes.data);

				// Load customer orders
				const ordersRes = await api.get(`/api/order/business/${context.businessId}?customerId=${id}&pageSize=50`);
				setOrders(ordersRes.data.orders || []);
			} catch (e: any) {
				console.error('Failed to load customer:', e);
				setError(e?.response?.data || 'Failed to load customer data');
			} finally {
				setLoading(false);
			}
		};

		loadCustomerData();
	}, [id]);

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading customer data...</p>
				</div>
			</div>
		);
	}

	if (error || !customer) {
		return (
			<ProtectedRoute>
				<div className="text-center p-4 text-red-600">
					{error || 'Customer not found'}
				</div>
			</ProtectedRoute>
		);
	}

	const getStatusColor = (status: string) => {
		switch (status) {
			case 'ACTIVE': return 'bg-green-100 text-green-800';
			case 'INACTIVE': return 'bg-red-100 text-red-800';
			default: return 'bg-gray-100 text-gray-800';
		}
	};

	const getOrderStatusColor = (status: string) => {
		switch (status) {
			case 'PENDING': return 'bg-yellow-100 text-yellow-800';
					case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800';
		case 'READY': return 'bg-green-100 text-green-800';
		case 'COMPLETED': return 'bg-gray-100 text-gray-800';
			case 'CANCELLED': return 'bg-red-100 text-red-800';
			default: return 'bg-gray-100 text-gray-800';
		}
	};

	return (
		<ProtectedRoute>
			<div className="max-w-6xl mx-auto">
				<div className="mb-4">
					<button 
						onClick={() => router.back()} 
						className="text-blue-600 hover:text-blue-800 mb-4 inline-flex items-center gap-2"
					>
						<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
						</svg>
						Back to Customers
					</button>
				</div>

				{/* Customer Header */}
				<div className="bg-white border rounded-lg shadow-sm p-6 mb-6">
					<div className="flex items-center justify-between mb-6">
						<div>
							<h1 className="text-3xl font-bold text-gray-900">{`${customer.firstName} ${customer.lastName}`}</h1>
							<p className="text-gray-600 mt-1">Customer ID: {customer.customerId}</p>
						</div>
						<div className="flex items-center gap-3">
							<span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(customer.status)}`}>
								{customer.status}
							</span>
							<button
								onClick={() => router.push(`/customers/${customer.customerId}/edit`)}
								className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
							>
								Edit Customer
							</button>
						</div>
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
						<div className="bg-gray-50 p-4 rounded-lg">
							<h3 className="font-semibold text-lg mb-3 text-gray-900">Contact Information</h3>
							<div className="space-y-2 text-sm">
								<div className="flex">
									<strong className="w-32 text-gray-600">Mobile:</strong> 
									<span className="text-gray-900">{customer.mobileNumber}</span>
								</div>
								<div className="flex">
									<strong className="w-32 text-gray-600">Email:</strong> 
									<span className="text-gray-900">{customer.email || 'Not provided'}</span>
								</div>
								{customer.dateOfBirth && (
									<div className="flex">
										<strong className="w-32 text-gray-600">Date of Birth:</strong> 
										<span className="text-gray-900">{new Date(customer.dateOfBirth).toLocaleDateString()}</span>
									</div>
								)}
								{customer.gender && (
									<div className="flex">
										<strong className="w-32 text-gray-600">Gender:</strong> 
										<span className="text-gray-900">{customer.gender}</span>
									</div>
								)}
							</div>
						</div>

						<div className="bg-gray-50 p-4 rounded-lg">
							<h3 className="font-semibold text-lg mb-3 text-gray-900">Address</h3>
							<div className="space-y-1 text-sm text-gray-900">
								{customer.address ? (
									<>
										<div>{customer.address}</div>
										{(customer.city || customer.state || customer.postalCode) && (
											<div>
												{customer.city && customer.city}
												{customer.city && customer.state && ', '}
												{customer.state && customer.state}
												{customer.postalCode && ` ${customer.postalCode}`}
											</div>
										)}
										{customer.country && <div>{customer.country}</div>}
									</>
								) : (
									<p className="text-gray-500">No address provided</p>
								)}
							</div>
						</div>
					</div>

					<div className="mt-6 pt-6 border-t">
						<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
							<div className="text-center p-4 bg-blue-50 rounded-lg">
								<div className="text-2xl font-bold text-blue-600">{customer.totalOrders}</div>
								<div className="text-sm text-gray-600">Total Orders</div>
							</div>
							<div className="text-center p-4 bg-green-50 rounded-lg">
								<div className="text-2xl font-bold text-green-600">{format(customer.totalSpent)}</div>
								<div className="text-sm text-gray-600">Total Spent</div>
							</div>
							<div className="text-center p-4 bg-purple-50 rounded-lg">
								<div className="text-sm font-medium text-purple-600">
									{customer.lastOrderDate ? new Date(customer.lastOrderDate).toLocaleDateString() : 'No orders yet'}
								</div>
								<div className="text-sm text-gray-600">Last Order</div>
							</div>
						</div>
					</div>

					<div className="mt-4 text-sm text-gray-500">
						Member since: {new Date(customer.createdAt).toLocaleDateString()}
					</div>
				</div>

				{/* Order History */}
				<div className="bg-white border rounded-md overflow-hidden">
					<div className="p-4 border-b bg-gray-50">
						<h2 className="font-semibold">Order History ({orders.length} orders)</h2>
					</div>
					
					{orders.length === 0 ? (
						<div className="p-4 text-center text-gray-500">
							No orders found for this customer
						</div>
					) : (
						<table className="w-full text-sm">
							<thead className="bg-gray-50 text-left">
								<tr>
									<th className="p-2">Order #</th>
									<th className="p-2">Date</th>
									<th className="p-2">Type</th>
									<th className="p-2">Status</th>
									<th className="p-2">Payment</th>
									<th className="p-2">Amount</th>
									<th className="p-2">Actions</th>
								</tr>
							</thead>
							<tbody>
								{orders.map((order) => (
									<tr key={order.orderId} className="border-t hover:bg-gray-50">
										<td className="p-2 font-medium">{order.orderNumber}</td>
										<td className="p-2">{new Date(order.orderDate).toLocaleDateString()}</td>
										<td className="p-2">{order.orderType}</td>
										<td className="p-2">
											<span className={`px-2 py-1 rounded-full text-xs ${getOrderStatusColor(order.status)}`}>
												{order.status}
											</span>
										</td>
										<td className="p-2">
											<span className={`px-2 py-1 rounded-full text-xs ${
												order.paymentStatus === 'PAID' 
													? 'bg-green-100 text-green-800' 
													: 'bg-yellow-100 text-yellow-800'
											}`}>
												{order.paymentStatus}
											</span>
										</td>
										<td className="p-2 font-medium">{format(order.totalAmount)}</td>
										<td className="p-2">
											<button className="text-blue-600 hover:text-blue-800 text-xs">View</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					)}
				</div>

				{/* Summary Stats */}
				{orders.length > 0 && (
					<div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
						<div className="bg-white border rounded-lg shadow-sm p-4">
							<div className="text-sm text-gray-600">Total Orders</div>
							<div className="text-2xl font-semibold">{orders.length}</div>
						</div>
						<div className="bg-white border rounded-lg shadow-sm p-4">
							<div className="text-sm text-gray-600">Total Spent</div>
							<div className="text-2xl font-semibold text-green-600">
								{format(orders.reduce((sum, order) => sum + order.totalAmount, 0))}
							</div>
						</div>
						<div className="bg-white border rounded-lg shadow-sm p-4">
							<div className="text-sm text-gray-600">Average Order</div>
							<div className="text-2xl font-semibold text-blue-600">
								{format(orders.reduce((sum, order) => sum + order.totalAmount, 0) / orders.length)}
							</div>
						</div>
						<div className="bg-white border rounded-lg shadow-sm p-4">
							<div className="text-sm text-gray-600">Last Order</div>
							<div className="text-2xl font-semibold text-purple-600">
								{new Date(Math.max(...orders.map(o => new Date(o.orderDate).getTime()))).toLocaleDateString()}
							</div>
						</div>
					</div>
				)}
			</div>
		</ProtectedRoute>
	);
}
