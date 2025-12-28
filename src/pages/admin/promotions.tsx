import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessContext } from '@/lib/api';

type PromotionDto = {
	promotionId: string;
	businessId: string;
	promotionCode: string;
	promotionName: string;
	description: string;
	discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
	discountValue: number;
	minimumOrderAmount: number;
	maximumDiscountAmount?: number;
	usageLimit: number;
	usageCount: number;
	isActive: boolean;
	validFrom: string;
	validTo: string;
	createdAt: string;
	updatedAt: string;
};

type PromotionListDto = {
	promotions: PromotionDto[];
	totalCount: number;
	pageNumber: number;
	pageSize: number;
	totalPages: number;
};

export default function PromotionsPage() {
	const router = useRouter();
	const [promotions, setPromotions] = useState<PromotionDto[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [deleting, setDeleting] = useState<string | null>(null);
	const [filter, setFilter] = useState('all'); // all, active, inactive, expired
	const [businessContext, setBusinessContext] = useState<any>(null);

	useEffect(() => {
		const context = getCurrentBusinessContext();
		setBusinessContext(context);
		
		if (context?.businessId) {
			loadPromotions();
		}
	}, []);

	const loadPromotions = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) { 
			setError('No business context available'); 
			setLoading(false); 
			return; 
		}
		
		try {
			setLoading(true);
			setError('');
			
			const response = await api.get(`/api/promotion/business/${context.businessId}?pageSize=100`);
			const data = response.data as PromotionListDto;
			
			// Handle both PromotionListDto and array responses
			if (data.promotions) {
				setPromotions(data.promotions);
			} else if (Array.isArray(data)) {
				setPromotions(data as any);
			} else {
				setPromotions([]);
			}
		} catch (e: any) {
			console.error('Error loading promotions:', e);
			
			if (e?.response?.status === 404) {
				setPromotions([]);
				setError('');
			} else {
				setError(e?.response?.data?.message || 'Failed to load promotions');
			}
		} finally {
			setLoading(false);
		}
	};

	const handleDelete = async (promotionId: string) => {
		if (!window.confirm('Are you sure you want to delete this promotion?')) {
			return;
		}
		
		const businessId = getCurrentBusinessContext()?.businessId;
		if (!businessId) {
			alert('No business context available');
			return;
		}
		
		setDeleting(promotionId);
		try {
			await api.delete(`/api/promotion/${promotionId}?businessId=${businessId}`);
			await loadPromotions();
		} catch (e: any) {
			console.error('Delete error:', e);
			const errorMessage = e?.response?.data?.message || e?.response?.data || e?.message || 'Failed to delete promotion';
			alert(`Error: ${errorMessage}`);
		} finally {
			setDeleting(null);
		}
	};

	const handleEdit = (promotionId: string) => {
		router.push(`/admin/promotions/${promotionId}/edit`);
	};

	const togglePromotionStatus = async (promotionId: string) => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) {
			setError('No business context available');
			return;
		}
		
		try {
			await api.patch(`/api/promotion/${promotionId}/toggle?businessId=${context.businessId}`);
			await loadPromotions();
		} catch (e: any) {
			setError(e?.response?.data?.message || 'Failed to update promotion status');
		}
	};

	const getFilteredPromotions = () => {
		const now = new Date();
		return promotions.filter(promotion => {
			const validFrom = new Date(promotion.validFrom);
			const validTo = new Date(promotion.validTo);
			
			switch (filter) {
				case 'active':
					return promotion.isActive && now >= validFrom && now <= validTo;
				case 'inactive':
					return !promotion.isActive;
				case 'expired':
					return now > validTo;
				default:
					return true;
			}
		});
	};

	const filteredPromotions = getFilteredPromotions();

	if (loading) {
		return (
			<ProtectedRoute>
				<div className="min-h-screen flex items-center justify-center">
					<div className="text-center">
						<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
						<p className="mt-4 text-gray-600">Loading promotions...</p>
					</div>
				</div>
			</ProtectedRoute>
		);
	}

	return (
		<ProtectedRoute requiredRole="BUSINESS_ADMIN">
			<div className="space-y-6">
				{/* Header */}
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Promotion Management</h1>
						<p className="text-gray-600 mt-1">Manage discount codes and promotions</p>
					</div>
					<div className="flex items-center gap-4">
						<Link href="/admin/promotions/new">
							<button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
								➕ New Promotion
							</button>
						</Link>
						<button 
							onClick={loadPromotions}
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

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
					<div className="bg-white p-6 rounded-lg shadow-sm border">
						<div className="flex items-center">
							<div className="p-2 bg-blue-100 rounded-lg">
								<svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
								</svg>
							</div>
							<div className="ml-4">
								<p className="text-sm font-medium text-gray-600">Total Promotions</p>
								<p className="text-2xl font-semibold text-gray-900">{promotions.length}</p>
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
								<p className="text-sm font-medium text-gray-600">Active Promotions</p>
								<p className="text-2xl font-semibold text-gray-900">
									{promotions.filter(p => p.isActive).length}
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
								<p className="text-sm font-medium text-gray-600">Total Usage</p>
								<p className="text-2xl font-semibold text-gray-900">
									{promotions.reduce((sum, p) => sum + p.usageCount, 0)}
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
								<p className="text-sm font-medium text-gray-600">Expired</p>
								<p className="text-2xl font-semibold text-gray-900">
									{promotions.filter(p => new Date() > new Date(p.validTo)).length}
								</p>
							</div>
						</div>
					</div>
				</div>

				{/* Filter Tabs */}
				<div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
					<button
						onClick={() => setFilter('all')}
						className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
							filter === 'all' 
								? 'bg-white text-gray-900 shadow-sm' 
								: 'text-gray-600 hover:text-gray-900'
						}`}
					>
						All ({promotions.length})
					</button>
					<button
						onClick={() => setFilter('active')}
						className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
							filter === 'active' 
								? 'bg-white text-gray-900 shadow-sm' 
								: 'text-gray-600 hover:text-gray-900'
						}`}
					>
						Active ({promotions.filter(p => p.isActive).length})
					</button>
					<button
						onClick={() => setFilter('inactive')}
						className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
							filter === 'inactive' 
								? 'bg-white text-gray-900 shadow-sm' 
								: 'text-gray-600 hover:text-gray-900'
						}`}
					>
						Inactive ({promotions.filter(p => !p.isActive).length})
					</button>
					<button
						onClick={() => setFilter('expired')}
						className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
							filter === 'expired' 
								? 'bg-white text-gray-900 shadow-sm' 
								: 'text-gray-600 hover:text-gray-900'
						}`}
					>
						Expired ({promotions.filter(p => new Date() > new Date(p.validTo)).length})
					</button>
				</div>

				{/* Promotions Table */}
				<div className="bg-white shadow-sm rounded-lg overflow-hidden">
					{filteredPromotions.length > 0 ? (
						<div className="overflow-x-auto">
							<table className="min-w-full divide-y divide-gray-200">
								<thead className="bg-gray-50">
									<tr>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Promotion
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Discount
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Usage
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Validity
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Status
										</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											Actions
										</th>
									</tr>
								</thead>
								<tbody className="bg-white divide-y divide-gray-200">
									{filteredPromotions.map((promotion) => (
										<tr key={promotion.promotionId} className="hover:bg-gray-50">
											<td className="px-6 py-4 whitespace-nowrap">
												<div>
													<div className="text-sm font-medium text-gray-900">
														{promotion.promotionName}
													</div>
													<div className="text-sm text-gray-500">
														{promotion.promotionCode}
													</div>
													{promotion.description && (
														<div className="text-xs text-gray-400 mt-1">
															{promotion.description}
														</div>
													)}
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm text-gray-900">
													{promotion.discountType === 'PERCENTAGE' 
														? `${promotion.discountValue}%` 
														: `$${promotion.discountValue}`
													}
												</div>
												{promotion.minimumOrderAmount > 0 && (
													<div className="text-xs text-gray-500">
														Min: ${promotion.minimumOrderAmount}
													</div>
												)}
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm text-gray-900">
													{promotion.usageCount} / {promotion.usageLimit || '∞'}
												</div>
												<div className="w-full bg-gray-200 rounded-full h-2 mt-1">
													<div 
														className="bg-blue-600 h-2 rounded-full transition-all duration-300"
														style={{ 
															width: `${promotion.usageLimit ? (promotion.usageCount / promotion.usageLimit) * 100 : 0}%` 
														}}
													></div>
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
												<div>
													<div>From: {new Date(promotion.validFrom).toLocaleDateString()}</div>
													<div>To: {new Date(promotion.validTo).toLocaleDateString()}</div>
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
													promotion.isActive 
														? 'bg-green-100 text-green-800' 
														: 'bg-red-100 text-red-800'
												}`}>
													{promotion.isActive ? 'Active' : 'Inactive'}
												</span>
											</td>
											<td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
												<Link href={`/admin/promotions/${promotion.promotionId}`}>
													<button className="text-blue-600 hover:text-blue-900 text-xs">
														View
													</button>
												</Link>
												<button
													onClick={() => handleEdit(promotion.promotionId)}
													className="text-indigo-600 hover:text-indigo-900 text-xs"
												>
													Edit
												</button>
												<button
													onClick={() => togglePromotionStatus(promotion.promotionId)}
													className={`px-2 py-1 rounded text-xs ${
														promotion.isActive 
															? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' 
															: 'bg-green-100 text-green-700 hover:bg-green-200'
													}`}
												>
													{promotion.isActive ? 'Deactivate' : 'Activate'}
												</button>
												<button
													onClick={() => handleDelete(promotion.promotionId)}
													disabled={deleting === promotion.promotionId}
													className="text-red-600 hover:text-red-900 text-xs disabled:opacity-50"
												>
													{deleting === promotion.promotionId ? 'Deleting...' : 'Delete'}
												</button>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					) : (
						<div className="text-center py-12">
							<div className="mx-auto h-12 w-12 text-gray-400">
								<svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-full h-full">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
								</svg>
							</div>
							<h3 className="mt-2 text-sm font-medium text-gray-900">No promotions</h3>
							<p className="mt-1 text-sm text-gray-500">
								{filter === 'all' 
									? 'Get started by creating your first promotion.' 
									: `No ${filter} promotions found.`
								}
							</p>
							{filter === 'all' && (
								<div className="mt-6">
									<Link href="/admin/promotions/new">
										<button className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
											<svg className="-ml-1 mr-2 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
											</svg>
											Create Promotion
										</button>
									</Link>
								</div>
							)}
						</div>
					)}
				</div>
			</div>
		</ProtectedRoute>
	);
}
