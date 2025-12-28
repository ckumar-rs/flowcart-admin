import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessId } from '@/lib/api';

type CustomerDto = {
	customerId: string;
	businessId: string;
	firstName: string;
	lastName: string;
	mobileNumber: string;
	email?: string;
	address?: string;
	city?: string;
	state?: string;
	postalCode?: string;
	country?: string;
	dateOfBirth?: string;
	gender?: string;
	status: string;
	createdAt: string;
	updatedAt: string;
};

export default function EditCustomerPage() {
	const router = useRouter();
	const { id } = router.query;
	const [customer, setCustomer] = useState<CustomerDto | null>(null);
	const [loading, setLoading] = useState(false);
	const [fetching, setFetching] = useState(true);
	const [error, setError] = useState('');

	useEffect(() => {
		if (id) {
			loadCustomer();
		}
	}, [id]);

	async function loadCustomer() {
		const businessId = getCurrentBusinessId();
		if (!businessId) {
			setError('No business context available');
			setFetching(false);
			return;
		}
		
		setFetching(true);
		setError('');
		try {
			const res = await api.get(`/api/customer/${id}?businessId=${businessId}`);
			const data = res.data;
			console.log('Loaded customer:', data);
			setCustomer(data);
		} catch (e: any) {
			console.error('Failed to load customer:', e);
			setError(e?.response?.data || 'Failed to load customer');
		} finally {
			setFetching(false);
		}
	}

	async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const businessId = getCurrentBusinessId();
		if (!businessId || !id) { 
			setError('No business context available. Please log in as a business admin.'); 
			return; 
		}
		const form = new FormData(e.currentTarget);
		const payload = {
			firstName: form.get('firstName'),
			lastName: form.get('lastName'),
			mobileNumber: form.get('mobileNumber'),
			email: form.get('email') || undefined,
			address: form.get('address') || undefined,
			city: form.get('city') || undefined,
			state: form.get('state') || undefined,
			postalCode: form.get('postalCode') || undefined,
			country: form.get('country') || undefined,
			dateOfBirth: form.get('dateOfBirth') || undefined,
			gender: form.get('gender') || undefined,
		};
		
		console.log('Updating customer with payload:', payload);
		
		setLoading(true);
		setError('');
		try {
			await api.put(`/api/customer/${id}`, payload);
			console.log('Customer updated successfully');
			router.push('/customers');
		} catch (e: any) {
			console.error('Update customer error:', e);
			const errorMessage = e?.response?.data?.message || e?.response?.data || e?.message || 'Update failed';
			setError(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
		} finally {
			setLoading(false);
		}
	}

	if (fetching) {
		return (
			<ProtectedRoute>
				<div className="flex items-center justify-center min-h-screen">
					<div className="text-center">
						<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
						<p className="mt-4 text-gray-600">Loading customer...</p>
					</div>
				</div>
			</ProtectedRoute>
		);
	}

	if (!customer) {
		return (
			<ProtectedRoute>
				<div className="p-4 text-red-600">Customer not found</div>
			</ProtectedRoute>
		);
	}

	return (
		<ProtectedRoute>
			<div className="max-w-4xl mx-auto">
				<h1 className="text-3xl font-bold text-gray-900 mb-6">Edit Customer</h1>
				{error && (
					<div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded mb-4">
						<strong className="font-bold">Error: </strong>
						<span className="block sm:inline">{error}</span>
					</div>
				)}
				<form onSubmit={onSubmit} className="bg-white border rounded-lg p-6 shadow-sm">
					<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
						{/* Personal Information */}
						<div className="md:col-span-2">
							<h2 className="text-lg font-semibold text-gray-900 mb-4">Personal Information</h2>
						</div>
						
						<label className="block">
							<span className="text-sm font-medium text-gray-700">First Name *</span>
							<input 
								name="firstName" 
								required 
								defaultValue={customer.firstName}
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">Last Name *</span>
							<input 
								name="lastName" 
								required 
								defaultValue={customer.lastName}
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">Mobile Number *</span>
							<input 
								name="mobileNumber" 
								type="tel" 
								required 
								defaultValue={customer.mobileNumber}
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">Email</span>
							<input 
								name="email" 
								type="email" 
								defaultValue={customer.email || ''}
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">Date of Birth</span>
							<input 
								name="dateOfBirth" 
								type="date" 
								defaultValue={customer.dateOfBirth ? customer.dateOfBirth.split('T')[0] : ''}
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">Gender</span>
							<select 
								name="gender" 
								defaultValue={customer.gender || ''}
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
							>
								<option value="">Select...</option>
								<option value="Male">Male</option>
								<option value="Female">Female</option>
								<option value="Other">Other</option>
							</select>
						</label>

						{/* Address Information */}
						<div className="md:col-span-2 mt-4">
							<h2 className="text-lg font-semibold text-gray-900 mb-4">Address Information</h2>
						</div>

						<label className="block md:col-span-2">
							<span className="text-sm font-medium text-gray-700">Street Address</span>
							<input 
								name="address" 
								defaultValue={customer.address || ''}
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">City</span>
							<input 
								name="city" 
								defaultValue={customer.city || ''}
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">State/Province</span>
							<input 
								name="state" 
								defaultValue={customer.state || ''}
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">Postal Code</span>
							<input 
								name="postalCode" 
								defaultValue={customer.postalCode || ''}
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">Country</span>
							<input 
								name="country" 
								defaultValue={customer.country || ''}
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>
					</div>

					<div className="mt-6 flex items-center gap-3">
						<button 
							type="submit"
							disabled={loading} 
							className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
						>
							{loading ? 'Updating...' : 'Update Customer'}
						</button>
						<button 
							type="button" 
							onClick={() => router.back()} 
							className="px-6 py-2 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
						>
							Cancel
						</button>
					</div>
				</form>
			</div>
		</ProtectedRoute>
	);
}

