import { useState } from 'react';
import { useRouter } from 'next/router';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';
import api, { getCurrentBusinessId } from '@/lib/api';

export default function NewCategoryPage() {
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
			name: form.get('name'),
			description: form.get('description') || undefined,
			imageUrl: form.get('imageUrl') || undefined,
			sortOrder: Number(form.get('sortOrder') || 0),
			isActive: form.get('isActive') === 'on',
		};
		setLoading(true);
		setError('');
		try {
			await api.post('/api/category', payload);
			router.replace('/categories');
		} catch (e: any) {
			setError(e?.response?.data || 'Create failed');
		} finally {
			setLoading(false);
		}
	}

	return (
		<ProtectedRoute>
				<h1 className="text-2xl font-semibold mb-4">New Category</h1>
				{error && <div className="text-sm text-red-600 mb-3">{error}</div>}
				<form onSubmit={onSubmit} className="bg-white border rounded-md p-4 max-w-md">
					<label className="block mb-4">
						<span className="text-sm">Name</span>
						<input name="name" required className="mt-1 w-full border rounded px-3 py-2" />
					</label>
					<label className="block mb-4">
						<span className="text-sm">Description</span>
						<textarea name="description" className="mt-1 w-full border rounded px-3 py-2" rows={3} />
					</label>
					<label className="block mb-4">
						<span className="text-sm">Image URL</span>
						<input name="imageUrl" type="text" className="mt-1 w-full border rounded px-3 py-2" />
					</label>
					<label className="block mb-4">
						<span className="text-sm">Sort Order</span>
						<input name="sortOrder" type="number" className="mt-1 w-full border rounded px-3 py-2" defaultValue={0} />
					</label>
					<label className="flex items-center gap-2 mb-4">
						<input name="isActive" type="checkbox" defaultChecked />
						<span className="text-sm">Active</span>
					</label>
					<div className="flex items-center gap-2">
						<button disabled={loading} className="bg-black text-white px-3 py-2 rounded disabled:opacity-50">
							{loading ? 'Saving...' : 'Save'}
						</button>
						<button type="button" onClick={() => router.back()} className="px-3 py-2 border rounded">
							Cancel
						</button>
					</div>
				</form>
		</ProtectedRoute>
	);
}
