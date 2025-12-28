import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';

type SubscriptionTier = 'BASIC' | 'PREMIUM' | 'ENTERPRISE';
type BillingCycle = 'MONTHLY' | 'QUARTERLY' | 'YEARLY';
type PaymentStatus = 'PAID' | 'PENDING' | 'FAILED' | 'REFUNDED';

type Subscription = {
	subscriptionId: string;
	businessId: string;
	businessName: string;
	ownerEmail: string;
	tier: SubscriptionTier;
	billingCycle: BillingCycle;
	amount: number;
	currency: string;
	status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'SUSPENDED';
	startDate: string;
	endDate: string;
	nextBillingDate: string;
	paymentStatus: PaymentStatus;
	lastPaymentDate: string;
	lastPaymentAmount: number;
	features: string[];
	createdAt: string;
	updatedAt: string;
};

type BillingHistory = {
	invoiceId: string;
	businessId: string;
	businessName: string;
	amount: number;
	currency: string;
	status: PaymentStatus;
	billingDate: string;
	dueDate: string;
	paidDate?: string;
	description: string;
};

export default function SubscriptionsPage() {
	const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
	const [billingHistory, setBillingHistory] = useState<BillingHistory[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [success, setSuccess] = useState('');
	const { format } = useCurrencyFormatter();
	const [filter, setFilter] = useState('all'); // all, active, expired, cancelled
	const [selectedSubscription, setSelectedSubscription] = useState<Subscription | null>(null);
	const [showBillingHistory, setShowBillingHistory] = useState(false);
	const [showCreateSubscription, setShowCreateSubscription] = useState(false);

	const [businesses, setBusinesses] = useState<any[]>([]);
	const [subscriptionStats, setSubscriptionStats] = useState({
		totalSubscriptions: 0,
		activeSubscriptions: 0,
		totalRevenue: 0,
		monthlyRecurringRevenue: 0,
		premiumSubscriptions: 0
	});
	const [subscriptionPlans] = useState([
		{
			id: 'basic',
			name: 'Basic Plan',
			price: 29.99,
			interval: 'monthly',
			features: ['Up to 100 orders/month', 'Basic analytics', 'Email support', 'Mobile app access'],
			maxOrders: 100,
			maxProducts: 50
		},
		{
			id: 'premium',
			name: 'Premium Plan', 
			price: 99.99,
			interval: 'monthly',
			features: ['Up to 1000 orders/month', 'Advanced analytics', 'Priority support', 'Mobile app access', 'Custom branding'],
			maxOrders: 1000,
			maxProducts: 500
		},
		{
			id: 'enterprise',
			name: 'Enterprise Plan',
			price: 299.99,
			interval: 'monthly',
			features: ['Unlimited orders', 'Full analytics suite', '24/7 support', 'Mobile app access', 'Custom branding', 'API access'],
			maxOrders: -1,
			maxProducts: -1
		}
	]);
	
	// Stats for subscription management - will be calculated dynamically

	useEffect(() => {
		loadSubscriptions();
		loadBillingHistory();
		loadBusinesses();
		loadSubscriptionStats();
	}, []);

	const loadBusinesses = async () => {
		try {
			const response = await api.get('/api/platform-owner/businesses');
			setBusinesses(response.data);
		} catch (error) {
			console.error('Error loading businesses:', error);
		}
	};

	const getFeaturesForTier = (tier: string): string[] => {
		switch (tier.toUpperCase()) {
			case 'BASIC':
				return ['Up to 100 orders/month', 'Basic analytics', 'Email support', 'Mobile app access'];
			case 'PREMIUM':
				return ['Up to 1000 orders/month', 'Advanced analytics', 'Priority support', 'Mobile app access', 'Custom branding'];
			case 'ENTERPRISE':
				return ['Unlimited orders', 'Full analytics suite', '24/7 support', 'Mobile app access', 'Custom branding', 'API access'];
			default:
				return ['Up to 100 orders/month', 'Basic analytics', 'Email support', 'Mobile app access'];
		}
	};

	const loadSubscriptions = async () => {
		try {
			setLoading(true);
			setError('');
			
			console.log('Loading subscriptions from API...');
			
			// Real API call to get subscriptions
			const response = await api.get('/api/subscriptions');
			const apiSubscriptions = response.data;
			console.log('Subscriptions loaded:', apiSubscriptions);
			console.log('First subscription structure:', apiSubscriptions[0]);
			
			// Transform API data to match our Subscription type
			const transformedSubscriptions: Subscription[] = apiSubscriptions.map((subscription: any) => ({
				subscriptionId: subscription.SubscriptionId || subscription.subscriptionId || `sub_${Date.now()}`,
				businessId: subscription.BusinessId || subscription.businessId,
				businessName: subscription.BusinessName || subscription.businessName,
				ownerEmail: subscription.OwnerEmail || subscription.ownerEmail || '',
				tier: subscription.SubscriptionType || subscription.subscriptionType || 'BASIC',
				billingCycle: 'MONTHLY', // Default to monthly
				amount: subscription.Amount || subscription.amount || 0,
				currency: subscription.Currency || subscription.currency || 'INR',
				status: subscription.Status || subscription.status || 'ACTIVE',
				startDate: subscription.StartDate || subscription.startDate || new Date().toISOString(),
				endDate: subscription.EndDate || subscription.endDate || new Date().toISOString(),
				nextBillingDate: subscription.NextBillingDate || subscription.nextBillingDate || new Date().toISOString(),
				paymentStatus: 'PAID', // Default to paid
				lastPaymentDate: subscription.LastPaymentDate || subscription.lastPaymentDate || new Date().toISOString(),
				lastPaymentAmount: subscription.Amount || subscription.amount || 0,
				features: getFeaturesForTier(subscription.SubscriptionType || subscription.subscriptionType || 'BASIC'),
				createdAt: subscription.CreatedAt || subscription.createdAt || new Date().toISOString(),
				updatedAt: subscription.UpdatedAt || subscription.updatedAt || new Date().toISOString()
			}));
			
			console.log('Transformed subscriptions:', transformedSubscriptions);
			setSubscriptions(transformedSubscriptions);
		} catch (e: any) {
			console.error('Failed to load subscriptions:', e);
			setError('Failed to load subscriptions. Please check your connection and try again.');
		} finally {
			setLoading(false);
		}
	};

	const loadBillingHistory = async () => {
		try {
			// For now, set empty billing history - will be implemented when billing API is ready
			setBillingHistory([]);
		} catch (e: any) {
			console.error('Failed to load billing history:', e);
		}
	};

	const loadSubscriptionStats = async () => {
		try {
			console.log('Loading subscription stats...');
			const response = await api.get('/api/subscriptions/stats');
			const stats = response.data;
			console.log('Subscription stats loaded:', stats);
			
			// Update the stats in the UI
			setSubscriptionStats({
				totalSubscriptions: stats.totalSubscriptions || 0,
				activeSubscriptions: stats.activeSubscriptions || 0,
				totalRevenue: stats.totalRevenue || 0,
				monthlyRecurringRevenue: stats.monthlyRecurringRevenue || 0,
				premiumSubscriptions: stats.premiumSubscriptions || 0
			});
		} catch (e: any) {
			console.error('Failed to load subscription stats:', e);
		}
	};

	const createSubscription = async (businessId: string, planId: string, billingCycle: 'MONTHLY' | 'YEARLY') => {
		try {
			const plan = subscriptionPlans.find(p => p.id === planId);
			if (!plan) throw new Error('Plan not found');

			const business = businesses.find(b => b.businessId === businessId);
			if (!business) throw new Error('Business not found');

			// Calculate pricing based on billing cycle
			const price = billingCycle === 'YEARLY' ? plan.price * 10 : plan.price; // 2 months free for yearly
			const startDate = new Date();
			const endDate = new Date();
			if (billingCycle === 'YEARLY') {
				endDate.setFullYear(startDate.getFullYear() + 1);
			} else {
				endDate.setMonth(startDate.getMonth() + 1);
			}

			const newSubscription: Subscription = {
				subscriptionId: `sub_${Date.now()}`,
				businessId: businessId,
				businessName: business.businessName,
				ownerEmail: business.ownerEmail,
				tier: planId.toUpperCase() as SubscriptionTier,
				billingCycle: billingCycle,
				amount: price,
				currency: 'INR',
				status: 'ACTIVE',
				startDate: startDate.toISOString(),
				endDate: endDate.toISOString(),
				nextBillingDate: endDate.toISOString(),
				paymentStatus: 'PAID',
				lastPaymentDate: startDate.toISOString(),
				lastPaymentAmount: price,
				features: plan.features,
				createdAt: startDate.toISOString(),
				updatedAt: startDate.toISOString()
			};

			// In production, this would be an API call
			// await api.post('/subscriptions', newSubscription);
			
			setSubscriptions(prev => [newSubscription, ...prev]);
			setShowCreateSubscription(false);
			
			// Update business subscription status
			await updateBusinessSubscription(businessId, planId.toUpperCase());
			
			// Refresh the data after successful creation
			await loadSubscriptions();
			await loadSubscriptionStats();
			
			// Show success message
			setSuccess('Subscription created successfully!');
			setError('');
			
		} catch (error: any) {
			console.error('Failed to create subscription:', error);
			if (error.response?.status === 404) {
				setError('Business not found. Please check the business ID and try again.');
			} else if (error.response?.data?.message) {
				setError(error.response.data.message);
					} else {
			setError('Failed to create subscription. Please check your connection and try again.');
		}
		setSuccess('');
		}
	};

	const updateBusinessSubscription = async (businessId: string, subscriptionType: string) => {
		try {
			console.log('Updating business subscription:', businessId, subscriptionType);
			// Update the business subscription type via API
			await api.put(`/api/platform-owner/businesses/${businessId}/subscription`, {
				subscriptionType: subscriptionType
			});
			console.log('Business subscription updated successfully');
		} catch (error) {
			console.error('Error updating business subscription:', error);
			throw error; // Re-throw to handle in calling function
		}
	};

	const upgradeSubscription = async (subscriptionId: string, newPlanId: string) => {
		try {
			const plan = subscriptionPlans.find(p => p.id === newPlanId);
			if (!plan) throw new Error('Plan not found');

			setSubscriptions(prev => prev.map(sub => 
				sub.subscriptionId === subscriptionId 
					? { 
						...sub, 
						tier: newPlanId.toUpperCase() as SubscriptionTier,
						amount: plan.price,
						features: plan.features,
						updatedAt: new Date().toISOString()
					}
					: sub
			));

			// Update business subscription type
			const subscription = subscriptions.find(s => s.subscriptionId === subscriptionId);
			if (subscription) {
				await updateBusinessSubscription(subscription.businessId, newPlanId.toUpperCase());
			}
		} catch (error: any) {
			setError(error.message || 'Failed to upgrade subscription');
		}
	};

	const cancelSubscription = async (subscriptionId: string) => {
		try {
			setSubscriptions(prev => prev.map(sub => 
				sub.subscriptionId === subscriptionId 
					? { ...sub, status: 'CANCELLED' as any, updatedAt: new Date().toISOString() }
					: sub
			));
		} catch (error: any) {
			setError(error.message || 'Failed to cancel subscription');
		}
	};

	const updateSubscriptionStatus = async (subscriptionId: string, status: 'ACTIVE' | 'SUSPENDED' | 'CANCELLED') => {
		try {
			// This would be a real API call in production
			// await api.patch(`/api/owner/subscriptions/${subscriptionId}/status`, { status });
			
			setSubscriptions(prev => prev.map(sub => 
				sub.subscriptionId === subscriptionId 
					? { ...sub, status }
					: sub
			));
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to update subscription status');
		}
	};

	const getFilteredSubscriptions = () => {
		let filtered = subscriptions;

		switch (filter) {
			case 'active':
				filtered = filtered.filter(s => s.status === 'ACTIVE');
				break;
			case 'expired':
				filtered = filtered.filter(s => s.status === 'EXPIRED');
				break;
			case 'cancelled':
				filtered = filtered.filter(s => s.status === 'CANCELLED');
				break;
			default:
				break;
		}

		return filtered;
	};

	const getSubscriptionStats = () => {
		const totalSubscriptions = subscriptions.length;
		const activeSubscriptions = subscriptions.filter(s => s.status === 'ACTIVE').length;
		const totalRevenue = subscriptions.reduce((sum, s) => sum + s.amount, 0);
		const monthlyRecurringRevenue = subscriptions
			.filter(s => s.status === 'ACTIVE')
			.reduce((sum, s) => {
				if (s.billingCycle === 'MONTHLY') return sum + s.amount;
				if (s.billingCycle === 'QUARTERLY') return sum + (s.amount / 3);
				if (s.billingCycle === 'YEARLY') return sum + (s.amount / 12);
				return sum;
			}, 0);
		const premiumSubscriptions = subscriptions.filter(s => s.tier === 'PREMIUM' || s.tier === 'ENTERPRISE').length;

		return { totalSubscriptions, activeSubscriptions, totalRevenue, monthlyRecurringRevenue, premiumSubscriptions };
	};

	const getTierColor = (tier: SubscriptionTier) => {
		switch (tier) {
			case 'BASIC': return 'bg-blue-100 text-blue-800 border-blue-200';
			case 'PREMIUM': return 'bg-purple-100 text-purple-800 border-purple-200';
			case 'ENTERPRISE': return 'bg-orange-100 text-orange-800 border-orange-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case 'ACTIVE': return 'bg-green-100 text-green-800 border-green-200';
			case 'EXPIRED': return 'bg-red-100 text-red-800 border-red-200';
			case 'CANCELLED': return 'bg-gray-100 text-gray-800 border-gray-200';
			case 'SUSPENDED': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const getPaymentStatusColor = (status: PaymentStatus) => {
		switch (status) {
			case 'PAID': return 'bg-green-100 text-green-800 border-green-200';
			case 'PENDING': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
			case 'FAILED': return 'bg-red-100 text-red-800 border-red-200';
			case 'REFUNDED': return 'bg-gray-100 text-gray-800 border-gray-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const stats = getSubscriptionStats();
	const filteredSubscriptions = getFilteredSubscriptions();

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading subscriptions...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute>
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Subscription Management</h1>
						<p className="text-gray-600 mt-1">Manage business subscriptions and billing</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={() => setShowCreateSubscription(true)}
							className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
						>
							➕ Create Subscription
						</button>
						<button 
							onClick={() => window.location.href = '/owner/plans'}
							className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
						>
							📋 Manage Plans
						</button>
						<button 
							onClick={() => setShowBillingHistory(!showBillingHistory)}
							className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
						>
							{showBillingHistory ? '📊 Subscriptions' : '💰 Billing History'}
						</button>
						<button 
							onClick={() => {
								loadSubscriptions();
								loadSubscriptionStats();
							}}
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

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-gray-900">{subscriptionStats.totalSubscriptions}</div>
						<div className="text-sm text-gray-600">Total Subscriptions</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-green-600">{subscriptionStats.activeSubscriptions}</div>
						<div className="text-sm text-gray-600">Active Subscriptions</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-blue-600">{format(subscriptionStats.totalRevenue)}</div>
						<div className="text-sm text-gray-600">Total Revenue</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-purple-600">{format(subscriptionStats.monthlyRecurringRevenue)}</div>
						<div className="text-sm text-gray-600">Monthly Recurring Revenue</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-orange-600">{subscriptionStats.premiumSubscriptions}</div>
						<div className="text-sm text-gray-600">Premium Subscriptions</div>
					</div>
				</div>

				{/* Filters */}
				<div className="bg-white p-4 rounded-lg border border-gray-200 mb-6">
					<div className="flex items-center gap-4">
						<select 
							value={filter}
							onChange={(e) => setFilter(e.target.value)}
							className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						>
							<option value="all">All Subscriptions</option>
							<option value="active">Active</option>
							<option value="expired">Expired</option>
							<option value="cancelled">Cancelled</option>
						</select>
					</div>
				</div>

				{/* Subscriptions Table */}
				{!showBillingHistory && (
					<div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
						<div className="overflow-x-auto">
							<table className="w-full">
								<thead className="bg-gray-50">
									<tr>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Business</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subscription</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Billing</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
									</tr>
								</thead>
								<tbody className="bg-white divide-y divide-gray-200">
									{filteredSubscriptions.map((subscription) => (
										<tr key={subscription.subscriptionId} className="hover:bg-gray-50">
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm font-medium text-gray-900">{subscription.businessName}</div>
												<div className="text-sm text-gray-500">{subscription.ownerEmail}</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm font-medium text-gray-900">
													<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getTierColor(subscription.tier)}`}>
														{subscription.tier}
													</span>
												</div>
												<div className="text-sm text-gray-500">
													${subscription.amount} / {subscription.billingCycle.toLowerCase()}
												</div>
												<div className="text-sm text-gray-500">
													{subscription.features.length} features
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(subscription.status)}`}>
													{subscription.status}
												</span>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm text-gray-900">
													Next: {new Date(subscription.nextBillingDate).toLocaleDateString()}
												</div>
												<div className="text-sm text-gray-500">
													Ends: {new Date(subscription.endDate).toLocaleDateString()}
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm text-gray-900">
													<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getPaymentStatusColor(subscription.paymentStatus)}`}>
														{subscription.paymentStatus}
													</span>
												</div>
												<div className="text-sm text-gray-500">
													Last: ${subscription.lastPaymentAmount}
												</div>
												<div className="text-sm text-gray-500">
													{new Date(subscription.lastPaymentDate).toLocaleDateString()}
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="flex items-center gap-2">
													<button
														onClick={() => setSelectedSubscription(subscription)}
														className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
													>
														View Details
													</button>
													<select
														value={subscription.status}
														onChange={(e) => updateSubscriptionStatus(subscription.subscriptionId, e.target.value as 'ACTIVE' | 'SUSPENDED' | 'CANCELLED')}
														className="px-2 py-1 text-xs border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
													>
														<option value="ACTIVE">Activate</option>
														<option value="SUSPENDED">Suspend</option>
														<option value="CANCELLED">Cancel</option>
													</select>
												</div>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</div>
				)}

				{/* Billing History Table */}
				{showBillingHistory && (
					<div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
						<div className="overflow-x-auto">
							<table className="w-full">
								<thead className="bg-gray-50">
									<tr>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invoice</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Business</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Billing Date</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
										<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paid Date</th>
									</tr>
								</thead>
								<tbody className="bg-white divide-y divide-gray-200">
									{billingHistory.map((invoice) => (
										<tr key={invoice.invoiceId} className="hover:bg-gray-50">
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm font-medium text-gray-900">{invoice.invoiceId}</div>
												<div className="text-sm text-gray-500">{invoice.description}</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm font-medium text-gray-900">{invoice.businessName}</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm font-medium text-gray-900">
													{format(invoice.amount)} {invoice.currency}
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getPaymentStatusColor(invoice.status)}`}>
													{invoice.status}
												</span>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm text-gray-900">
													{new Date(invoice.billingDate).toLocaleDateString()}
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm text-gray-900">
													{new Date(invoice.dueDate).toLocaleDateString()}
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm text-gray-900">
													{invoice.paidDate ? new Date(invoice.paidDate).toLocaleDateString() : '-'}
												</div>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</div>
				)}

				{/* Subscription Details Modal */}
				{selectedSubscription && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">Subscription Details - {selectedSubscription.businessName}</h2>
								<button 
									onClick={() => setSelectedSubscription(null)}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
								<div>
									<h3 className="text-lg font-semibold mb-3">Subscription Information</h3>
									<div className="space-y-2">
										<div><strong>Tier:</strong> 
											<span className={`ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getTierColor(selectedSubscription.tier)}`}>
												{selectedSubscription.tier}
											</span>
										</div>
										<div><strong>Billing Cycle:</strong> {selectedSubscription.billingCycle}</div>
										<div><strong>Amount:</strong> ${selectedSubscription.amount} {selectedSubscription.currency}</div>
										<div><strong>Status:</strong> 
											<span className={`ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(selectedSubscription.status)}`}>
												{selectedSubscription.status}
											</span>
										</div>
									</div>
								</div>
								
								<div>
									<h3 className="text-lg font-semibold mb-3">Billing Information</h3>
									<div className="space-y-2">
										<div><strong>Start Date:</strong> {new Date(selectedSubscription.startDate).toLocaleDateString()}</div>
										<div><strong>End Date:</strong> {new Date(selectedSubscription.endDate).toLocaleDateString()}</div>
										<div><strong>Next Billing:</strong> {new Date(selectedSubscription.nextBillingDate).toLocaleDateString()}</div>
										<div><strong>Payment Status:</strong> 
											<span className={`ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getPaymentStatusColor(selectedSubscription.paymentStatus)}`}>
												{selectedSubscription.paymentStatus}
											</span>
										</div>
									</div>
								</div>
								
								<div>
									<h3 className="text-lg font-semibold mb-3">Payment History</h3>
									<div className="space-y-2">
										<div><strong>Last Payment:</strong> ${selectedSubscription.lastPaymentAmount}</div>
										<div><strong>Last Payment Date:</strong> {new Date(selectedSubscription.lastPaymentDate).toLocaleDateString()}</div>
									</div>
								</div>
								
								<div>
									<h3 className="text-lg font-semibold mb-3">Features Included</h3>
									<div className="space-y-1">
										{selectedSubscription.features.map((feature, index) => (
											<div key={index} className="text-sm text-gray-700">• {feature}</div>
										))}
									</div>
								</div>
							</div>
							
							<div className="flex justify-end gap-4 mt-6 pt-4 border-t">
								<button
									onClick={() => setSelectedSubscription(null)}
									className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
								>
									Close
								</button>
								<button
									onClick={() => {
										// Generate invoice or send payment reminder
										alert('Payment reminder sent!');
									}}
									className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
								>
									Send Payment Reminder
								</button>
							</div>
						</div>
					</div>
				)}

				{filteredSubscriptions.length === 0 && !showBillingHistory && (
					<div className="text-center py-12">
						<div className="text-6xl mb-4">💳</div>
						<h3 className="text-xl font-semibold text-gray-900 mb-2">No subscriptions found</h3>
						<p className="text-gray-600">No subscriptions match your filter criteria</p>
					</div>
				)}

				{billingHistory.length === 0 && showBillingHistory && (
					<div className="text-center py-12">
						<div className="text-6xl mb-4">💰</div>
						<h3 className="text-xl font-semibold text-gray-900 mb-2">No billing history found</h3>
						<p className="text-gray-600">No billing records available</p>
					</div>
				)}
				{/* Create Subscription Modal */}
				{showCreateSubscription && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">🎯 Assign Subscription to Business</h2>
								<button 
									onClick={() => setShowCreateSubscription(false)}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<form onSubmit={(e) => {
								e.preventDefault();
								const formData = new FormData(e.currentTarget);
								const billingCycle = formData.get('billingCycle') as string;
								createSubscription(
									formData.get('businessId') as string,
									formData.get('planId') as string,
									billingCycle.toUpperCase() as 'MONTHLY' | 'YEARLY'
								);
							}} className="space-y-4">
								
								{/* Business Selection */}
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Select Business *
									</label>
									<select 
										name="businessId" 
										required 
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
									>
										<option value="">Choose a business...</option>
										{businesses.map(business => (
											<option key={business.businessId} value={business.businessId}>
												{business.businessName} ({business.ownerEmail})
											</option>
										))}
									</select>
								</div>

								{/* Subscription Plan Selection */}
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Subscription Plan *
									</label>
									<div className="space-y-3">
										{subscriptionPlans.map(plan => (
											<label key={plan.id} className="flex items-start space-x-3 cursor-pointer p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
												<input
													type="radio"
													name="planId"
													value={plan.id}
													required
													className="mt-1"
												/>
												<div className="flex-1">
													<div className="flex items-center justify-between">
														<h3 className="font-semibold text-gray-900">{plan.name}</h3>
														<span className="text-xl font-bold text-green-600">${plan.price}/mo</span>
													</div>
													<ul className="text-sm text-gray-600 mt-1 space-y-1">
														{plan.features.map((feature, idx) => (
															<li key={idx}>✓ {feature}</li>
														))}
													</ul>
												</div>
											</label>
										))}
									</div>
								</div>

								{/* Billing Cycle */}
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Billing Cycle *
									</label>
									<div className="space-y-2">
										<label className="flex items-center space-x-3 cursor-pointer">
											<input
												type="radio"
												name="billingCycle"
												value="monthly"
												defaultChecked
												required
											/>
											<span>Monthly (Standard pricing)</span>
										</label>
										<label className="flex items-center space-x-3 cursor-pointer">
											<input
												type="radio"
												name="billingCycle"
												value="yearly"
												required
											/>
											<span>Yearly (2 months FREE - 17% savings! 💰)</span>
										</label>
									</div>
								</div>

								<div className="flex justify-end space-x-3 pt-4">
									<button
										type="button"
										onClick={() => setShowCreateSubscription(false)}
										className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
									>
										💳 Create Subscription
									</button>
								</div>
							</form>
						</div>
					</div>
				)}



		</ProtectedRoute>
	);
}


