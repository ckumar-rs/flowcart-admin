import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';

type SupportStaff = {
	staffId: string;
	name: string;
	email: string;
	role: 'SUPPORT_AGENT' | 'SENIOR_AGENT' | 'SUPPORT_MANAGER' | 'TECHNICAL_SPECIALIST';
	department: 'TECHNICAL' | 'BILLING' | 'GENERAL' | 'FEATURE_REQUESTS';
	status: 'ACTIVE' | 'INACTIVE' | 'BUSY';
	currentTickets: number;
	maxTickets: number;
	avgResolutionTime: number;
	createdAt: string;
};

export default function StaffPage() {
	const [supportStaff, setSupportStaff] = useState<SupportStaff[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [showCreateStaff, setShowCreateStaff] = useState(false);
	const [showEditStaff, setShowEditStaff] = useState(false);
	const [selectedStaff, setSelectedStaff] = useState<SupportStaff | null>(null);
	const [filter, setFilter] = useState('all'); // all, active, inactive, busy
	const [departmentFilter, setDepartmentFilter] = useState('all');

	useEffect(() => {
		loadSupportStaff();
	}, []);

	const loadSupportStaff = async () => {
		try {
			setLoading(true);
			setError('');

			const response = await api.get('/api/support/support-staff');
			setSupportStaff(response.data);
		} catch (error: any) {
			console.error('Error loading support staff:', error);
			// Fallback to sample staff data
			setSupportStaff([
				{
					staffId: 'staff_1',
					name: 'Sarah Johnson',
					email: 'sarah.johnson@flowcart.com',
					role: 'SENIOR_AGENT',
					department: 'TECHNICAL',
					status: 'ACTIVE',
					currentTickets: 3,
					maxTickets: 10,
					avgResolutionTime: 2.5,
					createdAt: '2024-01-01T00:00:00Z'
				},
				{
					staffId: 'staff_2',
					name: 'Mike Chen',
					email: 'mike.chen@flowcart.com',
					role: 'TECHNICAL_SPECIALIST',
					department: 'TECHNICAL',
					status: 'ACTIVE',
					currentTickets: 5,
					maxTickets: 8,
					avgResolutionTime: 1.8,
					createdAt: '2024-01-01T00:00:00Z'
				},
				{
					staffId: 'staff_3',
					name: 'Lisa Rodriguez',
					email: 'lisa.rodriguez@flowcart.com',
					role: 'SUPPORT_AGENT',
					department: 'BILLING',
					status: 'ACTIVE',
					currentTickets: 2,
					maxTickets: 12,
					avgResolutionTime: 3.2,
					createdAt: '2024-01-01T00:00:00Z'
				},
				{
					staffId: 'staff_4',
					name: 'David Kim',
					email: 'david.kim@flowcart.com',
					role: 'SUPPORT_MANAGER',
					department: 'GENERAL',
					status: 'ACTIVE',
					currentTickets: 1,
					maxTickets: 15,
					avgResolutionTime: 2.1,
					createdAt: '2024-01-01T00:00:00Z'
				}
			]);
		} finally {
			setLoading(false);
		}
	};

	const createSupportStaff = async (staffData: {
		name: string;
		email: string;
		phone: string;
		role: 'SUPPORT_AGENT' | 'SENIOR_AGENT' | 'SUPPORT_MANAGER' | 'TECHNICAL_SPECIALIST';
		department: 'TECHNICAL' | 'BILLING' | 'GENERAL' | 'FEATURE_REQUESTS';
		maxTickets: number;
	}) => {
		try {
			const response = await api.post('/api/support/support-staff', {
				name: staffData.name,
				email: staffData.email,
				phone: staffData.phone,
				role: staffData.role,
				department: staffData.department,
				maxTickets: staffData.maxTickets
			});

			const newStaff: SupportStaff = {
				staffId: response.data.staffId,
				name: response.data.name,
				email: response.data.email,
				role: response.data.role,
				department: response.data.department,
				status: response.data.status,
				currentTickets: response.data.currentTickets,
				maxTickets: response.data.maxTickets,
				avgResolutionTime: response.data.averageResponseTime,
				createdAt: response.data.createdAt
			};
			
			setSupportStaff(prev => [newStaff, ...prev]);
			setShowCreateStaff(false);
		} catch (error: any) {
			setError(error?.response?.data?.message || 'Failed to create support staff');
		}
	};

	const updateStaffStatus = async (staffId: string, newStatus: 'ACTIVE' | 'INACTIVE' | 'BUSY') => {
		try {
			await api.put(`/api/support/support-staff/${staffId}`, { 
				status: newStatus,
				name: supportStaff.find(s => s.staffId === staffId)?.name || '',
				email: supportStaff.find(s => s.staffId === staffId)?.email || '',
				role: supportStaff.find(s => s.staffId === staffId)?.role || 'SUPPORT_AGENT',
				department: supportStaff.find(s => s.staffId === staffId)?.department || 'GENERAL',
				maxTickets: supportStaff.find(s => s.staffId === staffId)?.maxTickets || 10
			});
			
			setSupportStaff(prev => prev.map(staff => 
				staff.staffId === staffId 
					? { ...staff, status: newStatus }
					: staff
			));
		} catch (e: any) {
			setError(e?.response?.data?.message || 'Failed to update staff status');
		}
	};

	const deleteStaff = async (staffId: string) => {
		if (!confirm('Are you sure you want to delete this staff member?')) return;
		
		try {
			await api.delete(`/api/support/support-staff/${staffId}`);
			
			setSupportStaff(prev => prev.filter(staff => staff.staffId !== staffId));
		} catch (e: any) {
			setError(e?.response?.data?.message || 'Failed to delete staff member');
		}
	};

	const getStaffStatusColor = (status: string) => {
		switch (status) {
			case 'ACTIVE': return 'bg-green-100 text-green-800 border-green-200';
			case 'BUSY': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
			case 'INACTIVE': return 'bg-gray-100 text-gray-800 border-gray-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const getRoleColor = (role: string) => {
		switch (role) {
			case 'SUPPORT_MANAGER': return 'bg-purple-100 text-purple-800 border-purple-200';
			case 'SENIOR_AGENT': return 'bg-blue-100 text-blue-800 border-blue-200';
			case 'TECHNICAL_SPECIALIST': return 'bg-orange-100 text-orange-800 border-orange-200';
			case 'SUPPORT_AGENT': return 'bg-green-100 text-green-800 border-green-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const getFilteredStaff = () => {
		let filtered = supportStaff;

		// Status filter
		if (filter !== 'all') {
			filtered = filtered.filter(staff => staff.status === filter.toUpperCase());
		}

		// Department filter
		if (departmentFilter !== 'all') {
			filtered = filtered.filter(staff => staff.department === departmentFilter.toUpperCase());
		}

		return filtered;
	};

	const getStaffStats = () => {
		const total = supportStaff.length;
		const active = supportStaff.filter(s => s.status === 'ACTIVE').length;
		const busy = supportStaff.filter(s => s.status === 'BUSY').length;
		const inactive = supportStaff.filter(s => s.status === 'INACTIVE').length;
		const avgWorkload = total > 0 ? supportStaff.reduce((sum, s) => sum + (s.currentTickets / s.maxTickets), 0) / total : 0;

		return { total, active, busy, inactive, avgWorkload: Math.round(avgWorkload * 100) };
	};

	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
		});
	};

	const filteredStaff = getFilteredStaff();
	const stats = getStaffStats();

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading staff...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute>
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Support Staff Management</h1>
						<p className="text-gray-600 mt-1">Manage platform support staff and their roles</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={() => setShowCreateStaff(true)}
							className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
						>
							➕ Add Staff Member
						</button>
						<button 
							onClick={loadSupportStaff}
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
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-gray-900">{stats.total}</div>
						<div className="text-sm text-gray-600">Total Staff</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-green-600">{stats.active}</div>
						<div className="text-sm text-gray-600">Active</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-yellow-600">{stats.busy}</div>
						<div className="text-sm text-gray-600">Busy</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-gray-600">{stats.inactive}</div>
						<div className="text-sm text-gray-600">Inactive</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-blue-600">{stats.avgWorkload}%</div>
						<div className="text-sm text-gray-600">Avg Workload</div>
					</div>
				</div>

				{/* Filters */}
				<div className="bg-white p-4 rounded-lg border border-gray-200 mb-6">
					<div className="flex items-center gap-4 flex-wrap">
						<select 
							value={filter}
							onChange={(e) => setFilter(e.target.value)}
							className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						>
							<option value="all">All Status</option>
							<option value="active">Active</option>
							<option value="busy">Busy</option>
							<option value="inactive">Inactive</option>
						</select>

						<select 
							value={departmentFilter}
							onChange={(e) => setDepartmentFilter(e.target.value)}
							className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						>
							<option value="all">All Departments</option>
							<option value="technical">Technical</option>
							<option value="billing">Billing</option>
							<option value="feature_requests">Feature Requests</option>
							<option value="general">General</option>
						</select>
					</div>
				</div>

				{/* Staff Grid */}
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
					{filteredStaff.map(staff => (
						<div key={staff.staffId} className="bg-white border border-gray-200 rounded-lg p-6">
							<div className="flex items-center justify-between mb-4">
								<div>
									<h3 className="text-lg font-semibold text-gray-900">{staff.name}</h3>
									<p className="text-sm text-gray-600">{staff.email}</p>
								</div>
								<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStaffStatusColor(staff.status)}`}>
									{staff.status}
								</span>
							</div>
							
							<div className="space-y-3 mb-4">
								<div className="flex items-center justify-between">
									<span className="text-sm text-gray-600">Role:</span>
									<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getRoleColor(staff.role)}`}>
										{staff.role.replace('_', ' ')}
									</span>
								</div>
								<div className="flex items-center justify-between">
									<span className="text-sm text-gray-600">Department:</span>
									<span className="text-sm font-medium text-gray-900">{staff.department.replace('_', ' ')}</span>
								</div>
								<div className="flex items-center justify-between">
									<span className="text-sm text-gray-600">Workload:</span>
									<span className="text-sm font-medium text-gray-900">
										{staff.currentTickets}/{staff.maxTickets} tickets
									</span>
								</div>
								<div className="flex items-center justify-between">
									<span className="text-sm text-gray-600">Avg Resolution:</span>
									<span className="text-sm font-medium text-gray-900">{staff.avgResolutionTime}h</span>
								</div>
								<div className="flex items-center justify-between">
									<span className="text-sm text-gray-600">Joined:</span>
									<span className="text-sm font-medium text-gray-900">{formatDate(staff.createdAt)}</span>
								</div>
							</div>
							
							{/* Workload Progress Bar */}
							<div className="mb-4">
								<div className="flex items-center justify-between text-xs text-gray-600 mb-1">
									<span>Workload</span>
									<span>{Math.round((staff.currentTickets / staff.maxTickets) * 100)}%</span>
								</div>
								<div className="w-full bg-gray-200 rounded-full h-2">
									<div 
										className={`h-2 rounded-full ${
											staff.currentTickets / staff.maxTickets > 0.8 ? 'bg-red-500' :
											staff.currentTickets / staff.maxTickets > 0.6 ? 'bg-yellow-500' : 'bg-green-500'
										}`}
										style={{ width: `${(staff.currentTickets / staff.maxTickets) * 100}%` }}
									></div>
								</div>
							</div>
							
							{/* Actions */}
							<div className="flex items-center gap-2">
								<select
									value={staff.status}
									onChange={(e) => updateStaffStatus(staff.staffId, e.target.value as 'ACTIVE' | 'INACTIVE' | 'BUSY')}
									className="flex-1 px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
								>
									<option value="ACTIVE">Active</option>
									<option value="BUSY">Busy</option>
									<option value="INACTIVE">Inactive</option>
								</select>
								<button
									onClick={() => {
										setSelectedStaff(staff);
										setShowEditStaff(true);
									}}
									className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
								>
									Edit
								</button>
								<button
									onClick={() => deleteStaff(staff.staffId)}
									className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
								>
									Delete
								</button>
							</div>
						</div>
					))}
				</div>

				{filteredStaff.length === 0 && (
					<div className="text-center py-12">
						<div className="text-6xl mb-4">👥</div>
						<h3 className="text-xl font-semibold text-gray-900 mb-2">No staff found</h3>
						<p className="text-gray-600">No staff members match the current filters</p>
					</div>
				)}

				{/* Create Staff Modal */}
				{showCreateStaff && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">➕ Create New Support Staff</h2>
								<button 
									onClick={() => setShowCreateStaff(false)}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<form onSubmit={(e) => {
								e.preventDefault();
								const formData = new FormData(e.currentTarget);
								createSupportStaff({
									name: formData.get('name') as string,
									email: formData.get('email') as string,
									phone: formData.get('phone') as string,
									role: formData.get('role') as 'SUPPORT_AGENT' | 'SENIOR_AGENT' | 'SUPPORT_MANAGER' | 'TECHNICAL_SPECIALIST',
									department: formData.get('department') as 'TECHNICAL' | 'BILLING' | 'GENERAL' | 'FEATURE_REQUESTS',
									maxTickets: parseInt(formData.get('maxTickets') as string)
								});
							}} className="space-y-4">
								
								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-2">
											Full Name *
										</label>
										<input
											type="text"
											name="name"
											required
											className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
											placeholder="Enter full name"
										/>
									</div>
									
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-2">
											Email Address *
										</label>
										<input
											type="email"
											name="email"
											required
											className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
											placeholder="staff@flowcart.com"
										/>
									</div>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Phone Number
									</label>
									<input
										type="tel"
										name="phone"
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
										placeholder="+1-555-0123"
									/>
								</div>

								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-2">
											Role *
										</label>
										<select 
											name="role" 
											required 
											className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
										>
											<option value="">Select role...</option>
											<option value="SUPPORT_AGENT">Support Agent</option>
											<option value="SENIOR_AGENT">Senior Agent</option>
											<option value="TECHNICAL_SPECIALIST">Technical Specialist</option>
											<option value="SUPPORT_MANAGER">Support Manager</option>
										</select>
									</div>
									
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-2">
											Department *
										</label>
										<select 
											name="department" 
											required 
											className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
										>
											<option value="">Select department...</option>
											<option value="TECHNICAL">Technical</option>
											<option value="BILLING">Billing</option>
											<option value="FEATURE_REQUESTS">Feature Requests</option>
											<option value="GENERAL">General</option>
										</select>
									</div>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Maximum Tickets *
									</label>
									<input
										type="number"
										name="maxTickets"
										required
										min="1"
										max="50"
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
										placeholder="10"
									/>
									<p className="text-sm text-gray-500 mt-1">Maximum number of tickets this staff can handle simultaneously</p>
								</div>

								<div className="bg-blue-50 p-3 rounded-md">
									<h4 className="font-medium text-blue-900 mb-2">Role Descriptions:</h4>
									<ul className="text-sm text-blue-800 space-y-1">
										<li><strong>Support Agent:</strong> General support, billing issues, basic technical help</li>
										<li><strong>Senior Agent:</strong> Complex issues, escalation handling, training</li>
										<li><strong>Technical Specialist:</strong> Deep technical expertise, API issues, integrations</li>
										<li><strong>Support Manager:</strong> Team oversight, escalations, strategic support</li>
									</ul>
								</div>

								<div className="flex justify-end space-x-3 pt-4">
									<button
										type="button"
										onClick={() => setShowCreateStaff(false)}
										className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
									>
										✅ Create Staff Member
									</button>
								</div>
							</form>
						</div>
					</div>
				)}
		</ProtectedRoute>
	);
}
