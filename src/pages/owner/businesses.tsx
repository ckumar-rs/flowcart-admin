import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';

type BusinessStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING' | 'CANCELLED';
type SubscriptionTier = 'BASIC' | 'PREMIUM' | 'ENTERPRISE';

type Business = {
	businessId: string;
	businessName: string;
	businessType: string;
	ownerName: string;
	ownerEmail: string;
	ownerPhone: string;
	status: BusinessStatus;
	subscriptionTier: SubscriptionTier;
	subscriptionStatus: 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
	subscriptionEndDate: string;
	createdAt: string;
	lastActive: string;
	orderCount: number;
	revenue: number;
	customerCount: number;
	productCount: number;
	// Mobile app configuration
	mobileAppId: string; // Unique ID for mobile app configuration
	mobileAppConfig: {
		enabled: boolean;
		qrCodeEnabled: boolean;
		deliveryEnabled: boolean;
		pickupEnabled: boolean;
	};
	// Business Admin assignment
	assignedAdminId?: string;
	assignedAdminName?: string;
	assignedAdminEmail?: string;
	address: {
		street: string;
		city: string;
		state: string;
		postalCode: string;
		country: string;
	};
};

export default function BusinessesPage() {
	const [businesses, setBusinesses] = useState<Business[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [success, setSuccess] = useState('');
	const [filter, setFilter] = useState('all'); // all, active, suspended, pending
	const { format } = useCurrencyFormatter();
	const [searchTerm, setSearchTerm] = useState('');
	const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
	const [showAssignAdmin, setShowAssignAdmin] = useState(false);
	const [showMobileConfig, setShowMobileConfig] = useState(false);
	const [showCreateBusiness, setShowCreateBusiness] = useState(false);
	const [showEditBusiness, setShowEditBusiness] = useState(false);

	useEffect(() => {
		loadBusinesses();
	}, []);

	// Handle admin fields visibility
	useEffect(() => {
		const checkbox = document.getElementById('createBusinessAdmin') as HTMLInputElement;
		const adminFields = document.getElementById('adminFields');
		
		if (checkbox && adminFields) {
			const toggleFields = () => {
				if (checkbox.checked) {
					adminFields.classList.remove('hidden');
					// Make admin fields required when visible
					const requiredFields = adminFields.querySelectorAll('input[type="text"], input[type="email"], input[type="password"]');
					requiredFields.forEach(field => {
						(field as HTMLInputElement).required = true;
					});
				} else {
					adminFields.classList.add('hidden');
					// Remove required when hidden
					const requiredFields = adminFields.querySelectorAll('input[type="text"], input[type="email"], input[type="password"]');
					requiredFields.forEach(field => {
						(field as HTMLInputElement).required = false;
					});
				}
			};
			
			checkbox.addEventListener('change', toggleFields);
			
			// Initial state
			toggleFields();
			
			return () => {
				checkbox.removeEventListener('change', toggleFields);
			};
		}
	}, [showCreateBusiness]);

	const loadBusinesses = async () => {
		try {
			setLoading(true);
			setError('');
			
			// Real API call to get businesses
			const response = await api.get('/api/platform-owner/businesses');
			const apiBusinesses = response.data;
			
			// Transform API data to match our Business type
			const transformedBusinesses = apiBusinesses.map((business: any) => ({
				businessId: business.businessId,
				businessName: business.businessName,
				businessType: business.businessType,
				ownerName: business.ownerName,
				ownerEmail: business.ownerEmail,
				ownerPhone: business.ownerPhone,
				status: business.status as BusinessStatus,
				subscriptionTier: business.subscriptionType as SubscriptionTier,
				subscriptionStatus: 'ACTIVE', // Default for now
				subscriptionEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
				createdAt: business.createdAt,
				lastActive: business.updatedAt,
				revenue: 0, // Will be calculated from orders
				orderCount: 0, // Will be calculated from orders
				customerCount: 0, // Will be calculated from customers
				productCount: 0, // Will be calculated from products
				mobileAppId: generateMobileAppId(),
				mobileAppConfig: {
					enabled: true,
					qrCodeEnabled: true,
					deliveryEnabled: true,
					pickupEnabled: true
				},
				assignedAdminId: business.assignedAdminId || null,
				assignedAdminName: business.assignedAdminName || null,
				assignedAdminEmail: business.assignedAdminEmail || null,
				address: {
					street: business.addressLine1 || '',
					city: business.city || '',
					state: business.state || '',
					postalCode: business.postalCode || '',
					country: business.country || ''
				}
			}));
			
			setBusinesses(transformedBusinesses);
		} catch (error: any) {
			console.error('Error loading businesses:', error);
			setError(error?.response?.data?.message || 'Failed to load businesses');
		} finally {
			setLoading(false);
		}
	};

	const updateBusinessStatus = async (businessId: string, status: BusinessStatus) => {
		try {
			// This would be a real API call in production
			// await api.patch(`/api/owner/businesses/${businessId}/status`, { status });
			
			setBusinesses(prev => prev.map(business => 
				business.businessId === businessId 
					? { ...business, status }
					: business
			));
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to update business status');
		}
	};

	const assignBusinessAdmin = async (businessId: string, adminEmail: string, adminName: string) => {
		try {
			setError('');
			// Call the real API to assign admin
			const adminData = {
				firstName: adminName.split(' ')[0] || adminName,
				lastName: adminName.split(' ').slice(1).join(' ') || '',
				email: adminEmail,
				phoneNumber: '',
				password: 'Admin123!', // Default password
				role: 'MANAGER'
			};
			
			const response = await api.post(`/api/platform-owner/businesses/${businessId}/assign-admin`, adminData);
			
			// Show success message
			setSuccess(`Admin ${adminName} has been successfully assigned to ${selectedBusiness?.businessName}! Welcome email sent to ${adminEmail}.`);
			
			// Refresh the businesses list
			await loadBusinesses();
			setShowAssignAdmin(false);
			
			// Clear success message after 5 seconds
			setTimeout(() => setSuccess(''), 5000);
		} catch (e: any) {
			console.error('Failed to assign admin:', e);
			setError(e?.response?.data?.message || 'Failed to assign business admin. Please try again.');
		}
	};

	const updateMobileAppConfig = async (businessId: string, config: any) => {
		try {
			// This would be a real API call in production
			// await api.patch(`/api/owner/businesses/${businessId}/mobile-config`, config);
			
			setBusinesses(prev => prev.map(business => 
				business.businessId === businessId 
					? { ...business, mobileAppConfig: config }
					: business
			));
			setShowMobileConfig(false);
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to update mobile app configuration');
		}
	};

	const generateMobileAppId = () => {
		// Generate a unique mobile app ID
		const prefix = 'BIZ';
		const timestamp = Date.now().toString().slice(-6);
		const random = Math.random().toString(36).substring(2, 5).toUpperCase();
		return `${prefix}${timestamp}${random}`;
	};

	const getFilteredBusinesses = () => {
		let filtered = businesses;

		// Apply search filter
		if (searchTerm) {
			filtered = filtered.filter(business => 
				business.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
				business.ownerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
				business.ownerEmail.toLowerCase().includes(searchTerm.toLowerCase())
			);
		}

		// Apply status filter
		switch (filter) {
			case 'active':
				filtered = filtered.filter(b => b.status === 'ACTIVE');
				break;
			case 'suspended':
				filtered = filtered.filter(b => b.status === 'SUSPENDED');
				break;
			case 'pending':
				filtered = filtered.filter(b => b.status === 'PENDING');
				break;
			default:
				break;
		}

		return filtered;
	};

	const getBusinessStats = () => {
		const totalBusinesses = businesses.length;
		const activeBusinesses = businesses.filter(b => b.status === 'ACTIVE').length;
		const totalRevenue = businesses.reduce((sum, b) => sum + b.revenue, 0);
		const totalOrders = businesses.reduce((sum, b) => sum + b.orderCount, 0);
		const totalCustomers = businesses.reduce((sum, b) => sum + b.customerCount, 0);
		const premiumSubscriptions = businesses.filter(b => b.subscriptionTier === 'PREMIUM' || b.subscriptionTier === 'ENTERPRISE').length;

		return { totalBusinesses, activeBusinesses, totalRevenue, totalOrders, totalCustomers, premiumSubscriptions };
	};

	const getStatusColor = (status: BusinessStatus) => {
		switch (status) {
			case 'ACTIVE': return 'bg-green-100 text-green-800 border-green-200';
			case 'SUSPENDED': return 'bg-red-100 text-red-800 border-red-200';
			case 'PENDING': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
			case 'CANCELLED': return 'bg-gray-100 text-gray-800 border-gray-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const getSubscriptionColor = (tier: SubscriptionTier) => {
		switch (tier) {
			case 'BASIC': return 'bg-blue-100 text-blue-800 border-blue-200';
			case 'PREMIUM': return 'bg-purple-100 text-purple-800 border-purple-200';
			case 'ENTERPRISE': return 'bg-orange-100 text-orange-800 border-orange-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const stats = getBusinessStats();
	const filteredBusinesses = getFilteredBusinesses();

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading businesses...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute>
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Business Management</h1>
						<p className="text-gray-600 mt-1">Manage all business accounts on the platform</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={() => setShowCreateBusiness(true)}
							className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
						>
							➕ Create Business
						</button>
						<button 
							onClick={loadBusinesses}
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
									<path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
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
									<path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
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
						<div className="text-2xl font-bold text-gray-900">{stats.totalBusinesses}</div>
						<div className="text-sm text-gray-600">Total Businesses</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-green-600">{stats.activeBusinesses}</div>
						<div className="text-sm text-gray-600">Active Businesses</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-blue-600">{format(stats.totalRevenue)}</div>
						<div className="text-sm text-gray-600">Total Revenue</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-purple-600">{stats.totalOrders.toLocaleString()}</div>
						<div className="text-sm text-gray-600">Total Orders</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-orange-600">{stats.premiumSubscriptions}</div>
						<div className="text-sm text-gray-600">Premium Subscriptions</div>
					</div>
				</div>

				{/* Filters */}
				<div className="bg-white p-4 rounded-lg border border-gray-200 mb-6">
					<div className="flex flex-col md:flex-row gap-4">
						<div className="flex-1">
							<input
								type="text"
								placeholder="Search businesses..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
							/>
						</div>
						<div className="flex gap-2">
							<select 
								value={filter}
								onChange={(e) => setFilter(e.target.value)}
								className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
							>
								<option value="all">All Businesses</option>
								<option value="active">Active</option>
								<option value="suspended">Suspended</option>
								<option value="pending">Pending</option>
							</select>
						</div>
					</div>
				</div>

				{/* Businesses Table */}
				<div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
					<div className="overflow-x-auto">
						<table className="w-full">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Business</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mobile App ID</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Admin</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subscription</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Performance</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
								</tr>
							</thead>
							<tbody className="bg-white divide-y divide-gray-200">
								{filteredBusinesses.map((business) => (
									<tr key={business.businessId} className="hover:bg-gray-50">
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="flex items-center">
												<div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
													<span className="text-sm font-medium text-gray-700">
														{business.businessName.substring(0, 2).toUpperCase()}
													</span>
												</div>
												<div className="ml-4">
													<div className="text-sm font-medium text-gray-900">
														{business.businessName}
													</div>
													<div className="text-sm text-gray-500">{business.businessType}</div>
													<div className="text-sm text-gray-500">
														{business.address.city}, {business.address.state}
													</div>
												</div>
											</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm font-medium text-gray-900 font-mono">{business.mobileAppId}</div>
											<div className="text-sm text-gray-500">
												{business.mobileAppConfig.enabled ? '✅ Enabled' : '❌ Disabled'}
											</div>
											<div className="text-xs text-gray-400">
												{business.mobileAppConfig.qrCodeEnabled && 'QR '}
												{business.mobileAppConfig.deliveryEnabled && 'Delivery '}
												{business.mobileAppConfig.pickupEnabled && 'Pickup'}
											</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											{business.assignedAdminName ? (
												<>
													<div className="text-sm font-medium text-gray-900">{business.assignedAdminName}</div>
													<div className="text-sm text-gray-500">{business.assignedAdminEmail}</div>
													<div className="text-xs text-green-600">✅ Assigned</div>
												</>
											) : (
												<>
													<div className="text-sm text-gray-500">No admin assigned</div>
													<div className="text-xs text-orange-600">⚠️ Pending</div>
												</>
											)}
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(business.status)}`}>
												{business.status}
											</span>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm font-medium text-gray-900">
												<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getSubscriptionColor(business.subscriptionTier)}`}>
													{business.subscriptionTier}
												</span>
											</div>
											<div className="text-sm text-gray-500">
												{business.subscriptionStatus}
											</div>
											<div className="text-sm text-gray-500">
												Expires: {new Date(business.subscriptionEndDate).toLocaleDateString()}
											</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="space-y-1">
												<div className="flex justify-between text-sm">
													<span className="text-gray-500">Orders:</span>
													<span className="font-medium">{business.orderCount.toLocaleString()}</span>
												</div>
												<div className="flex justify-between text-sm">
													<span className="text-gray-500">Revenue:</span>
													<span className="font-medium">{format(business.revenue)}</span>
												</div>
												<div className="flex justify-between text-sm">
													<span className="text-gray-500">Customers:</span>
													<span className="font-medium">{business.customerCount.toLocaleString()}</span>
												</div>
												<div className="flex justify-between text-sm">
													<span className="text-gray-500">Products:</span>
													<span className="font-medium">{business.productCount}</span>
												</div>
											</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="flex flex-col gap-2">
												<div className="flex items-center gap-1">
													<button
														onClick={() => setSelectedBusiness(business)}
														className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
													>
														View
													</button>
													<button
														onClick={() => {
															setSelectedBusiness(business);
															setShowMobileConfig(true);
														}}
														className="px-2 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
													>
														Mobile
													</button>
													<button
														onClick={() => {
															setSelectedBusiness(business);
															setShowAssignAdmin(true);
														}}
														className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
													>
														Admin
													</button>
													<button
														onClick={() => {
															setSelectedBusiness(business);
															setShowEditBusiness(true);
														}}
														className="px-2 py-1 text-xs bg-yellow-600 text-white rounded hover:bg-yellow-700 transition-colors"
													>
														Edit
													</button>
												</div>
												<select
													value={business.status}
													onChange={(e) => updateBusinessStatus(business.businessId, e.target.value as BusinessStatus)}
													className="px-2 py-1 text-xs border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
												>
													<option value="ACTIVE">Activate</option>
													<option value="SUSPENDED">Suspend</option>
													<option value="PENDING">Pending</option>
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

				{filteredBusinesses.length === 0 && (
					<div className="text-center py-12">
						<div className="text-6xl mb-4">🏢</div>
						<h3 className="text-xl font-semibold text-gray-900 mb-2">No businesses found</h3>
						<p className="text-gray-600">No businesses match your search criteria</p>
					</div>
				)}

				{/* Business Details Modal */}
				{selectedBusiness && !showMobileConfig && !showAssignAdmin && !showEditBusiness && !showCreateBusiness && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-5xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">Business Details - {selectedBusiness.businessName}</h2>
								<button 
									onClick={() => setSelectedBusiness(null)}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
								<div>
									<h3 className="text-lg font-semibold mb-3 text-gray-900 border-b pb-2">Business Information</h3>
									<div className="space-y-2">
										<div><strong>Name:</strong> {selectedBusiness.businessName}</div>
										<div><strong>Type:</strong> {selectedBusiness.businessType}</div>
										<div><strong>Status:</strong> 
											<span className={`ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(selectedBusiness.status)}`}>
												{selectedBusiness.status}
											</span>
										</div>
										<div><strong>Created:</strong> {new Date(selectedBusiness.createdAt).toLocaleDateString()}</div>
										<div><strong>Last Active:</strong> {new Date(selectedBusiness.lastActive).toLocaleDateString()}</div>
									</div>
								</div>
								
								<div>
									<h3 className="text-lg font-semibold mb-3 text-gray-900 border-b pb-2">Owner Information</h3>
									<div className="space-y-2">
										<div><strong>Name:</strong> {selectedBusiness.ownerName}</div>
										<div><strong>Email:</strong> {selectedBusiness.ownerEmail}</div>
										<div><strong>Phone:</strong> {selectedBusiness.ownerPhone}</div>
									</div>
								</div>
								
								<div>
									<h3 className="text-lg font-semibold mb-3 text-gray-900 border-b pb-2">Address</h3>
									<div className="space-y-1">
										<div>{selectedBusiness.address.street}</div>
										<div>{selectedBusiness.address.city}, {selectedBusiness.address.state} {selectedBusiness.address.postalCode}</div>
										<div>{selectedBusiness.address.country}</div>
									</div>
								</div>
								
								<div>
									<h3 className="text-lg font-semibold mb-3 text-gray-900 border-b pb-2">Business Admin</h3>
									<div className="space-y-2">
										{selectedBusiness.assignedAdminName ? (
											<>
												<div><strong>Name:</strong> {selectedBusiness.assignedAdminName}</div>
												<div><strong>Email:</strong> {selectedBusiness.assignedAdminEmail}</div>
												<div className="text-green-600 text-sm">✅ Admin Assigned</div>
											</>
										) : (
											<>
												<div className="text-orange-600 text-sm">⚠️ No Admin Assigned</div>
												<div className="text-xs text-gray-500">Click "Admin" button to assign an admin</div>
											</>
										)}
									</div>
								</div>
								
								<div>
									<h3 className="text-lg font-semibold mb-3 text-gray-900 border-b pb-2">Mobile App Configuration</h3>
									<div className="space-y-2">
										<div><strong>Mobile App ID:</strong> <code className="bg-gray-100 px-2 py-1 rounded text-sm">{selectedBusiness.mobileAppId}</code></div>
										<div><strong>Status:</strong> 
											<span className={`ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${selectedBusiness.mobileAppConfig.enabled ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
												{selectedBusiness.mobileAppConfig.enabled ? 'Enabled' : 'Disabled'}
											</span>
										</div>
										<div className="text-sm text-gray-600">
											{selectedBusiness.mobileAppConfig.qrCodeEnabled && 'QR Code '}
											{selectedBusiness.mobileAppConfig.deliveryEnabled && 'Delivery '}
											{selectedBusiness.mobileAppConfig.pickupEnabled && 'Pickup'}
										</div>
									</div>
								</div>
								
								<div>
									<h3 className="text-lg font-semibold mb-3 text-gray-900 border-b pb-2">Performance Metrics</h3>
									<div className="space-y-2">
										<div><strong>Total Orders:</strong> {selectedBusiness.orderCount.toLocaleString()}</div>
										<div><strong>Total Revenue:</strong> {format(selectedBusiness.revenue)}</div>
										<div><strong>Customer Count:</strong> {selectedBusiness.customerCount.toLocaleString()}</div>
										<div><strong>Product Count:</strong> {selectedBusiness.productCount}</div>
									</div>
								</div>
								
								<div>
									<h3 className="text-lg font-semibold mb-3 text-gray-900 border-b pb-2">Subscription Details</h3>
									<div className="space-y-2">
										<div><strong>Tier:</strong> 
											<span className={`ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getSubscriptionColor(selectedBusiness.subscriptionTier)}`}>
												{selectedBusiness.subscriptionTier}
											</span>
										</div>
										<div><strong>Status:</strong> {selectedBusiness.subscriptionStatus}</div>
										<div><strong>End Date:</strong> {new Date(selectedBusiness.subscriptionEndDate).toLocaleDateString()}</div>
									</div>
								</div>
							</div>
							
							<div className="flex justify-end gap-4 mt-6 pt-4 border-t">
								<button
									onClick={() => setSelectedBusiness(null)}
									className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
								>
									Close
								</button>
								<button
									onClick={() => {
										// Set the business context for the admin panel
										localStorage.setItem('fc_current_business_id', selectedBusiness.businessId);
										// Navigate to the main admin dashboard
										window.open('/', '_blank');
									}}
									className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
								>
									View Admin Panel
								</button>
							</div>
						</div>
					</div>
				)}

				{/* Create Business Modal */}
				{showCreateBusiness && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">Create New Business</h2>
								<button 
									onClick={() => {
										setShowCreateBusiness(false);
										setSelectedBusiness(null);
									}}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<form onSubmit={async (e) => {
								e.preventDefault();
								const formData = new FormData(e.currentTarget);
								
								try {
									const businessData = {
										businessName: formData.get('businessName') as string,
										businessType: formData.get('businessType') as string,
										ownerName: formData.get('ownerName') as string,
										ownerEmail: formData.get('ownerEmail') as string,
										ownerPhone: formData.get('ownerPhone') as string,
										addressLine1: formData.get('street') as string,
										city: formData.get('city') as string,
										state: formData.get('state') as string,
										postalCode: formData.get('postalCode') as string,
										country: formData.get('country') as string,
										// Business Admin Assignment
										createBusinessAdmin: formData.get('createBusinessAdmin') === 'true',
										adminFirstName: formData.get('adminFirstName') as string,
										adminLastName: formData.get('adminLastName') as string,
										adminEmail: formData.get('adminEmail') as string,
										adminPhone: formData.get('adminPhone') as string,
										adminPassword: formData.get('adminPassword') as string,
										adminRole: formData.get('adminRole') as string
									};
									
									// Call the real API
									const response = await api.post('/api/platform-owner/businesses', businessData);
									console.log('Business created successfully:', response.data);
									
									// Refresh the businesses list
									await loadBusinesses();
									setShowCreateBusiness(false);
								} catch (error: any) {
									console.error('Failed to create business:', error);
									setError(error?.response?.data?.message || 'Failed to create business');
								}
							}} className="space-y-6">
								
								{/* Business Information Section */}
								<div>
									<h3 className="text-lg font-semibold mb-4 text-gray-900 border-b pb-2">Business Information</h3>
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Business Name *</label>
											<input
												type="text"
												name="businessName"
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Business Type *</label>
											<select
												name="businessType"
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											>
												<option value="">Select business type...</option>
												<option value="Restaurant">Restaurant</option>
												<option value="Fast Food">Fast Food</option>
												<option value="Cafe">Cafe</option>
												<option value="Retail">Retail</option>
												<option value="Service">Service</option>
												<option value="Grocery">Grocery</option>
												<option value="Pharmacy">Pharmacy</option>
												<option value="Other">Other</option>
											</select>
										</div>
									</div>
								</div>
								
								{/* Owner Information Section */}
								<div>
									<h3 className="text-lg font-semibold mb-4 text-gray-900 border-b pb-2">Owner Information</h3>
									<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Owner Name *</label>
											<input
												type="text"
												name="ownerName"
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Owner Email *</label>
											<input
												type="email"
												name="ownerEmail"
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Owner Phone *</label>
											<input
												type="tel"
												name="ownerPhone"
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
									</div>
								</div>
								
								{/* Address Section */}
								<div>
									<h3 className="text-lg font-semibold mb-4 text-gray-900 border-b pb-2">Business Address</h3>
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Street Address *</label>
											<input
												type="text"
												name="street"
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
											<input
												type="text"
												name="city"
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
									</div>
									<div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">State *</label>
											<input
												type="text"
												name="state"
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Postal Code *</label>
											<input
												type="text"
												name="postalCode"
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Country *</label>
											<input
												type="text"
												name="country"
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
									</div>
								</div>
								
								{/* Business Admin Assignment Section */}
								<div>
									<h3 className="text-lg font-semibold mb-4 text-gray-900 border-b pb-2">Business Admin Assignment</h3>
									<div className="bg-blue-50 p-4 rounded-lg mb-4">
										<div className="flex items-center mb-3">
											<input
												type="checkbox"
												name="createBusinessAdmin"
												value="true"
												id="createBusinessAdmin"
												className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
											/>
											<label htmlFor="createBusinessAdmin" className="ml-2 text-sm font-medium text-gray-900">
												Create and assign a Business Admin for this business
											</label>
										</div>
										<p className="text-sm text-blue-700">
											This will create a new user account and assign them as a Business Admin to manage this business.
										</p>
									</div>
									
									<div id="adminFields" className="space-y-4 hidden">
										<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
											<div>
												<label className="block text-sm font-medium text-gray-700 mb-1">Admin First Name *</label>
												<input
													type="text"
													name="adminFirstName"
													className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
												/>
											</div>
											<div>
												<label className="block text-sm font-medium text-gray-700 mb-1">Admin Last Name *</label>
												<input
													type="text"
													name="adminLastName"
													className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
												/>
											</div>
										</div>
										
										<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
											<div>
												<label className="block text-sm font-medium text-gray-700 mb-1">Admin Email *</label>
												<input
													type="email"
													name="adminEmail"
													className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
												/>
											</div>
											<div>
												<label className="block text-sm font-medium text-gray-700 mb-1">Admin Phone</label>
												<input
													type="tel"
													name="adminPhone"
													className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
												/>
											</div>
										</div>
										
										<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
											<div>
												<label className="block text-sm font-medium text-gray-700 mb-1">Admin Password *</label>
												<input
													type="password"
													name="adminPassword"
													minLength={8}
													className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
												/>
												<p className="text-xs text-gray-500 mt-1">Minimum 8 characters</p>
											</div>
											<div>
												<label className="block text-sm font-medium text-gray-700 mb-1">Admin Role *</label>
												<select
													name="adminRole"
													className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
												>
													<option value="MANAGER">Manager</option>
													<option value="ADMIN">Admin</option>
													<option value="STAFF">Staff</option>
												</select>
											</div>
										</div>
									</div>
								</div>
								
								<div className="flex justify-end gap-4 pt-4 border-t">
									<button
										type="button"
										onClick={() => {
											setShowCreateBusiness(false);
											setSelectedBusiness(null);
										}}
										className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
									>
										Create Business
									</button>
								</div>
							</form>
						</div>
					</div>
				)}

				{/* Edit Business Modal */}
				{showEditBusiness && selectedBusiness && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">Edit Business - {selectedBusiness.businessName}</h2>
								<button 
									onClick={() => {
										setShowEditBusiness(false);
										setSelectedBusiness(null);
									}}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<form onSubmit={async (e) => {
								e.preventDefault();
								const formData = new FormData(e.currentTarget);
								
								try {
									const businessData = {
										businessName: formData.get('businessName') as string,
										businessType: formData.get('businessType') as string,
										ownerName: formData.get('ownerName') as string,
										ownerEmail: formData.get('ownerEmail') as string,
										ownerPhone: formData.get('ownerPhone') as string,
										addressLine1: formData.get('street') as string,
										city: formData.get('city') as string,
										state: formData.get('state') as string,
										postalCode: formData.get('postalCode') as string,
										country: formData.get('country') as string,
									};
									
									// Call the real API to update business
									const response = await api.put(`/api/platform-owner/businesses/${selectedBusiness.businessId}`, businessData);
									console.log('Business updated successfully:', response.data);
									
									// Refresh the businesses list
									await loadBusinesses();
									setShowEditBusiness(false);
								} catch (error: any) {
									console.error('Failed to update business:', error);
									setError(error?.response?.data?.message || 'Failed to update business');
								}
							}} className="space-y-6">
								
								{/* Business Information Section */}
								<div>
									<h3 className="text-lg font-semibold mb-4 text-gray-900 border-b pb-2">Business Information</h3>
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Business Name *</label>
											<input
												type="text"
												name="businessName"
												defaultValue={selectedBusiness.businessName}
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Business Type *</label>
											<select
												name="businessType"
												defaultValue={selectedBusiness.businessType}
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											>
												<option value="Restaurant">Restaurant</option>
												<option value="Fast Food">Fast Food</option>
												<option value="Cafe">Cafe</option>
												<option value="Retail">Retail</option>
												<option value="Service">Service</option>
												<option value="Grocery">Grocery</option>
												<option value="Pharmacy">Pharmacy</option>
												<option value="Other">Other</option>
											</select>
										</div>
									</div>
								</div>
								
								{/* Owner Information Section */}
								<div>
									<h3 className="text-lg font-semibold mb-4 text-gray-900 border-b pb-2">Owner Information</h3>
									<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Owner Name *</label>
											<input
												type="text"
												name="ownerName"
												defaultValue={selectedBusiness.ownerName}
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Owner Email *</label>
											<input
												type="email"
												name="ownerEmail"
												defaultValue={selectedBusiness.ownerEmail}
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Owner Phone *</label>
											<input
												type="tel"
												name="ownerPhone"
												defaultValue={selectedBusiness.ownerPhone}
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
									</div>
								</div>
								
								{/* Address Section */}
								<div>
									<h3 className="text-lg font-semibold mb-4 text-gray-900 border-b pb-2">Business Address</h3>
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Street Address *</label>
											<input
												type="text"
												name="street"
												defaultValue={selectedBusiness.address.street}
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
											<input
												type="text"
												name="city"
												defaultValue={selectedBusiness.address.city}
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
									</div>
									<div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">State *</label>
											<input
												type="text"
												name="state"
												defaultValue={selectedBusiness.address.state}
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Postal Code *</label>
											<input
												type="text"
												name="postalCode"
												defaultValue={selectedBusiness.address.postalCode}
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Country *</label>
											<input
												type="text"
												name="country"
												defaultValue={selectedBusiness.address.country}
												required
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
											/>
										</div>
									</div>
								</div>
								
								<div className="flex justify-end gap-4 pt-4 border-t">
									<button
										type="button"
										onClick={() => {
											setShowEditBusiness(false);
											setSelectedBusiness(null);
										}}
										className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700"
									>
										Update Business
									</button>
								</div>
							</form>
						</div>
					</div>
				)}

				{/* Assign Admin Modal */}
				{showAssignAdmin && selectedBusiness && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-md">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">Assign Business Admin</h2>
								<button 
									onClick={() => {
										setShowAssignAdmin(false);
										setSelectedBusiness(null);
									}}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<div className="mb-4">
								<p className="text-sm text-gray-600 mb-2">
									Assign a Business Admin to: <strong>{selectedBusiness.businessName}</strong>
								</p>
								<div className="bg-blue-50 p-3 rounded-md mb-4">
									<p className="text-sm text-blue-800 font-medium mb-2">Business Admin Flow:</p>
									<ol className="text-sm text-blue-700 list-decimal list-inside space-y-1">
										<li>Admin will receive login credentials</li>
										<li>Admin can only access this specific business</li>
										<li>Admin can create staff members for their business</li>
										<li>Admin manages products, orders, customers, etc.</li>
									</ol>
								</div>
							</div>
							
							<form onSubmit={(e) => {
								e.preventDefault();
								const formData = new FormData(e.currentTarget);
								assignBusinessAdmin(
									selectedBusiness.businessId,
									formData.get('adminEmail') as string,
									formData.get('adminName') as string
								);
							}} className="space-y-4">
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Admin Full Name *</label>
									<input
										type="text"
										name="adminName"
										placeholder="e.g., John Smith"
										required
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
									/>
								</div>
								
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Admin Email *</label>
									<input
										type="email"
										name="adminEmail"
										placeholder="e.g., admin@business.com"
										required
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
									/>
								</div>
								
								<div className="bg-yellow-50 p-3 rounded-md">
									<p className="text-sm text-yellow-800">
										<strong>Default Password:</strong> Admin123!
									</p>
									<p className="text-xs text-yellow-700 mt-1">
										Admin should change password after first login
									</p>
								</div>
								
								<div className="flex justify-end gap-4 pt-4">
									<button
										type="button"
										onClick={() => {
											setShowAssignAdmin(false);
											setSelectedBusiness(null);
										}}
										className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
									>
										Assign Admin
									</button>
								</div>
							</form>
						</div>
					</div>
				)}

				{/* Mobile App Configuration Modal */}
				{showMobileConfig && selectedBusiness && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-2xl">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">Mobile App Configuration</h2>
								<button 
									onClick={() => {
										setShowMobileConfig(false);
										setSelectedBusiness(null);
									}}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<div className="mb-4">
								<p className="text-sm text-gray-600 mb-2">
									Configure mobile app settings for: <strong>{selectedBusiness.businessName}</strong>
								</p>
								<div className="bg-gray-100 p-3 rounded-md">
									<p className="text-sm font-mono">
										<strong>Mobile App ID:</strong> {selectedBusiness.mobileAppId}
									</p>
									<p className="text-xs text-gray-600 mt-1">
										Share this ID with the business for mobile app configuration
									</p>
								</div>
							</div>
							
							<form onSubmit={(e) => {
								e.preventDefault();
								const formData = new FormData(e.currentTarget);
								updateMobileAppConfig(selectedBusiness.businessId, {
									enabled: formData.get('enabled') === 'true',
									qrCodeEnabled: formData.get('qrCodeEnabled') === 'true',
									deliveryEnabled: formData.get('deliveryEnabled') === 'true',
									pickupEnabled: formData.get('pickupEnabled') === 'true',
								});
							}} className="space-y-4">
								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div>
										<label className="flex items-center">
											<input
												type="checkbox"
												name="enabled"
												value="true"
												defaultChecked={selectedBusiness.mobileAppConfig.enabled}
												className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
											/>
											<span className="ml-2 text-sm font-medium text-gray-700">Enable Mobile App</span>
										</label>
									</div>
									<div>
										<label className="flex items-center">
											<input
												type="checkbox"
												name="qrCodeEnabled"
												value="true"
												defaultChecked={selectedBusiness.mobileAppConfig.qrCodeEnabled}
												className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
											/>
											<span className="ml-2 text-sm font-medium text-gray-700">Enable QR Code Scanning</span>
										</label>
									</div>
									<div>
										<label className="flex items-center">
											<input
												type="checkbox"
												name="deliveryEnabled"
												value="true"
												defaultChecked={selectedBusiness.mobileAppConfig.deliveryEnabled}
												className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
											/>
											<span className="ml-2 text-sm font-medium text-gray-700">Enable Delivery</span>
										</label>
									</div>
									<div>
										<label className="flex items-center">
											<input
												type="checkbox"
												name="pickupEnabled"
												value="true"
												defaultChecked={selectedBusiness.mobileAppConfig.pickupEnabled}
												className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
											/>
											<span className="ml-2 text-sm font-medium text-gray-700">Enable Pickup</span>
										</label>
									</div>
								</div>
								
								<div className="bg-yellow-50 p-3 rounded-md">
									<p className="text-sm text-yellow-800">
										<strong>Configuration Instructions:</strong>
									</p>
									<ol className="text-sm text-yellow-700 mt-2 list-decimal list-inside space-y-1">
										<li>Share the Mobile App ID with the business owner</li>
										<li>Business owner configures the mobile app with this ID</li>
										<li>Mobile app will only show products/orders for this business</li>
										<li>Business admin can manage their business through web-admin</li>
									</ol>
								</div>
								
								<div className="flex justify-end gap-4 pt-4">
									<button
										type="button"
										onClick={() => {
											setShowMobileConfig(false);
											setSelectedBusiness(null);
										}}
										className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
									>
										Update Configuration
									</button>
								</div>
							</form>
						</div>
					</div>
				)}
		</ProtectedRoute>
	);
}


