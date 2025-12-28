import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';

type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
type TicketType = 'TECHNICAL' | 'BILLING' | 'FEATURE_REQUEST' | 'BUG_REPORT' | 'GENERAL';

type Ticket = {
	ticketId: string;
	businessId: string;
	businessName: string;
	userId: string;
	userName: string;
	userEmail: string;
	subject: string;
	description: string;
	priority: TicketPriority;
	status: TicketStatus;
	type: TicketType;
	assignedTo: string;
	createdAt: string;
	updatedAt: string;
	lastResponseAt: string;
	responseCount: number;
};

type TicketStats = {
	totalTickets: number;
	openTickets: number;
	inProgressTickets: number;
	resolvedTickets: number;
	urgentTickets: number;
	averageResponseTime: number;
};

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

export default function TicketsPage() {
	const [tickets, setTickets] = useState<Ticket[]>([]);
	const [stats, setStats] = useState<TicketStats | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
	const [showResponseForm, setShowResponseForm] = useState(false);
	const [responseText, setResponseText] = useState('');
	const [filter, setFilter] = useState('all'); // all, open, in_progress, resolved
	const [priorityFilter, setPriorityFilter] = useState('all');
	const [typeFilter, setTypeFilter] = useState('all');
	const [supportStaff, setSupportStaff] = useState<SupportStaff[]>([]);
	const [showStaffManager, setShowStaffManager] = useState(false);
	const [showCreateStaff, setShowCreateStaff] = useState(false);
	const [showAssignTicket, setShowAssignTicket] = useState(false);
	const [selectedTicketForAssignment, setSelectedTicketForAssignment] = useState<Ticket | null>(null);
	const [showCreateTicket, setShowCreateTicket] = useState(false);
	const [businesses, setBusinesses] = useState<any[]>([]);

	useEffect(() => {
		loadTickets();
		loadSupportStaff();
		loadBusinesses();
	}, [filter, priorityFilter, typeFilter]);

	const loadSupportStaff = async () => {
		try {
			        const response = await api.get('/api/support/support-staff');
			const apiStaff = response.data;
			
			// Transform API data to match our SupportStaff type
			const transformedStaff: SupportStaff[] = apiStaff.map((staff: any) => ({
				staffId: staff.staffId,
				name: staff.name,
				email: staff.email,
				role: staff.role,
				department: staff.department,
				status: staff.status,
				currentTickets: staff.assignedTickets || 0,
				maxTickets: 10, // Default max tickets
				avgResolutionTime: staff.averageResolutionTime || 0,
				createdAt: staff.createdAt
			}));
			
			setSupportStaff(transformedStaff);
		} catch (error) {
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
		}
	};

	const loadBusinesses = async () => {
		try {
			const response = await api.get('/api/platform-owner/businesses');
			setBusinesses(response.data);
		} catch (error) {
			console.error('Error loading businesses:', error);
		}
	};

	const loadTickets = async () => {
		try {
			setLoading(true);
			setError('');

			// Real API call to get support tickets
			const response = await api.get('/api/support/tickets');
			const apiTickets = response.data;
			
			// Transform API data to match our Ticket type
			const transformedTickets: Ticket[] = apiTickets.map((ticket: any) => ({
				ticketId: ticket.ticketId,
				businessId: ticket.businessId,
				businessName: ticket.businessName,
				userId: ticket.customerId || '',
				userName: ticket.customerName || 'Anonymous',
				userEmail: ticket.customerEmail || '',
				subject: ticket.subject,
				description: ticket.description,
				status: ticket.status,
				priority: ticket.priority,
				type: ticket.category,
				assignedTo: ticket.assignedToName || 'Unassigned',
				createdAt: ticket.createdAt,
				updatedAt: ticket.updatedAt,
				lastResponseAt: ticket.lastResponseAt || ticket.createdAt,
				responseCount: ticket.responseCount || 0
			}));

			// Get ticket statistics
			let ticketStats: TicketStats;
			try {
				const statsResponse = await api.get('/api/support/tickets/stats');
				const apiStats = statsResponse.data;
				
				ticketStats = {
					totalTickets: apiStats.totalTickets || 0,
					openTickets: apiStats.openTickets || 0,
					inProgressTickets: apiStats.inProgressTickets || 0,
					resolvedTickets: apiStats.resolvedTickets || 0,
					urgentTickets: apiStats.urgentTickets || 0,
					averageResponseTime: apiStats.averageResponseTime || 0,
				};
			} catch (error: any) {
				console.error('Error loading ticket stats:', error);
				// Fallback to empty stats
				ticketStats = {
					totalTickets: 0,
					openTickets: 0,
					inProgressTickets: 0,
					resolvedTickets: 0,
					urgentTickets: 0,
					averageResponseTime: 0,
				};
			}

			setTickets(transformedTickets);
			setStats(ticketStats);
		} catch (e: any) {
			setError(e?.response?.data?.message || 'Failed to load tickets');
		} finally {
			setLoading(false);
		}
	};

	const updateTicketStatus = async (ticketId: string, newStatus: TicketStatus) => {
		try {
			// Real API call to update ticket status
			await api.patch(`/api/support/tickets/${ticketId}/status`, { 
				status: newStatus 
			});
			
			// Refresh tickets to get updated data
			await loadTickets();
		} catch (e: any) {
			setError(e?.response?.data?.message || 'Failed to update ticket status');
		}
	};

	const assignTicket = async (ticketId: string, assignedTo: string) => {
		try {
			// Real API call to assign ticket
			await api.post(`/api/support/tickets/${ticketId}/assign`, { 
				assignedTo: assignedTo 
			});
			
			// Refresh tickets to get updated data
			await loadTickets();
			
			// Update staff workload
			setSupportStaff(prev => prev.map(staff => 
				staff.staffId === assignedTo 
					? { ...staff, currentTickets: staff.currentTickets + 1 }
					: staff
			));

			setShowAssignTicket(false);
			setSelectedTicketForAssignment(null);
		} catch (e: any) {
			setError(e?.response?.data?.message || 'Failed to assign ticket');
		}
	};

	const getAvailableStaff = (ticketType: TicketType) => {
		return supportStaff.filter(staff => {
			// Check if staff can handle this ticket type
			const canHandleType = 
				(ticketType === 'TECHNICAL' && staff.department === 'TECHNICAL') ||
				(ticketType === 'BILLING' && staff.department === 'BILLING') ||
				(ticketType === 'FEATURE_REQUEST' && staff.department === 'FEATURE_REQUESTS') ||
				(ticketType === 'GENERAL' && staff.department === 'GENERAL') ||
				staff.department === 'GENERAL'; // General staff can handle any type

			// Check if staff has capacity
			const hasCapacity = staff.currentTickets < staff.maxTickets;
			
			// Check if staff is active
			const isActive = staff.status === 'ACTIVE';

			return canHandleType && hasCapacity && isActive;
		});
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

	const createTicket = async (ticketData: {
		businessId: string;
		subject: string;
		description: string;
		category: string;
		priority: string;
	}) => {
		try {
			await api.post('/api/support/tickets', ticketData);
			await loadTickets();
			setShowCreateTicket(false);
		} catch (error: any) {
			setError(error.response?.data?.message || 'Failed to create ticket');
		}
	};

	const createSupportStaff = async (staffData: {
		name: string;
		email: string;
		role: 'SUPPORT_AGENT' | 'SENIOR_AGENT' | 'SUPPORT_MANAGER' | 'TECHNICAL_SPECIALIST';
		department: 'TECHNICAL' | 'BILLING' | 'GENERAL' | 'FEATURE_REQUESTS';
		maxTickets: number;
	}) => {
		try {
			const newStaff: SupportStaff = {
				staffId: `staff_${Date.now()}`,
				name: staffData.name,
				email: staffData.email,
				role: staffData.role,
				department: staffData.department,
				status: 'ACTIVE',
				currentTickets: 0,
				maxTickets: staffData.maxTickets,
				avgResolutionTime: 0,
				createdAt: new Date().toISOString()
			};

			// In production, this would be an API call
			// await api.post('/platform-owner/support-staff', newStaff);
			
			setSupportStaff(prev => [newStaff, ...prev]);
			setShowCreateStaff(false);
		} catch (error: any) {
			setError(error.message || 'Failed to create support staff');
		}
	};

	const addResponse = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!selectedTicket || !responseText.trim()) return;

		try {
			// Real API call to add response
			await api.post(`/api/support/tickets/${selectedTicket.ticketId}/responses`, { 
				response: responseText,
				isInternal: false
			});
			
			// Refresh tickets to get updated data
			await loadTickets();
			
			setShowResponseForm(false);
			setResponseText('');
			setSelectedTicket(null);
		} catch (e: any) {
			setError(e?.response?.data?.message || 'Failed to add response');
		}
	};

	const getFilteredTickets = () => {
		let filtered = tickets;

		// Status filter
		if (filter !== 'all') {
			filtered = filtered.filter(ticket => ticket.status === filter.toUpperCase());
		}

		// Priority filter
		if (priorityFilter !== 'all') {
			filtered = filtered.filter(ticket => ticket.priority === priorityFilter.toUpperCase());
		}

		// Type filter
		if (typeFilter !== 'all') {
			filtered = filtered.filter(ticket => ticket.type === typeFilter.toUpperCase());
		}

		return filtered;
	};

	const getPriorityColor = (priority: TicketPriority) => {
		switch (priority) {
			case 'URGENT': return 'bg-red-100 text-red-800 border-red-200';
			case 'HIGH': return 'bg-orange-100 text-orange-800 border-orange-200';
			case 'MEDIUM': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
			case 'LOW': return 'bg-green-100 text-green-800 border-green-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const getStatusColor = (status: TicketStatus) => {
		switch (status) {
			case 'OPEN': return 'bg-red-100 text-red-800 border-red-200';
			case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800 border-blue-200';
			case 'RESOLVED': return 'bg-green-100 text-green-800 border-green-200';
			case 'CLOSED': return 'bg-gray-100 text-gray-800 border-gray-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const getTypeColor = (type: TicketType) => {
		switch (type) {
			case 'TECHNICAL': return 'bg-purple-100 text-purple-800 border-purple-200';
			case 'BILLING': return 'bg-blue-100 text-blue-800 border-blue-200';
			case 'FEATURE_REQUEST': return 'bg-green-100 text-green-800 border-green-200';
			case 'BUG_REPORT': return 'bg-red-100 text-red-800 border-red-200';
			case 'GENERAL': return 'bg-gray-100 text-gray-800 border-gray-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
		});
	};

	const filteredTickets = getFilteredTickets();

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading tickets...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute>
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Support Tickets</h1>
						<p className="text-gray-600 mt-1">Manage customer support tickets and inquiries</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={() => setShowCreateTicket(true)}
							className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
						>
							➕ Create Ticket
						</button>
						<button 
							onClick={() => setShowStaffManager(true)}
							className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
						>
							👥 Manage Staff
						</button>
						<button 
							onClick={loadTickets}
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
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-gray-900">{stats?.totalTickets}</div>
						<div className="text-sm text-gray-600">Total Tickets</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-red-600">{stats?.openTickets}</div>
						<div className="text-sm text-gray-600">Open</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-blue-600">{stats?.inProgressTickets}</div>
						<div className="text-sm text-gray-600">In Progress</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-green-600">{stats?.resolvedTickets}</div>
						<div className="text-sm text-gray-600">Resolved</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-orange-600">{stats?.urgentTickets}</div>
						<div className="text-sm text-gray-600">Urgent</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-purple-600">{stats?.averageResponseTime}h</div>
						<div className="text-sm text-gray-600">Avg Response</div>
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
							<option value="open">Open</option>
							<option value="in_progress">In Progress</option>
							<option value="resolved">Resolved</option>
							<option value="closed">Closed</option>
						</select>

						<select 
							value={priorityFilter}
							onChange={(e) => setPriorityFilter(e.target.value)}
							className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						>
							<option value="all">All Priorities</option>
							<option value="urgent">Urgent</option>
							<option value="high">High</option>
							<option value="medium">Medium</option>
							<option value="low">Low</option>
						</select>

						<select 
							value={typeFilter}
							onChange={(e) => setTypeFilter(e.target.value)}
							className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						>
							<option value="all">All Types</option>
							<option value="technical">Technical</option>
							<option value="billing">Billing</option>
							<option value="feature_request">Feature Request</option>
							<option value="bug_report">Bug Report</option>
							<option value="general">General</option>
						</select>
					</div>
				</div>

				{/* Tickets Table */}
				<div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
					<div className="overflow-x-auto">
						<table className="w-full">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ticket</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Business</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned To</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Updated</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
								</tr>
							</thead>
							<tbody className="bg-white divide-y divide-gray-200">
								{filteredTickets.map((ticket) => (
									<tr key={ticket.ticketId} className="hover:bg-gray-50">
										<td className="px-6 py-4 whitespace-nowrap">
											<div>
												<div className="text-sm font-medium text-gray-900">{ticket.subject}</div>
												<div className="text-sm text-gray-500">#{ticket.ticketId}</div>
												<div className="text-sm text-gray-500">{ticket.userName}</div>
											</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{ticket.businessName}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getPriorityColor(ticket.priority)}`}>
												{ticket.priority}
											</span>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(ticket.status)}`}>
												{ticket.status.replace('_', ' ')}
											</span>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getTypeColor(ticket.type)}`}>
												{ticket.type.replace('_', ' ')}
											</span>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{ticket.assignedTo.replace('_', ' ')}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{formatDate(ticket.updatedAt)}</div>
											<div className="text-sm text-gray-500">{ticket.responseCount} responses</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="flex items-center gap-2">
												<button
													onClick={() => {
														setSelectedTicket(ticket);
														setShowResponseForm(true);
													}}
													className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
												>
													Respond
												</button>
												<button
													onClick={() => {
														setSelectedTicketForAssignment(ticket);
														setShowAssignTicket(true);
													}}
													className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
												>
													Assign
												</button>
												<select
													value={ticket.status}
													onChange={(e) => updateTicketStatus(ticket.ticketId, e.target.value as TicketStatus)}
													className="px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
												>
													<option value="OPEN">Open</option>
													<option value="IN_PROGRESS">In Progress</option>
													<option value="RESOLVED">Resolved</option>
													<option value="CLOSED">Closed</option>
												</select>
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>

				{filteredTickets.length === 0 && (
					<div className="text-center py-12">
						<div className="text-6xl mb-4">📋</div>
						<h3 className="text-xl font-semibold text-gray-900 mb-2">No tickets found</h3>
						<p className="text-gray-600">No tickets match the current filters</p>
					</div>
				)}

				{/* Response Form Modal */}
				{showResponseForm && selectedTicket && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">Respond to Ticket #{selectedTicket.ticketId}</h2>
								<button 
									onClick={() => {
										setShowResponseForm(false);
										setSelectedTicket(null);
										setResponseText('');
									}}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<div className="mb-4 p-4 bg-gray-50 rounded-lg">
								<h3 className="font-medium text-gray-900 mb-2">{selectedTicket.subject}</h3>
								<p className="text-sm text-gray-600 mb-2">
									<strong>From:</strong> {selectedTicket.userName} ({selectedTicket.userEmail})
								</p>
								<p className="text-sm text-gray-600 mb-2">
									<strong>Business:</strong> {selectedTicket.businessName}
								</p>
								<p className="text-sm text-gray-600">
									<strong>Description:</strong> {selectedTicket.description}
								</p>
							</div>
							
							<form onSubmit={addResponse} className="space-y-4">
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">Response</label>
									<textarea
										required
										value={responseText}
										onChange={(e) => setResponseText(e.target.value)}
										rows={6}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
										placeholder="Enter your response..."
									/>
								</div>
								
								<div className="flex justify-end gap-4 pt-4">
									<button
										type="button"
										onClick={() => {
											setShowResponseForm(false);
											setSelectedTicket(null);
											setResponseText('');
										}}
										className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
									>
										Send Response
									</button>
								</div>
							</form>
						</div>
					</div>
				)}

				{/* Staff Manager Modal */}
				{showStaffManager && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-6xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">👥 Platform Support Staff</h2>
								<div className="flex items-center gap-2">
									<button 
										onClick={() => setShowCreateStaff(true)}
										className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
									>
										➕ Add Staff
									</button>
									<button 
										onClick={() => setShowStaffManager(false)}
										className="text-gray-500 hover:text-gray-700"
									>
										✕
									</button>
								</div>
							</div>
							
							<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
								{supportStaff.map(staff => (
									<div key={staff.staffId} className="border border-gray-200 rounded-lg p-4">
										<div className="flex items-center justify-between mb-3">
											<div>
												<h3 className="font-semibold text-gray-900">{staff.name}</h3>
												<p className="text-sm text-gray-600">{staff.email}</p>
											</div>
											<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStaffStatusColor(staff.status)}`}>
												{staff.status}
											</span>
										</div>
										
										<div className="space-y-2 mb-3">
											<div className="flex items-center justify-between">
												<span className="text-sm text-gray-600">Role:</span>
												<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getRoleColor(staff.role)}`}>
													{staff.role.replace('_', ' ')}
												</span>
											</div>
											<div className="flex items-center justify-between">
												<span className="text-sm text-gray-600">Department:</span>
												<span className="text-sm font-medium text-gray-900">{staff.department}</span>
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
								))}
							</div>
							
							<div className="mt-6 flex justify-end">
								<button
									onClick={() => setShowStaffManager(false)}
									className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
								>
									Close
								</button>
							</div>
						</div>
					</div>
				)}

				{/* Assign Ticket Modal */}
				{showAssignTicket && selectedTicketForAssignment && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">🎯 Assign Ticket to Support Staff</h2>
								<button 
									onClick={() => {
										setShowAssignTicket(false);
										setSelectedTicketForAssignment(null);
									}}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<div className="mb-4 p-4 bg-gray-50 rounded-lg">
								<h3 className="font-medium text-gray-900 mb-2">{selectedTicketForAssignment.subject}</h3>
								<p className="text-sm text-gray-600 mb-2">
									<strong>Business:</strong> {selectedTicketForAssignment.businessName}
								</p>
								<p className="text-sm text-gray-600 mb-2">
									<strong>Type:</strong> {selectedTicketForAssignment.type.replace('_', ' ')}
								</p>
								<p className="text-sm text-gray-600 mb-2">
									<strong>Priority:</strong> {selectedTicketForAssignment.priority}
								</p>
								<p className="text-sm text-gray-600">
									<strong>Description:</strong> {selectedTicketForAssignment.description}
								</p>
							</div>
							
							<form onSubmit={(e) => {
								e.preventDefault();
								const formData = new FormData(e.currentTarget);
								assignTicket(
									selectedTicketForAssignment.ticketId,
									formData.get('staffId') as string
								);
							}} className="space-y-4">
								
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Select Support Staff *
									</label>
									<select 
										name="staffId" 
										required 
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
									>
										<option value="">Choose a staff member...</option>
										{getAvailableStaff(selectedTicketForAssignment.type).map(staff => (
											<option key={staff.staffId} value={staff.staffId}>
												{staff.name} ({staff.role.replace('_', ' ')}) - {staff.currentTickets}/{staff.maxTickets} tickets
											</option>
										))}
									</select>
								</div>

								<div className="bg-blue-50 p-3 rounded-md">
									<p className="text-sm text-blue-800">
										<strong>Note:</strong> Only staff members with available capacity and matching department are shown.
									</p>
								</div>

								<div className="flex justify-end space-x-3 pt-4">
									<button
										type="button"
										onClick={() => {
											setShowAssignTicket(false);
											setSelectedTicketForAssignment(null);
										}}
										className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
									>
										✅ Assign Ticket
									</button>
								</div>
							</form>
						</div>
					</div>
				)}

				{/* Create Ticket Modal */}
				{showCreateTicket && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">➕ Create New Support Ticket</h2>
								<button 
									onClick={() => setShowCreateTicket(false)}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<form onSubmit={(e) => {
								e.preventDefault();
								const formData = new FormData(e.currentTarget);
								createTicket({
									businessId: formData.get('businessId') as string,
									subject: formData.get('subject') as string,
									description: formData.get('description') as string,
									category: formData.get('category') as string,
									priority: formData.get('priority') as string
								});
							}} className="space-y-4">
								
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Business *
									</label>
									<select 
										name="businessId" 
										required 
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
									>
										<option value="">Select business...</option>
										{businesses.map(business => (
											<option key={business.businessId} value={business.businessId}>
												{business.businessName}
											</option>
										))}
									</select>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Subject *
									</label>
									<input
										type="text"
										name="subject"
										required
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
										placeholder="Enter ticket subject"
									/>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Description *
									</label>
									<textarea
										name="description"
										required
										rows={4}
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
										placeholder="Enter detailed description of the issue"
									/>
								</div>

								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-2">
											Category *
										</label>
										<select 
											name="category" 
											required 
											className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
										>
											<option value="">Select category...</option>
											<option value="TECHNICAL">Technical</option>
											<option value="BILLING">Billing</option>
											<option value="FEATURE_REQUEST">Feature Request</option>
											<option value="BUG_REPORT">Bug Report</option>
											<option value="GENERAL">General</option>
										</select>
									</div>
									
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-2">
											Priority *
										</label>
										<select 
											name="priority" 
											required 
											className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
										>
											<option value="">Select priority...</option>
											<option value="LOW">Low</option>
											<option value="NORMAL">Normal</option>
											<option value="HIGH">High</option>
											<option value="URGENT">Urgent</option>
										</select>
									</div>
								</div>

								<div className="flex justify-end space-x-3 pt-4">
									<button
										type="button"
										onClick={() => setShowCreateTicket(false)}
										className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
									>
										✅ Create Ticket
									</button>
								</div>
							</form>
						</div>
					</div>
				)}

				{/* Create Support Staff Modal */}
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


