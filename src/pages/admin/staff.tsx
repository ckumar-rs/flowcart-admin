import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessContext } from '@/lib/api';

type StaffRole = 'OWNER' | 'MANAGER' | 'STAFF' | 'CASHIER' | 'KITCHEN' | 'DELIVERY';

type StaffMember = {
	staffId: string;
	firstName: string;
	lastName: string;
	email: string;
	phone: string;
	role: StaffRole;
	status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
	hireDate: string;
	lastLogin?: string;
	avatar?: string;
};

type RoleDefinition = {
	roleId?: string;
	role: StaffRole | string;
	name: string;
	description: string;
	isDefault: boolean;
	canManageProducts: boolean;
	canManageOrders: boolean;
	canManageCustomers: boolean;
	canManageStaff: boolean;
	canViewReports: boolean;
	canManageSettings: boolean;
};

export default function StaffPage() {
	const [staff, setStaff] = useState<StaffMember[]>([]);
	const [roles, setRoles] = useState<RoleDefinition[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
	const [showAddStaff, setShowAddStaff] = useState(false);
	const [showEditStaff, setShowEditStaff] = useState(false);
	const [showRoleManager, setShowRoleManager] = useState(false);
	const [showCreateRole, setShowCreateRole] = useState(false);
	const [showEditRole, setShowEditRole] = useState(false);
	const [selectedRole, setSelectedRole] = useState<RoleDefinition | null>(null);
	const [filter, setFilter] = useState('all'); // all, active, inactive, suspended
	const [roleFilter, setRoleFilter] = useState('all');
	const [searchTerm, setSearchTerm] = useState('');
	
	const [newRole, setNewRole] = useState({
		roleCode: '',
		name: '',
		description: '',
		canManageProducts: false,
		canManageOrders: false,
		canManageCustomers: false,
		canManageStaff: false,
		canViewReports: false,
		canManageSettings: false
	});

	const [editRoleData, setEditRoleData] = useState({
		name: '',
		description: '',
		canManageProducts: false,
		canManageOrders: false,
		canManageCustomers: false,
		canManageStaff: false,
		canViewReports: false,
		canManageSettings: false
	});

	// Form states
	const [newStaff, setNewStaff] = useState({
		firstName: '',
		lastName: '',
		email: '',
		phone: '',
		role: 'STAFF' as StaffRole,
	});

	const [editStaff, setEditStaff] = useState({
		staffId: '',
		firstName: '',
		lastName: '',
		email: '',
		phone: '',
		role: 'STAFF' as StaffRole,
		status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE' | 'SUSPENDED',
		canManageProducts: false,
		canManageOrders: false,
		canManageCustomers: false,
		canManageStaff: false,
		canViewReports: false,
		canManageSettings: false,
	});

	useEffect(() => {
		loadStaff();
		loadRoles();
	}, []);

	const loadStaff = async () => {
		try {
			setLoading(true);
			setError('');

			const context = getCurrentBusinessContext();
			if (!context?.businessId) {
				setError('No business selected');
				return;
			}

			const response = await api.get(`/api/staff/business/${context.businessId}`);
			const apiStaff = response.data;
			
			// Transform API data to match our StaffMember type
			const transformedStaff: StaffMember[] = apiStaff.map((staff: any) => ({
				staffId: staff.staffId,
				firstName: staff.firstName,
				lastName: staff.lastName,
				email: staff.email,
				phone: staff.phone,
				role: staff.role,
				status: staff.status,
				hireDate: staff.createdAt,
				lastLogin: staff.updatedAt,
				avatar: `https://ui-avatars.com/api/?name=${staff.firstName}+${staff.lastName}&background=0D9488&color=fff`
			}));
			
			setStaff(transformedStaff);
		} catch (error: any) {
			console.error('Error loading staff:', error);
			if (error?.response?.status !== 404) {
				setError(error?.response?.data?.message || 'Failed to load staff');
			}
		} finally {
			setLoading(false);
		}
	};

	const loadRoles = async () => {
		try {
			const context = getCurrentBusinessContext();
			if (!context?.businessId) {
				setError('No business context available');
				return;
			}

			const response = await api.get(`/api/roles/business/${context.businessId}`);
			const apiRoles = response.data;
			
			// If no roles exist, seed default roles
			if (!apiRoles || apiRoles.length === 0) {
				console.log('No roles found, seeding default roles...');
				await api.post(`/api/roles/business/${context.businessId}/seed`);
				// Reload roles after seeding
				const reloadResponse = await api.get(`/api/roles/business/${context.businessId}`);
				const seededRoles = reloadResponse.data;
				transformAndSetRoles(seededRoles);
			} else {
				transformAndSetRoles(apiRoles);
			}
		} catch (e: any) {
			console.error('Failed to load roles:', e);
			if (e?.response?.status === 404 || (e?.response?.data && Array.isArray(e.response.data) && e.response.data.length === 0)) {
				// Try to seed default roles
				try {
					const context = getCurrentBusinessContext();
					if (context?.businessId) {
						await api.post(`/api/roles/business/${context.businessId}/seed`);
						await loadRoles(); // Retry loading
					}
				} catch (seedError) {
					console.error('Failed to seed roles:', seedError);
					setError('Failed to load roles');
				}
			} else {
				setError('Failed to load roles');
			}
		}
	};

	const transformAndSetRoles = (apiRoles: any[]) => {
		const transformedRoles: RoleDefinition[] = apiRoles.map((role: any) => ({
			roleId: role.roleId,
			role: role.role,
			name: role.name,
			description: role.description,
			isDefault: role.isDefault,
			canManageProducts: role.canManageProducts,
			canManageOrders: role.canManageOrders,
			canManageCustomers: role.canManageCustomers,
			canManageStaff: role.canManageStaff,
			canViewReports: role.canViewReports,
			canManageSettings: role.canManageSettings
		}));
		
		setRoles(transformedRoles);
	};

	const createRole = async (e: React.FormEvent) => {
		e.preventDefault();
		
		try {
			const context = getCurrentBusinessContext();
			if (!context?.businessId) {
				setError('No business context available');
				return;
			}

			await api.post(`/api/roles/business/${context.businessId}`, newRole);
			
			// Reload roles list to get the new role
			await loadRoles();
			
			setShowCreateRole(false);
			setNewRole({
				roleCode: '',
				name: '',
				description: '',
				canManageProducts: false,
				canManageOrders: false,
				canManageCustomers: false,
				canManageStaff: false,
				canViewReports: false,
				canManageSettings: false
			});
		} catch (e: any) {
			setError(e?.response?.data?.message || 'Failed to create role');
		}
	};

	const updateRole = async (e: React.FormEvent) => {
		e.preventDefault();
		
		if (!selectedRole) return;
		
		try {
			const context = getCurrentBusinessContext();
			if (!context?.businessId) {
				setError('No business context available');
				return;
			}

			// Get roleId from selectedRole
			if (!selectedRole.roleId) {
				setError('Role ID not found');
				return;
			}

			await api.put(`/api/roles/${selectedRole.roleId}?businessId=${context.businessId}`, editRoleData);
			
			// Reload roles list
			await loadRoles();
			
			setShowEditRole(false);
			setSelectedRole(null);
		} catch (e: any) {
			setError(e?.response?.data?.message || 'Failed to update role');
		}
	};

	const deleteRole = async (roleToDelete: RoleDefinition) => {
		if (!confirm(`Are you sure you want to delete the role "${roleToDelete.name}"?`)) {
			return;
		}

		try {
			const context = getCurrentBusinessContext();
			if (!context?.businessId) {
				setError('No business context available');
				return;
			}

			// Get roleId
			if (!roleToDelete.roleId) {
				setError('Role ID not found');
				return;
			}

			await api.delete(`/api/roles/${roleToDelete.roleId}?businessId=${context.businessId}`);
			
			// Reload roles list
			await loadRoles();
		} catch (e: any) {
			setError(e?.response?.data?.message || 'Failed to delete role');
		}
	};

	const openEditRole = (role: RoleDefinition) => {
		setSelectedRole(role);
		setEditRoleData({
			name: role.name,
			description: role.description,
			canManageProducts: role.canManageProducts,
			canManageOrders: role.canManageOrders,
			canManageCustomers: role.canManageCustomers,
			canManageStaff: role.canManageStaff,
			canViewReports: role.canViewReports,
			canManageSettings: role.canManageSettings
		});
		setShowEditRole(true);
	};

	const addStaff = async (e: React.FormEvent) => {
		e.preventDefault();
		
		try {
			const context = getCurrentBusinessContext();
			if (!context?.businessId) {
				setError('No business context available');
				return;
			}

			const payload = {
				firstName: newStaff.firstName,
				lastName: newStaff.lastName,
				email: newStaff.email,
				phone: newStaff.phone,
				role: newStaff.role
			};

			await api.post(`/api/staff/business/${context.businessId}`, payload);
			
			// Reload staff list to get the new member
			await loadStaff();
			
			setShowAddStaff(false);
			setNewStaff({ firstName: '', lastName: '', email: '', phone: '', role: 'STAFF' });
		} catch (e: any) {
			setError(e?.response?.data?.message || e?.response?.data || 'Failed to add staff member');
		}
	};

	const updateStaff = async (e: React.FormEvent) => {
		e.preventDefault();
		
		try {
			const context = getCurrentBusinessContext();
			if (!context?.businessId) {
				setError('No business context available');
				return;
			}

			const payload = {
				firstName: editStaff.firstName,
				lastName: editStaff.lastName,
				phone: editStaff.phone,
				role: editStaff.role,
				status: editStaff.status,
				canManageProducts: editStaff.canManageProducts,
				canManageOrders: editStaff.canManageOrders,
				canManageCustomers: editStaff.canManageCustomers,
				canManageStaff: editStaff.canManageStaff,
				canViewReports: editStaff.canViewReports,
				canManageSettings: editStaff.canManageSettings,
			};

			await api.put(`/api/staff/business/${context.businessId}/${editStaff.staffId}`, payload);
			
			// Reload staff list to get updated data
			await loadStaff();
			
			setShowEditStaff(false);
			setEditStaff({ 
				staffId: '', 
				firstName: '', 
				lastName: '', 
				email: '', 
				phone: '', 
				role: 'STAFF', 
				status: 'ACTIVE', 
				canManageProducts: false,
				canManageOrders: false,
				canManageCustomers: false,
				canManageStaff: false,
				canViewReports: false,
				canManageSettings: false,
			});
		} catch (e: any) {
			setError(e?.response?.data?.message || e?.response?.data || 'Failed to update staff member');
		}
	};

	const deleteStaff = async (staffId: string) => {
		if (!window.confirm('Are you sure you want to delete this staff member? This action cannot be undone.')) {
			return;
		}

		try {
			const context = getCurrentBusinessContext();
			if (!context?.businessId) {
				setError('No business context available');
				return;
			}

			await api.delete(`/api/staff/business/${context.businessId}/${staffId}`);
			
			// Remove from local state
			setStaff(prev => prev.filter(member => member.staffId !== staffId));
		} catch (e: any) {
			setError(e?.response?.data?.message || e?.response?.data || 'Failed to delete staff member');
		}
	};

	const toggleStaffStatus = async (staffId: string, status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED') => {
		try {
			// Status update via API - note: backend doesn't have status endpoint yet
			// For now, update locally - can be enhanced when backend adds status endpoint
			setStaff(prev => prev.map(member => 
				member.staffId === staffId 
					? { ...member, status }
					: member
			));
		} catch (e: any) {
			setError(e?.response?.data?.message || 'Failed to update staff status');
		}
	};

	const getFilteredStaff = () => {
		let filtered = staff;

		// Status filter
		if (filter !== 'all') {
			filtered = filtered.filter(member => member.status === filter.toUpperCase());
		}

		// Role filter
		if (roleFilter !== 'all') {
			filtered = filtered.filter(member => member.role === roleFilter);
		}

		// Search filter
		if (searchTerm) {
			const term = searchTerm.toLowerCase();
			filtered = filtered.filter(member => 
				member.firstName.toLowerCase().includes(term) ||
				member.lastName.toLowerCase().includes(term) ||
				member.email.toLowerCase().includes(term)
			);
		}

		return filtered;
	};

	const getRoleColor = (role: StaffRole) => {
		switch (role) {
			case 'OWNER': return 'bg-purple-100 text-purple-800 border-purple-200';
			case 'MANAGER': return 'bg-blue-100 text-blue-800 border-blue-200';
			case 'STAFF': return 'bg-gray-100 text-gray-800 border-gray-200';
			case 'CASHIER': return 'bg-green-100 text-green-800 border-green-200';
			case 'KITCHEN': return 'bg-orange-100 text-orange-800 border-orange-200';
			case 'DELIVERY': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case 'ACTIVE': return 'bg-green-100 text-green-800 border-green-200';
			case 'INACTIVE': return 'bg-gray-100 text-gray-800 border-gray-200';
			case 'SUSPENDED': return 'bg-red-100 text-red-800 border-red-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
		});
	};

	const filteredStaff = getFilteredStaff();

	if (loading) {
		return (
			<ProtectedRoute>
					<div className="min-h-screen flex items-center justify-center">
						<div className="text-center">
							<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
							<p className="mt-4 text-gray-600">Loading staff data...</p>
						</div>
					</div>
			</ProtectedRoute>
		);
	}

	return (
		<ProtectedRoute requiredRole="BUSINESS_ADMIN">
			<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Staff Management</h1>
						<p className="text-gray-600 mt-1">Manage staff members and role-based access control</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={() => setShowRoleManager(true)}
							className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
						>
							👥 Role Manager
						</button>
						<button 
							onClick={() => setShowAddStaff(true)}
							className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
						>
							➕ Add Staff
						</button>
						<button 
							onClick={loadStaff}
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

				{/* Filters */}
				<div className="bg-white p-4 rounded-lg border border-gray-200 mb-6">
					<div className="flex items-center gap-4 flex-wrap">
						<input
							type="text"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							placeholder="Search staff..."
							className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						/>
						<select 
							value={filter}
							onChange={(e) => setFilter(e.target.value)}
							className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						>
							<option value="all">All Status</option>
							<option value="active">Active</option>
							<option value="inactive">Inactive</option>
							<option value="suspended">Suspended</option>
						</select>
						<select 
							value={roleFilter}
							onChange={(e) => setRoleFilter(e.target.value)}
							className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						>
							<option value="all">All Roles</option>
							{roles.map(role => (
								<option key={role.role} value={role.role}>{role.name}</option>
							))}
						</select>
					</div>
				</div>

				{/* Staff Table */}
				<div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
					<div className="overflow-x-auto">
						<table className="w-full">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Staff Member</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Login</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
								</tr>
							</thead>
							<tbody className="bg-white divide-y divide-gray-200">
								{filteredStaff.map((member) => (
									<tr key={member.staffId} className="hover:bg-gray-50">
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="flex items-center">
												<div className="h-10 w-10 rounded-full overflow-hidden mr-3">
													<img 
														src={member.avatar} 
														alt={`${member.firstName} ${member.lastName}`}
														className="h-full w-full object-cover"
													/>
												</div>
												<div>
													<div className="text-sm font-medium text-gray-900">{member.firstName} {member.lastName}</div>
													<div className="text-sm text-gray-500">{member.email}</div>
													<div className="text-sm text-gray-500">{member.phone}</div>
												</div>
											</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getRoleColor(member.role)}`}>
												{roles.find(r => r.role === member.role)?.name || member.role}
											</span>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(member.status)}`}>
												{member.status}
											</span>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">
												{member.lastLogin ? formatDate(member.lastLogin) : 'Never'}
											</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="flex items-center gap-2">
											<button
												onClick={() => {
									// Get role permissions as defaults
									const rolePermissions = roles.find(r => r.role === member.role);
									setEditStaff({
										staffId: member.staffId,
										firstName: member.firstName,
										lastName: member.lastName,
										email: member.email,
										phone: member.phone,
										role: member.role,
										status: member.status,
										canManageProducts: rolePermissions?.canManageProducts || false,
										canManageOrders: rolePermissions?.canManageOrders || false,
										canManageCustomers: rolePermissions?.canManageCustomers || false,
										canManageStaff: rolePermissions?.canManageStaff || false,
										canViewReports: rolePermissions?.canViewReports || false,
										canManageSettings: rolePermissions?.canManageSettings || false,
									});
													setShowEditStaff(true);
												}}
												className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
											>
												Edit
											</button>
											<button
												onClick={() => deleteStaff(member.staffId)}
												className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
											>
												Delete
											</button>
												<select
													value={member.status}
													onChange={(e) => toggleStaffStatus(member.staffId, e.target.value as 'ACTIVE' | 'INACTIVE' | 'SUSPENDED')}
													className="px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
												>
													<option value="ACTIVE">Active</option>
													<option value="INACTIVE">Inactive</option>
													<option value="SUSPENDED">Suspended</option>
												</select>
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>

				{filteredStaff.length === 0 && (
					<div className="text-center py-12">
						<div className="text-6xl mb-4">👥</div>
						<h3 className="text-xl font-semibold text-gray-900 mb-2">No staff members found</h3>
						<p className="text-gray-600">No staff members match the current filters</p>
					</div>
				)}

				{/* Add Staff Modal */}
				{showAddStaff && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-md">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">Add New Staff Member</h2>
								<button 
									onClick={() => setShowAddStaff(false)}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<form onSubmit={addStaff} className="space-y-4">
								<div className="grid grid-cols-2 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
										<input
											type="text"
											required
											value={newStaff.firstName}
											onChange={(e) => setNewStaff(prev => ({ ...prev, firstName: e.target.value }))}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
										<input
											type="text"
											required
											value={newStaff.lastName}
											onChange={(e) => setNewStaff(prev => ({ ...prev, lastName: e.target.value }))}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
										/>
									</div>
								</div>
								
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
									<input
										type="email"
										required
										value={newStaff.email}
										onChange={(e) => setNewStaff(prev => ({ ...prev, email: e.target.value }))}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
									/>
								</div>
								
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
									<input
										type="tel"
										required
										value={newStaff.phone}
										onChange={(e) => setNewStaff(prev => ({ ...prev, phone: e.target.value }))}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
									/>
								</div>
								
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
									<select
										required
										value={newStaff.role}
										onChange={(e) => setNewStaff(prev => ({ ...prev, role: e.target.value as StaffRole }))}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
									>
										{roles.map(role => (
											<option key={role.role} value={role.role}>{role.name}</option>
										))}
									</select>
								</div>
								
								<div className="flex justify-end gap-4 pt-4">
									<button
										type="button"
										onClick={() => setShowAddStaff(false)}
										className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
									>
										Add Staff Member
									</button>
								</div>
							</form>
						</div>
					</div>
				)}

				{/* Edit Staff Modal */}
				{showEditStaff && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">Edit Staff Member</h2>
								<button 
									onClick={() => setShowEditStaff(false)}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<form onSubmit={updateStaff} className="space-y-4">
								<div className="grid grid-cols-2 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
										<input
											type="text"
											required
											value={editStaff.firstName}
											onChange={(e) => setEditStaff(prev => ({ ...prev, firstName: e.target.value }))}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
										<input
											type="text"
											required
											value={editStaff.lastName}
											onChange={(e) => setEditStaff(prev => ({ ...prev, lastName: e.target.value }))}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
										/>
									</div>
								</div>
								
								<div className="grid grid-cols-2 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
										<input
											type="email"
											required
											value={editStaff.email}
											onChange={(e) => setEditStaff(prev => ({ ...prev, email: e.target.value }))}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
										<input
											type="tel"
											required
											value={editStaff.phone}
											onChange={(e) => setEditStaff(prev => ({ ...prev, phone: e.target.value }))}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
										/>
									</div>
								</div>
								
								<div className="grid grid-cols-2 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
										<select
											required
											value={editStaff.role}
											onChange={(e) => {
												const newRole = e.target.value as StaffRole;
												const rolePermissions = roles.find(r => r.role === newRole);
												setEditStaff(prev => ({ 
													...prev, 
													role: newRole,
													canManageProducts: rolePermissions?.canManageProducts || false,
													canManageOrders: rolePermissions?.canManageOrders || false,
													canManageCustomers: rolePermissions?.canManageCustomers || false,
													canManageStaff: rolePermissions?.canManageStaff || false,
													canViewReports: rolePermissions?.canViewReports || false,
													canManageSettings: rolePermissions?.canManageSettings || false,
												}));
											}}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
										>
											{roles.map(role => (
												<option key={role.role} value={role.role}>{role.name}</option>
											))}
										</select>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
										<select
											required
											value={editStaff.status}
											onChange={(e) => setEditStaff(prev => ({ ...prev, status: e.target.value as 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' }))}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
										>
											<option value="ACTIVE">Active</option>
											<option value="INACTIVE">Inactive</option>
											<option value="SUSPENDED">Suspended</option>
										</select>
									</div>
								</div>
								
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">Permissions</label>
									<div className="grid grid-cols-2 gap-2">
										<div className="flex items-center">
											<input
												type="checkbox"
												checked={editStaff.canManageProducts}
												onChange={(e) => setEditStaff(prev => ({ ...prev, canManageProducts: e.target.checked }))}
												className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
											/>
											<label className="ml-2 text-sm text-gray-700">Manage Products</label>
										</div>
										<div className="flex items-center">
											<input
												type="checkbox"
												checked={editStaff.canManageOrders}
												onChange={(e) => setEditStaff(prev => ({ ...prev, canManageOrders: e.target.checked }))}
												className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
											/>
											<label className="ml-2 text-sm text-gray-700">Manage Orders</label>
										</div>
										<div className="flex items-center">
											<input
												type="checkbox"
												checked={editStaff.canManageCustomers}
												onChange={(e) => setEditStaff(prev => ({ ...prev, canManageCustomers: e.target.checked }))}
												className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
											/>
											<label className="ml-2 text-sm text-gray-700">Manage Customers</label>
										</div>
										<div className="flex items-center">
											<input
												type="checkbox"
												checked={editStaff.canManageStaff}
												onChange={(e) => setEditStaff(prev => ({ ...prev, canManageStaff: e.target.checked }))}
												className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
											/>
											<label className="ml-2 text-sm text-gray-700">Manage Staff</label>
										</div>
										<div className="flex items-center">
											<input
												type="checkbox"
												checked={editStaff.canViewReports}
												onChange={(e) => setEditStaff(prev => ({ ...prev, canViewReports: e.target.checked }))}
												className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
											/>
											<label className="ml-2 text-sm text-gray-700">View Reports</label>
										</div>
										<div className="flex items-center">
											<input
												type="checkbox"
												checked={editStaff.canManageSettings}
												onChange={(e) => setEditStaff(prev => ({ ...prev, canManageSettings: e.target.checked }))}
												className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
											/>
											<label className="ml-2 text-sm text-gray-700">Manage Settings</label>
										</div>
									</div>
									<p className="text-xs text-gray-500 mt-2">
										Customize permissions or use role defaults
									</p>
								</div>
								
								<div className="flex justify-end gap-4 pt-4">
									<button
										type="button"
										onClick={() => setShowEditStaff(false)}
										className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
									>
										Update Staff Member
									</button>
								</div>
							</form>
						</div>
					</div>
				)}

				{/* Role Manager Modal */}
				{showRoleManager && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-6">
								<h2 className="text-2xl font-semibold">Role Manager</h2>
								<button 
									onClick={() => setShowRoleManager(false)}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>

							<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
								{roles.map((role) => (
									<div key={role.role} className="border border-gray-200 rounded-lg p-4">
										<div className="flex items-center justify-between mb-3">
											<h3 className="text-lg font-semibold text-gray-900">{role.name}</h3>
											{role.isDefault && (
												<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
													Default
												</span>
											)}
										</div>
										<p className="text-sm text-gray-600 mb-3">{role.description}</p>
										
										<div className="mb-3">
											<h4 className="text-sm font-medium text-gray-700 mb-2">Permissions:</h4>
											<div className="grid grid-cols-1 gap-1">
												{role.canManageProducts && (
													<div className="flex items-center">
														<div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
														<span className="text-xs text-gray-600">Manage Products</span>
													</div>
												)}
												{role.canManageOrders && (
													<div className="flex items-center">
														<div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
														<span className="text-xs text-gray-600">Manage Orders</span>
													</div>
												)}
												{role.canManageCustomers && (
													<div className="flex items-center">
														<div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
														<span className="text-xs text-gray-600">Manage Customers</span>
													</div>
												)}
												{role.canManageStaff && (
													<div className="flex items-center">
														<div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
														<span className="text-xs text-gray-600">Manage Staff</span>
													</div>
												)}
												{role.canViewReports && (
													<div className="flex items-center">
														<div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
														<span className="text-xs text-gray-600">View Reports</span>
													</div>
												)}
												{role.canManageSettings && (
													<div className="flex items-center">
														<div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
														<span className="text-xs text-gray-600">Manage Settings</span>
													</div>
												)}
											</div>
										</div>
										
										{/* Action Buttons */}
										<div className="flex gap-2 mt-4 pt-3 border-t border-gray-200">
											<button
												onClick={() => {
													setShowRoleManager(false);
													openEditRole(role);
												}}
												className="flex-1 px-3 py-1.5 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 text-sm font-medium"
											>
												Edit
											</button>
											{!role.isDefault && (
												<button
													onClick={() => deleteRole(role)}
													className="flex-1 px-3 py-1.5 bg-red-50 text-red-600 rounded hover:bg-red-100 text-sm font-medium"
												>
													Delete
												</button>
											)}
										</div>
									</div>
								))}
							</div>

							<div className="flex justify-between items-center pt-6 border-t border-gray-200">
								<button
									onClick={() => {
										setShowRoleManager(false);
										setShowCreateRole(true);
									}}
									className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
								>
									+ Create Custom Role
								</button>
								<button
									onClick={() => setShowRoleManager(false)}
									className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
								>
									Close
								</button>
							</div>
						</div>
					</div>
				)}

				{/* Create Role Modal */}
				{showCreateRole && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-6">
								<h2 className="text-2xl font-semibold">Create Custom Role</h2>
								<button 
									onClick={() => setShowCreateRole(false)}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>

							<form onSubmit={createRole}>
								<div className="space-y-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">
											Role Code * (e.g., SUPERVISOR, ACCOUNTANT)
										</label>
										<input
											type="text"
											required
											value={newRole.roleCode}
											onChange={(e) => setNewRole({ ...newRole, roleCode: e.target.value.toUpperCase() })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md"
											placeholder="SUPERVISOR"
										/>
										<p className="text-xs text-gray-500 mt-1">Unique identifier for this role (uppercase, no spaces)</p>
									</div>

									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">
											Role Name *
										</label>
										<input
											type="text"
											required
											value={newRole.name}
											onChange={(e) => setNewRole({ ...newRole, name: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md"
											placeholder="Supervisor"
										/>
									</div>

									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">
											Description
										</label>
										<textarea
											value={newRole.description}
											onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md"
											rows={3}
											placeholder="Describe the responsibilities of this role"
										/>
									</div>

									<div>
										<h3 className="text-sm font-medium text-gray-700 mb-3">Permissions</h3>
										<div className="space-y-2">
											<label className="flex items-center">
												<input
													type="checkbox"
													checked={newRole.canManageProducts}
													onChange={(e) => setNewRole({ ...newRole, canManageProducts: e.target.checked })}
													className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 mr-2"
												/>
												<span className="text-sm text-gray-700">Manage Products</span>
											</label>
											<label className="flex items-center">
												<input
													type="checkbox"
													checked={newRole.canManageOrders}
													onChange={(e) => setNewRole({ ...newRole, canManageOrders: e.target.checked })}
													className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 mr-2"
												/>
												<span className="text-sm text-gray-700">Manage Orders</span>
											</label>
											<label className="flex items-center">
												<input
													type="checkbox"
													checked={newRole.canManageCustomers}
													onChange={(e) => setNewRole({ ...newRole, canManageCustomers: e.target.checked })}
													className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 mr-2"
												/>
												<span className="text-sm text-gray-700">Manage Customers</span>
											</label>
											<label className="flex items-center">
												<input
													type="checkbox"
													checked={newRole.canManageStaff}
													onChange={(e) => setNewRole({ ...newRole, canManageStaff: e.target.checked })}
													className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 mr-2"
												/>
												<span className="text-sm text-gray-700">Manage Staff</span>
											</label>
											<label className="flex items-center">
												<input
													type="checkbox"
													checked={newRole.canViewReports}
													onChange={(e) => setNewRole({ ...newRole, canViewReports: e.target.checked })}
													className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 mr-2"
												/>
												<span className="text-sm text-gray-700">View Reports</span>
											</label>
											<label className="flex items-center">
												<input
													type="checkbox"
													checked={newRole.canManageSettings}
													onChange={(e) => setNewRole({ ...newRole, canManageSettings: e.target.checked })}
													className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 mr-2"
												/>
												<span className="text-sm text-gray-700">Manage Settings</span>
											</label>
										</div>
									</div>
								</div>

								<div className="flex gap-3 mt-6">
									<button
										type="button"
										onClick={() => setShowCreateRole(false)}
										className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
									>
										Create Role
									</button>
								</div>
							</form>
						</div>
					</div>
				)}

				{/* Edit Role Modal */}
				{showEditRole && selectedRole && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-6">
								<h2 className="text-2xl font-semibold">Edit Role: {selectedRole.name}</h2>
								<button 
									onClick={() => {
										setShowEditRole(false);
										setSelectedRole(null);
									}}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>

							<form onSubmit={updateRole}>
								<div className="space-y-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">
											Role Code
										</label>
										<input
											type="text"
											value={selectedRole.role}
											disabled
											className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600"
										/>
										<p className="text-xs text-gray-500 mt-1">Role code cannot be changed</p>
									</div>

									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">
											Role Name *
										</label>
										<input
											type="text"
											required
											value={editRoleData.name}
											onChange={(e) => setEditRoleData({ ...editRoleData, name: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md"
										/>
									</div>

									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">
											Description
										</label>
										<textarea
											value={editRoleData.description}
											onChange={(e) => setEditRoleData({ ...editRoleData, description: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md"
											rows={3}
										/>
									</div>

									<div>
										<h3 className="text-sm font-medium text-gray-700 mb-3">Permissions</h3>
										<div className="space-y-2">
											<label className="flex items-center">
												<input
													type="checkbox"
													checked={editRoleData.canManageProducts}
													onChange={(e) => setEditRoleData({ ...editRoleData, canManageProducts: e.target.checked })}
													className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 mr-2"
												/>
												<span className="text-sm text-gray-700">Manage Products</span>
											</label>
											<label className="flex items-center">
												<input
													type="checkbox"
													checked={editRoleData.canManageOrders}
													onChange={(e) => setEditRoleData({ ...editRoleData, canManageOrders: e.target.checked })}
													className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 mr-2"
												/>
												<span className="text-sm text-gray-700">Manage Orders</span>
											</label>
											<label className="flex items-center">
												<input
													type="checkbox"
													checked={editRoleData.canManageCustomers}
													onChange={(e) => setEditRoleData({ ...editRoleData, canManageCustomers: e.target.checked })}
													className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 mr-2"
												/>
												<span className="text-sm text-gray-700">Manage Customers</span>
											</label>
											<label className="flex items-center">
												<input
													type="checkbox"
													checked={editRoleData.canManageStaff}
													onChange={(e) => setEditRoleData({ ...editRoleData, canManageStaff: e.target.checked })}
													className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 mr-2"
												/>
												<span className="text-sm text-gray-700">Manage Staff</span>
											</label>
											<label className="flex items-center">
												<input
													type="checkbox"
													checked={editRoleData.canViewReports}
													onChange={(e) => setEditRoleData({ ...editRoleData, canViewReports: e.target.checked })}
													className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 mr-2"
												/>
												<span className="text-sm text-gray-700">View Reports</span>
											</label>
											<label className="flex items-center">
												<input
													type="checkbox"
													checked={editRoleData.canManageSettings}
													onChange={(e) => setEditRoleData({ ...editRoleData, canManageSettings: e.target.checked })}
													className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 mr-2"
												/>
												<span className="text-sm text-gray-700">Manage Settings</span>
											</label>
										</div>
									</div>

									{selectedRole.isDefault && (
										<div className="bg-blue-50 border border-blue-200 rounded-md p-3">
											<p className="text-sm text-blue-800">
												⚠️ This is a default role. Changes will affect all staff members with this role.
											</p>
										</div>
									)}
								</div>

								<div className="flex gap-3 mt-6">
									<button
										type="button"
										onClick={() => {
											setShowEditRole(false);
											setSelectedRole(null);
										}}
										className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
									>
										Update Role
									</button>
								</div>
							</form>
						</div>
					</div>
				)}
		</ProtectedRoute>
	);
}
