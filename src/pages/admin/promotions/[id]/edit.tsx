import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessId } from '@/lib/api';

type PromotionDto = {
	promotionId: string;
	businessId: string;
	promotionCode: string;
	promotionName: string;
	description: string;
	discountType: string;
	discountValue: number;
	minimumOrderAmount: number;
	maximumDiscountAmount?: number;
	usageLimit?: number;
	usageCount: number;
	customerUsageLimit: number;
	isActive: boolean;
	validFrom: string;
	validTo: string;
	applicableProducts?: string;
	applicableCategories?: string;
	createdAt: string;
	updatedAt: string;
};

export default function EditPromotionPage() {
	const router = useRouter();
	const { id } = router.query;
	const [loading, setLoading] = useState(false);
	const [fetching, setFetching] = useState(true);
	const [error, setError] = useState('');
	const [promotion, setPromotion] = useState<PromotionDto | null>(null);
	const [isActive, setIsActive] = useState(true);

	useEffect(() => {
		if (id) {
			loadPromotion();
		}
	}, [id]);

	async function loadPromotion() {
		const businessId = getCurrentBusinessId();
		if (!businessId) {
			setError('No business context available');
			setFetching(false);
			return;
		}
		
		setFetching(true);
		setError('');
		try {
			const res = await api.get(`/api/promotion/${id}?businessId=${businessId}`);
			const data = res.data as PromotionDto;
			setPromotion(data);
			setIsActive(data.isActive);
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to load promotion');
		} finally {
			setFetching(false);
		}
	}

	async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const businessId = getCurrentBusinessId();
		if (!businessId) { 
			setError('No business context available. Please log in as a business admin.'); 
			return; 
		}
		
		const form = new FormData(e.currentTarget);
		
		const validFromDate = new Date(form.get('validFrom') as string);
		const validToDate = new Date(form.get('validTo') as string);
		
		const payload = {
			promotionCode: form.get('promotionCode') || undefined,
			promotionName: form.get('promotionName'),
			description: form.get('description') || undefined,
			discountType: form.get('discountType'),
			discountValue: Number(form.get('discountValue')),
			minimumOrderAmount: Number(form.get('minimumOrderAmount') || 0),
			maximumDiscountAmount: form.get('maximumDiscountAmount') ? Number(form.get('maximumDiscountAmount')) : undefined,
			usageLimit: form.get('usageLimit') ? Number(form.get('usageLimit')) : undefined,
			customerUsageLimit: Number(form.get('customerUsageLimit') || 1),
			validFrom: validFromDate.toISOString(),
			validTo: validToDate.toISOString(),
			isActive: isActive,
			applicableProducts: form.get('applicableProducts') || undefined,
			applicableCategories: form.get('applicableCategories') || undefined,
		};
		
		setLoading(true);
		setError('');
		
		try {
			await api.put(`/api/promotion/${id}`, payload);
			router.push('/admin/promotions');
		} catch (e: any) {
			console.error('Update error:', e);
			const errorMessage = e?.response?.data?.message || e?.response?.data || e?.message || 'Failed to update promotion';
			setError(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
		} finally {
			setLoading(false);
		}
	}

	if (fetching) {
		return (
			<ProtectedRoute requiredRole="BUSINESS_ADMIN">
				<div className="flex justify-center items-center min-h-screen">
					<div className="text-center">
						<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
						<p className="mt-4 text-gray-600">Loading promotion...</p>
					</div>
				</div>
			</ProtectedRoute>
		);
	}

	if (!promotion) {
		return (
			<ProtectedRoute requiredRole="BUSINESS_ADMIN">
				<div className="max-w-4xl mx-auto p-6">
					<p className="text-red-600">{error || 'Promotion not found'}</p>
					<Link href="/admin/promotions">
						<button className="mt-4 text-blue-600 hover:text-blue-800">
							← Back to Promotions
						</button>
					</Link>
				</div>
			</ProtectedRoute>
		);
	}

	// Format dates for datetime-local input
	const formatDateForInput = (dateStr: string) => {
		const date = new Date(dateStr);
		const year = date.getFullYear();
		const month = String(date.getMonth() + 1).padStart(2, '0');
		const day = String(date.getDate()).padStart(2, '0');
		const hours = String(date.getHours()).padStart(2, '0');
		const minutes = String(date.getMinutes()).padStart(2, '0');
		return `${year}-${month}-${day}T${hours}:${minutes}`;
	};

	return (
		<ProtectedRoute requiredRole="BUSINESS_ADMIN">
			<div className="max-w-4xl mx-auto p-6">
				<div className="mb-6">
					<Link href="/admin/promotions">
						<button className="text-blue-600 hover:text-blue-800 text-sm mb-4">
							← Back to Promotions
						</button>
					</Link>
					<h1 className="text-3xl font-bold text-gray-900">Edit Promotion</h1>
					<p className="text-gray-600 mt-1">Update promotion details</p>
				</div>

				{error && (
					<div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
						<p className="text-sm text-red-800">{error}</p>
					</div>
				)}

				<form onSubmit={onSubmit} className="bg-white shadow-sm rounded-lg p-6 space-y-6">
					{/* Basic Information */}
					<div className="border-b pb-6">
						<h2 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h2>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Promotion Code
								</label>
								<input
									type="text"
									name="promotionCode"
									defaultValue={promotion.promotionCode || ''}
									placeholder="e.g., SUMMER2024"
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
								/>
							</div>
							
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Promotion Name *
								</label>
								<input
									type="text"
									name="promotionName"
									defaultValue={promotion.promotionName}
									required
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
								/>
							</div>
						</div>

						<div className="mt-4">
							<label className="block text-sm font-medium text-gray-700 mb-2">
								Description
							</label>
							<textarea
								name="description"
								rows={3}
								defaultValue={promotion.description || ''}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
							/>
						</div>
					</div>

					{/* Discount Settings */}
					<div className="border-b pb-6">
						<h2 className="text-lg font-semibold text-gray-900 mb-4">Discount Settings</h2>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Discount Type *
								</label>
								<select
									name="discountType"
									defaultValue={promotion.discountType}
									required
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
								>
									<option value="PERCENTAGE">Percentage (%)</option>
									<option value="FIXED_AMOUNT">Fixed Amount ($)</option>
									<option value="FREE_SHIPPING">Free Shipping</option>
								</select>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Discount Value *
								</label>
								<input
									type="number"
									name="discountValue"
									step="0.01"
									min="0"
									defaultValue={promotion.discountValue}
									required
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Minimum Order Amount
								</label>
								<input
									type="number"
									name="minimumOrderAmount"
									step="0.01"
									min="0"
									defaultValue={promotion.minimumOrderAmount}
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Maximum Discount Amount
								</label>
								<input
									type="number"
									name="maximumDiscountAmount"
									step="0.01"
									min="0"
									defaultValue={promotion.maximumDiscountAmount || ''}
									placeholder="No limit"
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
								/>
							</div>
						</div>
					</div>

					{/* Usage Limits */}
					<div className="border-b pb-6">
						<h2 className="text-lg font-semibold text-gray-900 mb-4">Usage Limits</h2>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Total Usage Limit
								</label>
								<input
									type="number"
									name="usageLimit"
									min="1"
									defaultValue={promotion.usageLimit || ''}
									placeholder="Unlimited"
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
								/>
								<p className="text-xs text-gray-500 mt-1">Current usage: {promotion.usageCount}</p>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Per Customer Usage Limit
								</label>
								<input
									type="number"
									name="customerUsageLimit"
									min="1"
									defaultValue={promotion.customerUsageLimit}
									required
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
								/>
							</div>
						</div>
					</div>

					{/* Validity Period */}
					<div className="border-b pb-6">
						<h2 className="text-lg font-semibold text-gray-900 mb-4">Validity Period</h2>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Valid From *
								</label>
								<input
									type="datetime-local"
									name="validFrom"
									defaultValue={formatDateForInput(promotion.validFrom)}
									required
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Valid To *
								</label>
								<input
									type="datetime-local"
									name="validTo"
									defaultValue={formatDateForInput(promotion.validTo)}
									required
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
								/>
							</div>
						</div>
					</div>

					{/* Additional Settings */}
					<div className="border-b pb-6">
						<h2 className="text-lg font-semibold text-gray-900 mb-4">Additional Settings</h2>
						<div className="space-y-4">
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Applicable Products
								</label>
								<input
									type="text"
									name="applicableProducts"
									defaultValue={promotion.applicableProducts || ''}
									placeholder='JSON array, e.g., ["product-id-1", "product-id-2"]'
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Applicable Categories
								</label>
								<input
									type="text"
									name="applicableCategories"
									defaultValue={promotion.applicableCategories || ''}
									placeholder='JSON array, e.g., ["category-id-1", "category-id-2"]'
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
								/>
							</div>

							<div className="flex items-center">
								<input
									type="checkbox"
									id="isActive"
									checked={isActive}
									onChange={(e) => setIsActive(e.target.checked)}
									className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
								/>
								<label htmlFor="isActive" className="ml-2 block text-sm text-gray-900">
									Active (promotion is available for use)
								</label>
							</div>
						</div>
					</div>

					{/* Action Buttons */}
					<div className="flex justify-end space-x-4">
						<Link href="/admin/promotions">
							<button
								type="button"
								className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
								disabled={loading}
							>
								Cancel
							</button>
						</Link>
						<button
							type="submit"
							disabled={loading}
							className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
						>
							{loading ? 'Updating...' : 'Update Promotion'}
						</button>
					</div>
				</form>
			</div>
		</ProtectedRoute>
	);
}

