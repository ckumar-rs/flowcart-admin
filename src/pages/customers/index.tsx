import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessContext } from '@/lib/api';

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

type CustomerListDto = {
	customers: CustomerDto[];
	totalCount: number;
	pageNumber: number;
	pageSize: number;
	totalPages: number;
};

export default function CustomersPage() {
	const router = useRouter();
	const [data, setData] = useState<CustomerListDto | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [page, setPage] = useState(1);
	const [searchTerm, setSearchTerm] = useState('');
	const [businessContext, setBusinessContext] = useState<any>(null);
	const [deleting, setDeleting] = useState<string | null>(null);

	useEffect(() => {
		const context = getCurrentBusinessContext();
		setBusinessContext(context);
		
		if (context?.businessId) {
			loadCustomers();
		}
	}, []);

	const loadCustomers = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) { 
			setError('No business context available'); 
			setLoading(false); 
			return; 
		}
		
		setLoading(true);
		setError('');
		try {
			const searchParam = searchTerm ? `&searchTerm=${encodeURIComponent(searchTerm)}` : '';
			const res = await api.get(`/api/customer/business/${context.businessId}?pageNumber=${page}&pageSize=20${searchParam}`);
			const customerListData = res.data as CustomerListDto;
			
			// Filter out deleted customers
			const filteredCustomers = customerListData.customers?.filter(c => c.status !== 'DELETED') || [];
			setData({
				...customerListData,
				customers: filteredCustomers,
				totalCount: filteredCustomers.length
			});
		} catch (e: any) {
			setError(e?.response?.data?.message || 'Failed to load customers');
		} finally {
			setLoading(false);
		}
	};

	const handleDelete = async (customerId: string) => {
		if (!window.confirm('Are you sure you want to delete this customer? This action cannot be undone.')) {
			return;
		}
		
		const businessId = getCurrentBusinessContext()?.businessId;
		if (!businessId) {
			alert('No business context available');
			return;
		}
		
		setDeleting(customerId);
		try {
			await api.delete(`/api/customer/${customerId}?businessId=${businessId}`);
			await loadCustomers();
		} catch (e: any) {
			console.error('Delete error:', e);
			const errorMsg = e?.response?.data?.message || e?.response?.data || e?.message || 'Failed to delete customer';
			alert(typeof errorMsg === 'string' ? errorMsg : JSON.stringify(errorMsg));
		} finally {
			setDeleting(null);
		}
	};

	useEffect(() => {
		if (businessContext?.businessId) {
			loadCustomers();
		}
	}, [page, searchTerm, businessContext]);

	const handleSearch = (e: React.FormEvent) => {
		e.preventDefault();
		setPage(1);
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case 'ACTIVE': return 'bg-green-100 text-green-800';
			case 'INACTIVE': return 'bg-red-100 text-red-800';
			default: return 'bg-gray-100 text-gray-800';
		}
	};

	return (
		<ProtectedRoute>
			<div className="space-y-6">
				{/* Header */}
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Customer Management</h1>
						<p className="text-gray-600 mt-1">Manage your customer database</p>
					</div>
					<div className="flex items-center gap-4">
						<Link 
							href="/customers/new"
							className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-2"
						>
							<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
							</svg>
							New Customer
						</Link>
						<button 
							onClick={loadCustomers}
							className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors inline-flex items-center gap-2"
						>
							<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
							</svg>
							Refresh
						</button>
					</div>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
					<div className="bg-white p-6 rounded-lg shadow-sm border">
						<div className="flex items-center">
							<div className="p-2 bg-blue-100 rounded-lg">
								<svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
								</svg>
							</div>
							<div className="ml-4">
								<p className="text-sm font-medium text-gray-600">Total Customers</p>
								<p className="text-2xl font-semibold text-gray-900">{data?.totalCount || 0}</p>
							</div>
						</div>
					</div>

					<div className="bg-white p-6 rounded-lg shadow-sm border">
						<div className="flex items-center">
							<div className="p-2 bg-green-100 rounded-lg">
								<svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
								</svg>
							</div>
							<div className="ml-4">
								<p className="text-sm font-medium text-gray-600">Active Customers</p>
								<p className="text-2xl font-semibold text-gray-900">
									{data?.customers?.filter(c => c.status === 'ACTIVE').length || 0}
								</p>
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
								<p className="text-sm font-medium text-gray-600">New This Month</p>
								<p className="text-2xl font-semibold text-gray-900">
									{data?.customers?.filter(c => {
										const createdAt = new Date(c.createdAt);
										const now = new Date();
										return createdAt.getMonth() === now.getMonth() && 
											   createdAt.getFullYear() === now.getFullYear();
									}).length || 0}
								</p>
							</div>
						</div>
					</div>

					<div className="bg-white p-6 rounded-lg shadow-sm border">
						<div className="flex items-center">
							<div className="p-2 bg-purple-100 rounded-lg">
								<svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
								</svg>
							</div>
							<div className="ml-4">
								<p className="text-sm font-medium text-gray-600">VIP Customers</p>
								<p className="text-2xl font-semibold text-gray-900">
									{data?.customers?.filter(c => c.status === 'ACTIVE').length || 0}
								</p>
							</div>
						</div>
					</div>
				</div>

				{/* Search Bar */}
				<div className="bg-white p-4 rounded-lg shadow-sm border">
					<form onSubmit={handleSearch} className="flex gap-2">
						<input
							type="text"
							placeholder="Search customers by name, email, or phone..."
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							className="flex-1 border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						/>
						<button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
							Search
						</button>
					</form>
				</div>

				{/* Customers Table */}
				<div className="bg-white shadow-sm rounded-lg overflow-hidden">
					{loading && (
						<div className="flex items-center justify-center p-8">
							<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
							<span className="ml-2 text-gray-600">Loading customers...</span>
						</div>
					)}
					
					{error && (
						<div className="p-4 bg-red-50 border border-red-200 rounded-lg">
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
					
					{!loading && !error && (
						<div className="overflow-x-auto">
							<table className="min-w-full divide-y divide-gray-200">
								<thead className="bg-gray-50">
									<tr>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Customer
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Contact
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Location
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Status
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Created
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Actions
										</th>
									</tr>
								</thead>
								<tbody className="bg-white divide-y divide-gray-200">
									{data?.customers?.map((customer) => (
										<tr key={customer.customerId} className="hover:bg-gray-50">
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm font-medium text-gray-900">
													{`${customer.firstName} ${customer.lastName}`}
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div>
													<div className="text-sm text-gray-900">{customer.mobileNumber}</div>
													{customer.email && (
														<div className="text-sm text-gray-500">{customer.email}</div>
													)}
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm text-gray-900">
													{customer.city && customer.state ? `${customer.city}, ${customer.state}` : 'Not specified'}
												</div>
												{customer.address && (
													<div className="text-sm text-gray-500">{customer.address}</div>
												)}
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(customer.status)}`}>
													{customer.status}
												</span>
											</td>
											<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
												{new Date(customer.createdAt).toLocaleDateString()}
											</td>
											<td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
												<div className="flex space-x-2">
													<Link 
														href={`/customers/${customer.customerId}`}
														className="text-blue-600 hover:text-blue-900 text-xs"
													>
														View
													</Link>
													<Link 
														href={`/customers/${customer.customerId}/edit`}
														className="text-green-600 hover:text-green-900 text-xs"
													>
														Edit
													</Link>
													<button 
														onClick={() => handleDelete(customer.customerId)}
														disabled={deleting === customer.customerId}
														className="text-red-600 hover:text-red-900 text-xs disabled:opacity-50"
													>
														{deleting === customer.customerId ? 'Deleting...' : 'Delete'}
													</button>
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
							Showing {((data.pageNumber - 1) * data.pageSize) + 1} to {Math.min(data.pageNumber * data.pageSize, data.totalCount)} of {data.totalCount} customers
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
			</div>
		</ProtectedRoute>
	);
}
