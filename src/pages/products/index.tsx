import Link from 'next/link';
import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessContext } from '@/lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';
import type { ProductListDto } from '@/lib/types';

export default function ProductsPage() {
	const [data, setData] = useState<ProductListDto | null>(null);
	const [loading, setLoading] = useState(true);
	const { format } = useCurrencyFormatter();
	const [error, setError] = useState('');
	const [message, setMessage] = useState('');
	const [page, setPage] = useState(1);
	const [businessContext, setBusinessContext] = useState<any>(null);
	const [actionLoading, setActionLoading] = useState<{[key: string]: boolean}>({});

	useEffect(() => {
		const context = getCurrentBusinessContext();
		setBusinessContext(context);
		
		if (context?.businessId) {
			loadProducts();
		}
	}, []);

	useEffect(() => {
		if (businessContext?.businessId) {
			loadProducts();
		}
	}, [page, businessContext]);

	const loadProducts = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) { 
			setError('No business context available'); 
			setLoading(false); 
			return; 
		}
		
		setLoading(true);
		setError('');
		try {
			// Fetch all products for the business
			const res = await api.get(`/api/product/business/${context.businessId}?pageNumber=${page}&pageSize=20`);
			const productListData = res.data as ProductListDto;
			
			console.log('Loaded products:', productListData);
			
			// Client-side filtering to exclude deleted products only
			const filteredProducts = productListData.products?.filter(p => {
				const isDeleted = p.status === 'DELETED';
				console.log(`Product ${p.name}: status=${p.status}, isDeleted=${isDeleted}`);
				return !isDeleted;
			}) || [];
			
			console.log('Filtered products:', filteredProducts.length, 'of', productListData.products?.length);
			
			setData({
				...productListData,
				products: filteredProducts,
				totalCount: filteredProducts.length
			});
		} catch (e: any) {
			console.error('Load products error:', e);
			setError(e?.response?.data || 'Failed to load products');
		} finally {
			setLoading(false);
		}
	};

	const onDelete = async (productId: string) => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) {
			setError('No business context available');
			return;
		}
		if (!confirm('Delete this product?')) return;
		
		setActionLoading(prev => ({...prev, [`delete-${productId}`]: true}));
		setError('');
		setMessage('');
		
		try {
			console.log('Deleting product:', productId, 'for business:', context.businessId);
			const response = await api.delete(`/api/product/${productId}?businessId=${context.businessId}`);
			console.log('Delete response:', response);
			
			// Immediately remove from local state for instant UI feedback
			if (response.status === 204 && data?.products) {
				const updatedProducts = data.products.filter(p => p.productId !== productId);
				setData(prev => prev ? {
					...prev,
					products: updatedProducts,
					totalCount: Math.max(0, (prev.totalCount ?? updatedProducts.length) - 1)
				} : prev);
			}
			
			// Also reload from server to ensure consistency
			setTimeout(async () => {
				await loadProducts();
			}, 500);
			
			setMessage('Product deleted successfully');
			setTimeout(() => setMessage(''), 3000);
		} catch (e: any) {
			console.error('Delete error:', e);
			const errorMsg = e?.response?.data?.message || e?.response?.data || e?.message || 'Delete failed';
			setError(errorMsg);
			setTimeout(() => setError(''), 5000);
		} finally {
			setActionLoading(prev => ({...prev, [`delete-${productId}`]: false}));
		}
	};

	const onToggleAvailability = async (productId: string) => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) {
			setError('No business context available');
			return;
		}
		
		setActionLoading(prev => ({...prev, [`availability-${productId}`]: true}));
		setError('');
		setMessage('');
		
		try {
			console.log('Toggling availability for product:', productId, 'for business:', context.businessId);
			const response = await api.patch(`/api/product/${productId}/toggle-availability?businessId=${context.businessId}`);
			console.log('Toggle availability response:', response);
			
			await loadProducts(); // This should refresh the UI
			setMessage('Product availability updated');
			setTimeout(() => setMessage(''), 3000);
		} catch (e: any) {
			console.error('Toggle availability error:', e);
			const errorMsg = e?.response?.data?.message || e?.response?.data || e?.message || 'Toggle availability failed';
			setError(errorMsg);
			setTimeout(() => setError(''), 5000);
		} finally {
			setActionLoading(prev => ({...prev, [`availability-${productId}`]: false}));
		}
	};

	const onToggleStatus = async (productId: string) => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) {
			setError('No business context available');
			return;
		}
		
		setActionLoading(prev => ({...prev, [`status-${productId}`]: true}));
		setError('');
		setMessage('');
		
		try {
			console.log('Toggling status for product:', productId, 'for business:', context.businessId);
			const response = await api.patch(`/api/product/${productId}/toggle-status?businessId=${context.businessId}`);
			console.log('Toggle status response:', response);
			
			await loadProducts(); // This should refresh the UI
			setMessage('Product status updated');
			setTimeout(() => setMessage(''), 3000);
		} catch (e: any) {
			console.error('Toggle status error:', e);
			const errorMsg = e?.response?.data?.message || e?.response?.data || e?.message || 'Toggle status failed';
			setError(errorMsg);
			setTimeout(() => setError(''), 5000);
		} finally {
			setActionLoading(prev => ({...prev, [`status-${productId}`]: false}));
		}
	};

	return (
		<ProtectedRoute>
			<div className="min-h-screen bg-gray-50 py-8">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					{/* Header */}
					<div className="flex items-center justify-between mb-8">
						<div>
							<h1 className="text-3xl font-bold text-gray-900">Products</h1>
							<p className="text-gray-600 mt-1">Manage your product catalog</p>
						</div>
						<Link 
							href="/products/new" 
							className="inline-flex items-center px-4 py-2 bg-black text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors duration-200 shadow-sm"
						>
							<svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
							</svg>
							New Product
						</Link>
					</div>

					{/* Alerts */}
					{error && (
						<div className="mb-6 rounded-lg bg-red-50 border border-red-200 p-4">
							<div className="flex">
								<svg className="w-5 h-5 text-red-400 mr-3 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
									<path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
								</svg>
								<div>
									<h3 className="text-sm font-medium text-red-800">Error</h3>
									<p className="text-sm text-red-700 mt-1">{error}</p>
								</div>
							</div>
						</div>
					)}

					{message && (
						<div className="mb-6 rounded-lg bg-green-50 border border-green-200 p-4">
							<div className="flex">
								<svg className="w-5 h-5 text-green-400 mr-3 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
									<path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
								</svg>
								<div>
									<h3 className="text-sm font-medium text-green-800">Success</h3>
									<p className="text-sm text-green-700 mt-1">{message}</p>
								</div>
							</div>
						</div>
					)}

					{/* Products Table */}
					<div className="bg-white shadow-sm rounded-lg border border-gray-200 overflow-hidden">
						{loading && (
							<div className="flex items-center justify-center p-12">
								<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div>
								<span className="ml-3 text-gray-600">Loading products...</span>
							</div>
						)}

						{!loading && (!data?.products || data.products.length === 0) && (
							<div className="text-center py-12">
								<svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
								</svg>
								<h3 className="mt-4 text-lg font-medium text-gray-900">No products</h3>
								<p className="mt-2 text-gray-500">Get started by creating your first product.</p>
								<div className="mt-6">
									<Link 
										href="/products/new" 
										className="inline-flex items-center px-4 py-2 bg-black text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors duration-200"
									>
										<svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
										</svg>
										Create Product
									</Link>
								</div>
							</div>
						)}

						{!loading && data?.products && data.products.length > 0 && (
							<div className="overflow-x-auto">
								<table className="min-w-full divide-y divide-gray-200">
									<thead className="bg-gray-50">
										<tr>
											<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
											<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
											<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
											<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Availability</th>
											<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
											<th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
										</tr>
									</thead>
									<tbody className="bg-white divide-y divide-gray-200">
										{data.products.map((p) => (
											<tr key={p.productId} className="hover:bg-gray-50 transition-colors duration-150">
												<td className="px-6 py-4 whitespace-nowrap">
													<div className="flex items-center">
														<div className="flex-shrink-0 h-10 w-10">
															<div className="h-10 w-10 rounded-lg bg-gray-200 flex items-center justify-center">
																<svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																	<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
																</svg>
															</div>
														</div>
														<div className="ml-4">
															<div className="text-sm font-medium text-gray-900">{p.name}</div>
															<div className="text-sm text-gray-500">ID: {p.productId.slice(0, 8)}...</div>
														</div>
													</div>
												</td>
												<td className="px-6 py-4 whitespace-nowrap">
													<div className="text-sm font-medium text-gray-900">{format(p.price)}</div>
												</td>
												<td className="px-6 py-4 whitespace-nowrap">
													<span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
														p.status === 'ACTIVE' 
															? 'bg-green-100 text-green-800' 
															: 'bg-gray-100 text-gray-800'
													}`}>
														{p.status}
													</span>
												</td>
												<td className="px-6 py-4 whitespace-nowrap">
													<span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
														p.isAvailable 
															? 'bg-blue-100 text-blue-800' 
															: 'bg-yellow-100 text-yellow-800'
													}`}>
														{p.isAvailable ? 'Available' : 'Unavailable'}
													</span>
												</td>
												<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
													{new Date(p.createdAt).toLocaleDateString()}
												</td>
												<td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
													<div className="flex gap-2 justify-end">
														<Link 
															href={`/products/${p.productId}/edit`} 
															className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 transition-colors duration-150"
														>
															<svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
															</svg>
															Edit
														</Link>
														<button 
															onClick={() => onToggleAvailability(p.productId)} 
															disabled={actionLoading[`availability-${p.productId}`]}
															className={`inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${
																p.isAvailable 
																	? 'text-yellow-700 bg-yellow-100 border border-yellow-300 hover:bg-yellow-200' 
																	: 'text-blue-700 bg-blue-100 border border-blue-300 hover:bg-blue-200'
															}`}
														>
															{actionLoading[`availability-${p.productId}`] ? (
																<>
																	<div className="animate-spin rounded-full h-3 w-3 border-b border-current mr-1"></div>
																	Updating...
																</>
															) : (
																<>
																	<svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																		<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={p.isAvailable ? "M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" : "M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"} />
																	</svg>
																	{p.isAvailable ? 'Hide' : 'Show'}
																</>
															)}
														</button>
														<button 
															onClick={() => onToggleStatus(p.productId)} 
															disabled={actionLoading[`status-${p.productId}`]}
															className={`inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${
																p.status === 'ACTIVE' 
																	? 'text-gray-700 bg-gray-100 border border-gray-300 hover:bg-gray-200' 
																	: 'text-green-700 bg-green-100 border border-green-300 hover:bg-green-200'
															}`}
														>
															{actionLoading[`status-${p.productId}`] ? (
																<>
																	<div className="animate-spin rounded-full h-3 w-3 border-b border-current mr-1"></div>
																	Updating...
																</>
															) : (
																<>
																	<svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																		<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={p.status === 'ACTIVE' ? "M10 14L5 9m0 0l5-5m-5 5h14" : "M9 12l2 2 4-4"} />
																	</svg>
																	{p.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
																</>
															)}
														</button>
														<button 
															onClick={() => onDelete(p.productId)} 
															disabled={actionLoading[`delete-${p.productId}`]}
															className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-red-700 bg-red-100 border border-red-300 rounded-md hover:bg-red-200 transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
														>
															{actionLoading[`delete-${p.productId}`] ? (
																<>
																	<div className="animate-spin rounded-full h-3 w-3 border-b border-current mr-1"></div>
																	Deleting...
																</>
															) : (
																<>
																	<svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																		<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
																	</svg>
																	Delete
																</>
															)}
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
					{data && data.totalPages > 1 && (
						<div className="bg-white px-4 py-3 border border-gray-200 rounded-lg mt-6 flex items-center justify-between">
							<div className="flex-1 flex justify-between sm:hidden">
								<button 
									disabled={page <= 1} 
									onClick={() => setPage(p => Math.max(1, p-1))} 
									className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
								>
									Previous
								</button>
								<button 
									disabled={data.pageNumber >= data.totalPages} 
									onClick={() => setPage(p => p+1)} 
									className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
								>
									Next
								</button>
							</div>
							<div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
								<div>
									<p className="text-sm text-gray-700">
										Showing page <span className="font-medium">{data.pageNumber}</span> of{' '}
								<span className="font-medium">{data.totalPages}</span> ({data.totalCount} total items)
									</p>
								</div>
								<div>
									<nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
										<button
											disabled={page <= 1}
											onClick={() => setPage(p => Math.max(1, p-1))}
											className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
										>
											<svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
												<path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
											</svg>
										</button>
										<span className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
											{data.pageNumber}
										</span>
										<button
											disabled={data.pageNumber >= data.totalPages}
											onClick={() => setPage(p => p+1)}
											className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
										>
											<svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
												<path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
											</svg>
										</button>
									</nav>
								</div>
							</div>
						</div>
					)}
				</div>
			</div>
		</ProtectedRoute>
	);
}
