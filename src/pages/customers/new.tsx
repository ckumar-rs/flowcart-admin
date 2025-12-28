import { useState } from 'react';
import { useRouter } from 'next/router';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessId } from '@/lib/api';

export default function NewCustomerPage() {
	const router = useRouter();
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const businessId = getCurrentBusinessId();
		if (!businessId) { 
			setError('No business context available. Please log in as a business admin.'); 
			return; 
		}
		const form = new FormData(e.currentTarget);
		const payload = {
			businessId: businessId,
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
		
		console.log('Creating customer with payload:', payload);
		
		setLoading(true);
		setError('');
		try {
			const response = await api.post('/api/customer', payload);
			console.log('Customer created successfully:', response.data);
			router.push('/customers');
		} catch (e: any) {
			console.error('Create customer error:', e);
			const errorMessage = e?.response?.data?.message || e?.response?.data || e?.message || 'Create failed';
			setError(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
		} finally {
			setLoading(false);
		}
	}

	return (
		<ProtectedRoute>
			<div className="max-w-4xl mx-auto">
				<h1 className="text-3xl font-bold text-gray-900 mb-6">New Customer</h1>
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
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">Last Name *</span>
							<input 
								name="lastName" 
								required 
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">Mobile Number *</span>
							<input 
								name="mobileNumber" 
								type="tel" 
								required 
								placeholder="+1234567890"
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">Email</span>
							<input 
								name="email" 
								type="email" 
								placeholder="customer@example.com"
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">Date of Birth</span>
							<input 
								name="dateOfBirth" 
								type="date" 
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">Gender</span>
							<select 
								name="gender" 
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
								placeholder="123 Main St"
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">City</span>
							<input 
								name="city" 
								placeholder="New York"
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">State/Province</span>
							<input 
								name="state" 
								placeholder="NY"
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">Postal Code</span>
							<input 
								name="postalCode" 
								placeholder="10001"
								className="mt-1 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
							/>
						</label>

						<label className="block">
							<span className="text-sm font-medium text-gray-700">Country</span>
							<input 
								name="country" 
								placeholder="USA"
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
							{loading ? 'Creating...' : 'Create Customer'}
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

