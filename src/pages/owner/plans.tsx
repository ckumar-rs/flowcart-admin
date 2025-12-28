import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';

type PlanFeature = {
	id: string;
	name: string;
	description: string;
	isIncluded: boolean;
};

type SubscriptionPlan = {
	planId: string;
	name: string;
	description: string;
	price: number;
	interval: 'MONTHLY' | 'YEARLY';
	features: PlanFeature[];
	maxOrders: number;
	maxProducts: number;
	isActive: boolean;
	createdAt: string;
	updatedAt: string;
};

export default function PlansPage() {
	const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [success, setSuccess] = useState('');
	const [showCreatePlan, setShowCreatePlan] = useState(false);
	const [showEditPlan, setShowEditPlan] = useState(false);
	const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);



	useEffect(() => {
		loadPlans();
	}, []);

	const loadPlans = async () => {
		try {
			setLoading(true);
			setError('');
			
			const response = await api.get('/api/platform-owner/plans');
			
			// Transform API data to match our SubscriptionPlan type
			const transformedPlans: SubscriptionPlan[] = response.data.map((plan: any) => ({
				planId: plan.planId,
				name: plan.name,
				description: plan.description,
				price: plan.price,
				interval: plan.interval,
				features: plan.features || [],
				maxOrders: plan.maxOrders,
				maxProducts: plan.maxProducts,
				isActive: plan.isActive,
				createdAt: plan.createdAt,
				updatedAt: plan.updatedAt
			}));
			
			setPlans(transformedPlans);
		} catch (e: any) {
			console.error('Failed to load plans:', e);
			setError('Failed to load plans. Please check your connection and try again.');
		} finally {
			setLoading(false);
		}
	};

	const createPlan = async (planData: Omit<SubscriptionPlan, 'planId' | 'createdAt' | 'updatedAt'>) => {
		try {
			const response = await api.post('/api/platform-owner/plans', planData);
			
			// Refresh the plans list
			await loadPlans();
			setShowCreatePlan(false);
			setSuccess('Plan created successfully!');
			setError('');
		} catch (e: any) {
			console.error('Failed to create plan:', e);
			if (e.response?.data?.message) {
				setError(e.response.data.message);
			} else {
				setError('Failed to create plan. Please try again.');
			}
		}
	};

	const updatePlan = async (planId: string, planData: Partial<SubscriptionPlan>) => {
		try {
			const response = await api.put(`/api/platform-owner/plans/${planId}`, planData);
			
			// Refresh the plans list
			await loadPlans();
			setShowEditPlan(false);
			setSelectedPlan(null);
			setSuccess('Plan updated successfully!');
			setError('');
		} catch (e: any) {
			console.error('Failed to update plan:', e);
			if (e.response?.data?.message) {
				setError(e.response.data.message);
			} else {
				setError('Failed to update plan. Please try again.');
			}
		}
	};

	const togglePlanStatus = async (planId: string) => {
		try {
			const plan = plans.find(p => p.planId === planId);
			if (!plan) return;
			
			await api.patch(`/api/platform-owner/plans/${planId}/status`, { isActive: !plan.isActive });
			
			// Refresh the plans list
			await loadPlans();
			setSuccess(`Plan ${plan.isActive ? 'deactivated' : 'activated'} successfully!`);
			setError('');
		} catch (e: any) {
			console.error('Failed to toggle plan status:', e);
			if (e.response?.data?.message) {
				setError(e.response.data.message);
			} else {
				setError('Failed to update plan status. Please try again.');
			}
		}
	};

	const getPlanColor = (planId: string) => {
		switch (planId) {
			case 'basic': return 'bg-blue-100 text-blue-800 border-blue-200';
			case 'premium': return 'bg-purple-100 text-purple-800 border-purple-200';
			case 'enterprise': return 'bg-orange-100 text-orange-800 border-orange-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const getStatusColor = (isActive: boolean) => {
		return isActive 
			? 'bg-green-100 text-green-800 border-green-200'
			: 'bg-red-100 text-red-800 border-red-200';
	};

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading plans...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute> {/* ProtectedRoute wraps the entire page, including Layout and modals */}
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Manage Plans</h1>
						<p className="text-gray-600 mt-1">Configure subscription plans and pricing</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={() => setShowCreatePlan(true)}
							className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
						>
							➕ Create New Plan
						</button>
						<button 
							onClick={loadPlans}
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

				{success && (
					<div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
						<div className="flex">
							<div className="flex-shrink-0">
								<svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
									<path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" clipRule="evenodd" />
								</svg>
							</div>
							<div className="ml-3">
								<p className="text-sm text-green-800">{success}</p>
							</div>
						</div>
					</div>
				)}

				{/* Plans Grid */}
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
					{plans.map((plan) => (
						<div key={plan.planId} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow">
							<div className="flex items-center justify-between mb-4">
								<div>
									<h3 className="text-xl font-semibold text-gray-900">{plan.name}</h3>
									<p className="text-sm text-gray-600">{plan.description}</p>
								</div>
								<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getPlanColor(plan.planId)}`}>
									{plan.planId.toUpperCase()}
								</span>
							</div>

							<div className="mb-4">
								<div className="text-3xl font-bold text-gray-900">
									${plan.price}
									<span className="text-sm text-gray-500">/{plan.interval.toLowerCase()}</span>
								</div>
							</div>

							<div className="mb-4">
								<div className="text-sm text-gray-600 mb-2">Limits:</div>
								<div className="text-sm text-gray-700">
									• Orders: {plan.maxOrders === -1 ? 'Unlimited' : `${plan.maxOrders}/month`}
								</div>
								<div className="text-sm text-gray-700">
									• Products: {plan.maxProducts === -1 ? 'Unlimited' : plan.maxProducts}
								</div>
							</div>

							<div className="mb-4">
								<div className="text-sm text-gray-600 mb-2">Features:</div>
								<div className="space-y-1">
									{plan.features.filter(f => f.isIncluded).slice(0, 3).map((feature) => (
										<div key={feature.id} className="text-sm text-gray-700 flex items-center">
											<span className="text-green-500 mr-2">✓</span>
											{feature.name}
										</div>
									))}
									{plan.features.filter(f => f.isIncluded).length > 3 && (
										<div className="text-sm text-gray-500">
											+{plan.features.filter(f => f.isIncluded).length - 3} more features
										</div>
									)}
								</div>
							</div>

							<div className="flex items-center justify-between mb-4">
								<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(plan.isActive)}`}>
									{plan.isActive ? 'ACTIVE' : 'INACTIVE'}
								</span>
								<div className="text-xs text-gray-500">
									Updated: {new Date(plan.updatedAt).toLocaleDateString()}
								</div>
							</div>

							<div className="flex items-center gap-2">
								<button
									onClick={() => {
										setSelectedPlan(plan);
										setShowEditPlan(true);
									}}
									className="flex-1 px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
								>
									Edit Plan
								</button>
								<button
									onClick={() => togglePlanStatus(plan.planId)}
									className={`px-3 py-2 text-sm rounded transition-colors ${
										plan.isActive 
											? 'bg-red-600 text-white hover:bg-red-700'
											: 'bg-green-600 text-white hover:bg-green-700'
									}`}
								>
									{plan.isActive ? 'Deactivate' : 'Activate'}
								</button>
							</div>
						</div>
					))}
				</div>

				{plans.length === 0 && (
					<div className="text-center py-12">
						<div className="text-6xl mb-4">📋</div>
						<h3 className="text-xl font-semibold text-gray-900 mb-2">No plans found</h3>
						<p className="text-gray-600">Create your first subscription plan to get started</p>
					</div>
				)}

			{/* Create Plan Modal */}
			{showCreatePlan && (
				<CreatePlanModal
					onClose={() => setShowCreatePlan(false)}
					onCreate={createPlan}
				/>
			)}

			{/* Edit Plan Modal */}
			{showEditPlan && selectedPlan && (
				<EditPlanModal
					key={selectedPlan.planId}
					plan={selectedPlan}
					onClose={() => {
						setShowEditPlan(false);
						setSelectedPlan(null);
					}}
					onUpdate={updatePlan}
				/>
			)}
		</ProtectedRoute>
	);
}

// Create Plan Modal Component
function CreatePlanModal({ onClose, onCreate }: { onClose: () => void; onCreate: (plan: any) => void }) {
	const [formData, setFormData] = useState({
		name: '',
		description: '',
		price: 0,
		interval: 'MONTHLY' as 'MONTHLY' | 'YEARLY',
		maxOrders: 100,
		maxProducts: 50,
		features: [
			{ id: '1', name: 'Up to 100 orders/month', description: 'Process up to 100 orders per month', isIncluded: true },
			{ id: '2', name: 'Basic analytics', description: 'Essential business insights and reports', isIncluded: true },
			{ id: '3', name: 'Email support', description: 'Email-based customer support', isIncluded: true },
			{ id: '4', name: 'Mobile app access', description: 'Full access to mobile ordering app', isIncluded: true },
			{ id: '5', name: 'Advanced analytics', description: 'Advanced reporting and insights', isIncluded: false },
			{ id: '6', name: 'Priority support', description: 'Priority customer support', isIncluded: false },
			{ id: '7', name: 'Custom branding', description: 'Customize your brand appearance', isIncluded: false },
			{ id: '8', name: 'API access', description: 'Access to FlowCart API', isIncluded: false }
		]
	});

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		onCreate(formData);
	};

	return (
		<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
			<div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
				<div className="flex items-center justify-between mb-4">
					<h2 className="text-xl font-semibold">Create New Plan</h2>
					<button onClick={onClose} className="text-gray-500 hover:text-gray-700">✕</button>
				</div>

				<form onSubmit={handleSubmit} className="space-y-4">
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">Plan Name *</label>
						<input
							type="text"
							value={formData.name}
							onChange={(e) => setFormData({ ...formData, name: e.target.value })}
							required
							className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						/>
					</div>

					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
						<textarea
							value={formData.description}
							onChange={(e) => setFormData({ ...formData, description: e.target.value })}
							rows={3}
							className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						/>
					</div>

					<div className="grid grid-cols-2 gap-4">
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">Price *</label>
							<input
								type="number"
								step="0.01"
								value={formData.price}
								onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
								required
								className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
							/>
						</div>
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">Billing Interval *</label>
							<select
								value={formData.interval}
								onChange={(e) => setFormData({ ...formData, interval: e.target.value as 'MONTHLY' | 'YEARLY' })}
								required
								className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
							>
								<option value="MONTHLY">Monthly</option>
								<option value="YEARLY">Yearly</option>
							</select>
						</div>
					</div>

					<div className="grid grid-cols-2 gap-4">
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">Max Orders</label>
							<input
								type="number"
								value={formData.maxOrders}
								onChange={(e) => setFormData({ ...formData, maxOrders: parseInt(e.target.value) })}
								className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
							/>
						</div>
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">Max Products</label>
							<input
								type="number"
								value={formData.maxProducts}
								onChange={(e) => setFormData({ ...formData, maxProducts: parseInt(e.target.value) })}
								className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
							/>
						</div>
					</div>

					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">Features</label>
						<div className="space-y-2">
							{formData.features.map((feature) => (
								<label key={feature.id} className="flex items-center space-x-3 cursor-pointer">
									<input
										type="checkbox"
										checked={feature.isIncluded}
										onChange={(e) => {
											const updatedFeatures = formData.features.map(f =>
												f.id === feature.id ? { ...f, isIncluded: e.target.checked } : f
											);
											setFormData({ ...formData, features: updatedFeatures });
										}}
										className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
									/>
									<span className="text-sm text-gray-700">{feature.name}</span>
								</label>
							))}
						</div>
					</div>

					<div className="flex justify-end space-x-3 pt-4">
						<button
							type="button"
							onClick={onClose}
							className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
						>
							Cancel
						</button>
						<button
							type="submit"
							className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
						>
							Create Plan
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}

// Edit Plan Modal Component
function EditPlanModal({ plan, onClose, onUpdate }: { plan: SubscriptionPlan; onClose: () => void; onUpdate: (planId: string, planData: any) => void }) {

	const getInitialFeatures = () => {
		if (plan.features && Array.isArray(plan.features) && plan.features.length > 0) {
			return plan.features;
		} else {
			// Create default features if none exist
			return [
				{ id: '1', name: 'Basic Analytics', description: 'Essential business insights', isIncluded: true },
				{ id: '2', name: 'Email Support', description: 'Email-based customer support', isIncluded: true },
				{ id: '3', name: 'Mobile App', description: 'Mobile ordering application', isIncluded: true },
				{ id: '4', name: 'Order Management', description: 'Manage orders efficiently', isIncluded: true }
			];
		}
	};

	const [formData, setFormData] = useState({
		name: plan.name,
		description: plan.description,
		price: plan.price,
		interval: plan.interval,
		maxOrders: plan.maxOrders,
		maxProducts: plan.maxProducts,
		features: getInitialFeatures()
	});



	// Update form data when plan changes
	useEffect(() => {
		setFormData({
			name: plan.name,
			description: plan.description,
			price: plan.price,
			interval: plan.interval,
			maxOrders: plan.maxOrders,
			maxProducts: plan.maxProducts,
			features: plan.features && Array.isArray(plan.features) && plan.features.length > 0
				? [...plan.features] // Create a copy
				: getInitialFeatures() // Use initial features or defaults
		});
	}, [plan]);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		onUpdate(plan.planId, formData);
	};

	return (
		<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
			<div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
				<div className="flex items-center justify-between mb-4">
					<h2 className="text-xl font-semibold">Edit Plan - {plan.name}</h2>
					<button onClick={onClose} className="text-gray-500 hover:text-gray-700">✕</button>
				</div>

				<form onSubmit={handleSubmit} className="space-y-4">
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">Plan Name *</label>
						<input
							type="text"
							value={formData.name}
							onChange={(e) => setFormData({ ...formData, name: e.target.value })}
							required
							className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						/>
					</div>

					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
						<textarea
							value={formData.description}
							onChange={(e) => setFormData({ ...formData, description: e.target.value })}
							rows={3}
							className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						/>
					</div>

					<div className="grid grid-cols-2 gap-4">
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">Price *</label>
							<input
								type="number"
								step="0.01"
								value={formData.price}
								onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
								required
								className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
							/>
						</div>
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">Billing Interval *</label>
							<select
								value={formData.interval}
								onChange={(e) => setFormData({ ...formData, interval: e.target.value as 'MONTHLY' | 'YEARLY' })}
								required
								className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
							>
								<option value="MONTHLY">Monthly</option>
								<option value="YEARLY">Yearly</option>
							</select>
						</div>
					</div>

					<div className="grid grid-cols-2 gap-4">
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">Max Orders</label>
							<input
								type="number"
								value={formData.maxOrders}
								onChange={(e) => setFormData({ ...formData, maxOrders: parseInt(e.target.value) })}
								className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
							/>
						</div>
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">Max Products</label>
							<input
								type="number"
								value={formData.maxProducts}
								onChange={(e) => setFormData({ ...formData, maxProducts: parseInt(e.target.value) })}
								className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
							/>
						</div>
					</div>

					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">Features</label>
						<div className="space-y-2">
							{formData.features && formData.features.length > 0 ? (
								formData.features.map((feature, index) => (
									<label key={`feature-${feature.id}-${index}`} className="flex items-center space-x-3 cursor-pointer">
										<input
											type="checkbox"
											checked={feature.isIncluded || false}
											onChange={(e) => {
												const updatedFeatures = formData.features.map(f =>
													f.id === feature.id ? { ...f, isIncluded: e.target.checked } : f
												);
												setFormData({ ...formData, features: updatedFeatures });
											}}
											className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
										/>
										<span className="text-sm text-gray-700">{feature.name || 'No name'}</span>
									</label>
								))
							) : (
								<div className="text-sm text-gray-500 italic">No features available for this plan</div>
							)}
						</div>

					</div>

					<div className="flex justify-end space-x-3 pt-4">
						<button
							type="button"
							onClick={onClose}
							className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
						>
							Cancel
						</button>
						<button
							type="submit"
							className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
						>
							Update Plan
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}
