import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessContext } from '@/lib/api';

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

export default function PromotionDetailsPage() {
	const router = useRouter();
	const { id } = router.query;
	const [loading, setLoading] = useState(true);
	const [promotion, setPromotion] = useState<PromotionDto | null>(null);
	const [error, setError] = useState('');

	useEffect(() => {
		if (id) {
			loadPromotion();
		}
	}, [id]);

	async function loadPromotion() {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) {
			setError('No business context available');
			setLoading(false);
			return;
		}

		try {
			const res = await api.get(`/api/promotion/${id}?businessId=${context.businessId}`);
			setPromotion(res.data);
		} catch (e: any) {
			setError(e?.response?.data?.message || 'Failed to load promotion');
		} finally {
			setLoading(false);
		}
	}

	const handleToggleStatus = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) {
			alert('No business context available');
			return;
		}

		try {
			await api.patch(`/api/promotion/${id}/toggle?businessId=${context.businessId}`);
			await loadPromotion();
		} catch (e: any) {
			alert(e?.response?.data?.message || 'Failed to update status');
		}
	};

	const handleDelete = async () => {
		if (!window.confirm('Are you sure you want to delete this promotion?')) {
			return;
		}

		const context = getCurrentBusinessContext();
		if (!context?.businessId) {
			alert('No business context available');
			return;
		}

		try {
			await api.delete(`/api/promotion/${id}?businessId=${context.businessId}`);
			router.push('/admin/promotions');
		} catch (e: any) {
			alert(e?.response?.data?.message || 'Failed to delete promotion');
		}
	};

	if (loading) {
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

	if (error || !promotion) {
		return (
			<ProtectedRoute requiredRole="BUSINESS_ADMIN">
				<div className="max-w-4xl mx-auto p-6">
					<div className="bg-red-50 border border-red-200 rounded-lg p-4">
						<p className="text-red-800">{error || 'Promotion not found'}</p>
					</div>
					<Link href="/admin/promotions">
						<button className="mt-4 text-blue-600 hover:text-blue-800">
							← Back to Promotions
						</button>
					</Link>
				</div>
			</ProtectedRoute>
		);
	}

	const isExpired = new Date() > new Date(promotion.validTo);
	const isNotYetValid = new Date() < new Date(promotion.validFrom);
	const usagePercentage = promotion.usageLimit 
		? (promotion.usageCount / promotion.usageLimit) * 100 
		: 0;

	return (
		<ProtectedRoute requiredRole="BUSINESS_ADMIN">
			<div className="max-w-4xl mx-auto p-6">
				{/* Header */}
				<div className="mb-6">
					<Link href="/admin/promotions">
						<button className="text-blue-600 hover:text-blue-800 text-sm mb-4">
							← Back to Promotions
						</button>
					</Link>
					<div className="flex items-start justify-between">
						<div>
							<h1 className="text-3xl font-bold text-gray-900">{promotion.promotionName}</h1>
							{promotion.promotionCode && (
								<p className="text-lg text-gray-600 mt-1">Code: <span className="font-mono font-semibold">{promotion.promotionCode}</span></p>
							)}
						</div>
						<div className="flex items-center space-x-2">
							<span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
								promotion.isActive 
									? 'bg-green-100 text-green-800' 
									: 'bg-red-100 text-red-800'
							}`}>
								{promotion.isActive ? 'Active' : 'Inactive'}
							</span>
							{isExpired && (
								<span className="inline-flex px-3 py-1 text-sm font-semibold rounded-full bg-gray-100 text-gray-800">
									Expired
								</span>
							)}
							{isNotYetValid && (
								<span className="inline-flex px-3 py-1 text-sm font-semibold rounded-full bg-yellow-100 text-yellow-800">
									Not Yet Valid
								</span>
							)}
						</div>
					</div>
				</div>

				{/* Action Buttons */}
				<div className="mb-6 flex space-x-3">
					<Link href={`/admin/promotions/${id}/edit`}>
						<button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
							✏️ Edit
						</button>
					</Link>
					<button
						onClick={handleToggleStatus}
						className={`px-4 py-2 rounded-lg transition-colors ${
							promotion.isActive
								? 'bg-yellow-600 text-white hover:bg-yellow-700'
								: 'bg-green-600 text-white hover:bg-green-700'
						}`}
					>
						{promotion.isActive ? '⏸️ Deactivate' : '▶️ Activate'}
					</button>
					<button
						onClick={handleDelete}
						className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
					>
						🗑️ Delete
					</button>
				</div>

				{/* Main Content */}
				<div className="bg-white shadow-sm rounded-lg overflow-hidden">
					{/* Description */}
					{promotion.description && (
						<div className="border-b p-6">
							<h2 className="text-lg font-semibold text-gray-900 mb-2">Description</h2>
							<p className="text-gray-700">{promotion.description}</p>
						</div>
					)}

					{/* Discount Details */}
					<div className="border-b p-6">
						<h2 className="text-lg font-semibold text-gray-900 mb-4">Discount Details</h2>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<div>
								<p className="text-sm text-gray-600">Discount Type</p>
								<p className="text-lg font-semibold text-gray-900">
									{promotion.discountType === 'PERCENTAGE' ? 'Percentage' :
									 promotion.discountType === 'FIXED_AMOUNT' ? 'Fixed Amount' :
									 'Free Shipping'}
								</p>
							</div>
							<div>
								<p className="text-sm text-gray-600">Discount Value</p>
								<p className="text-lg font-semibold text-gray-900">
									{promotion.discountType === 'PERCENTAGE' 
										? `${promotion.discountValue}%` 
										: `$${promotion.discountValue.toFixed(2)}`
									}
								</p>
							</div>
							<div>
								<p className="text-sm text-gray-600">Minimum Order Amount</p>
								<p className="text-lg font-semibold text-gray-900">
									${promotion.minimumOrderAmount.toFixed(2)}
								</p>
							</div>
							{promotion.maximumDiscountAmount && (
								<div>
									<p className="text-sm text-gray-600">Maximum Discount</p>
									<p className="text-lg font-semibold text-gray-900">
										${promotion.maximumDiscountAmount.toFixed(2)}
									</p>
								</div>
							)}
						</div>
					</div>

					{/* Usage Statistics */}
					<div className="border-b p-6">
						<h2 className="text-lg font-semibold text-gray-900 mb-4">Usage Statistics</h2>
						<div className="space-y-4">
							<div>
								<div className="flex justify-between items-center mb-2">
									<p className="text-sm text-gray-600">Total Usage</p>
									<p className="text-sm font-semibold text-gray-900">
										{promotion.usageCount} / {promotion.usageLimit || '∞'}
									</p>
								</div>
								{promotion.usageLimit && (
									<div className="w-full bg-gray-200 rounded-full h-3">
										<div 
											className={`h-3 rounded-full transition-all duration-300 ${
												usagePercentage >= 90 ? 'bg-red-600' :
												usagePercentage >= 70 ? 'bg-yellow-600' :
												'bg-green-600'
											}`}
											style={{ width: `${Math.min(usagePercentage, 100)}%` }}
										></div>
									</div>
								)}
							</div>
							<div>
								<p className="text-sm text-gray-600">Per Customer Limit</p>
								<p className="text-lg font-semibold text-gray-900">
									{promotion.customerUsageLimit} {promotion.customerUsageLimit === 1 ? 'use' : 'uses'}
								</p>
							</div>
						</div>
					</div>

					{/* Validity Period */}
					<div className="border-b p-6">
						<h2 className="text-lg font-semibold text-gray-900 mb-4">Validity Period</h2>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<div>
								<p className="text-sm text-gray-600">Valid From</p>
								<p className="text-lg font-semibold text-gray-900">
									{new Date(promotion.validFrom).toLocaleString()}
								</p>
							</div>
							<div>
								<p className="text-sm text-gray-600">Valid To</p>
								<p className="text-lg font-semibold text-gray-900">
									{new Date(promotion.validTo).toLocaleString()}
								</p>
							</div>
						</div>
						{isExpired && (
							<div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
								<p className="text-sm text-red-800">⚠️ This promotion has expired</p>
							</div>
						)}
						{isNotYetValid && (
							<div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
								<p className="text-sm text-yellow-800">⏰ This promotion is not yet valid</p>
							</div>
						)}
					</div>

					{/* Restrictions */}
					{(promotion.applicableProducts || promotion.applicableCategories) && (
						<div className="border-b p-6">
							<h2 className="text-lg font-semibold text-gray-900 mb-4">Restrictions</h2>
							<div className="space-y-4">
								{promotion.applicableProducts && (
									<div>
										<p className="text-sm text-gray-600">Applicable Products</p>
										<p className="text-sm font-mono text-gray-900 bg-gray-50 p-2 rounded">
											{promotion.applicableProducts}
										</p>
									</div>
								)}
								{promotion.applicableCategories && (
									<div>
										<p className="text-sm text-gray-600">Applicable Categories</p>
										<p className="text-sm font-mono text-gray-900 bg-gray-50 p-2 rounded">
											{promotion.applicableCategories}
										</p>
									</div>
								)}
							</div>
						</div>
					)}

					{/* Metadata */}
					<div className="p-6 bg-gray-50">
						<h2 className="text-lg font-semibold text-gray-900 mb-4">Metadata</h2>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
							<div>
								<p className="text-gray-600">Promotion ID</p>
								<p className="font-mono text-gray-900">{promotion.promotionId}</p>
							</div>
							<div>
								<p className="text-gray-600">Business ID</p>
								<p className="font-mono text-gray-900">{promotion.businessId}</p>
							</div>
							<div>
								<p className="text-gray-600">Created At</p>
								<p className="text-gray-900">{new Date(promotion.createdAt).toLocaleString()}</p>
							</div>
							<div>
								<p className="text-gray-600">Last Updated</p>
								<p className="text-gray-900">{new Date(promotion.updatedAt).toLocaleString()}</p>
							</div>
						</div>
					</div>
				</div>
			</div>
		</ProtectedRoute>
	);
}

