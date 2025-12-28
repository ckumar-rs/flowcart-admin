import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';
import api, { getCurrentBusinessId } from '@/lib/api';

export default function EditCategoryPage() {
	const router = useRouter();
	const { id } = router.query;
	const [loading, setLoading] = useState(false);
	const [fetching, setFetching] = useState(true);
	const [error, setError] = useState('');
	const [category, setCategory] = useState<any>(null);
	const [isActive, setIsActive] = useState(true);

	useEffect(() => {
		if (id) {
			loadCategory();
		}
	}, [id]);

	async function loadCategory() {
		const businessId = getCurrentBusinessId();
		if (!businessId) {
			setError('No business context available');
			setFetching(false);
			return;
		}
		
		setFetching(true);
		setError('');
		try {
			const res = await api.get(`/api/category/${id}?businessId=${businessId}`);
			const data = res.data;
			console.log('Loaded category:', data);
			setCategory(data);
			// Set isActive based on either isActive field or status field
			const active = data.isActive ?? (data.status === 'ACTIVE');
			console.log('Setting isActive to:', active);
			setIsActive(active);
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to load category');
		} finally {
			setFetching(false);
		}
	}

	async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const businessId = getCurrentBusinessId();
		if (!businessId) { 
			setError('No business context available. Please log in as a business admin.'); 
			return; 
		}
		const form = new FormData(e.currentTarget);
		const payload = {
			name: form.get('name'),
			description: form.get('description') || undefined,
			imageUrl: form.get('imageUrl') || undefined,
			sortOrder: Number(form.get('sortOrder') || 0),
			isActive: isActive, // Use the controlled state instead of form data
		};
		console.log('Submitting payload:', payload);
		setLoading(true);
		setError('');
		try {
			await api.put(`/api/category/${id}`, payload);
			router.replace('/categories');
		} catch (e: any) {
			setError(e?.response?.data || 'Update failed');
		} finally {
			setLoading(false);
		}
	}

	if (fetching) {
		return (
			<ProtectedRoute>
				<div className="p-4">Loading category...</div>
			</ProtectedRoute>
		);
	}

	if (!category) {
		return (
			<ProtectedRoute>
				<div className="p-4 text-red-600">Category not found</div>
			</ProtectedRoute>
		);
	}

	return (
		<ProtectedRoute>
				<h1 className="text-2xl font-semibold mb-4">Edit Category</h1>
				{error && <div className="text-sm text-red-600 mb-3">{error}</div>}
				<form onSubmit={onSubmit} className="bg-white border rounded-md p-4 max-w-md">
					<label className="block mb-4">
						<span className="text-sm">Name</span>
						<input 
							name="name" 
							required 
							className="mt-1 w-full border rounded px-3 py-2" 
							defaultValue={category.name}
						/>
					</label>
					<label className="block mb-4">
						<span className="text-sm">Description</span>
						<textarea 
							name="description" 
							className="mt-1 w-full border rounded px-3 py-2" 
							rows={3}
							defaultValue={category.description || ''}
						/>
					</label>
					<label className="block mb-4">
						<span className="text-sm">Image URL</span>
						<input 
							name="imageUrl" 
							type="text" 
							className="mt-1 w-full border rounded px-3 py-2" 
							defaultValue={category.imageUrl || ''}
						/>
					</label>
					<label className="block mb-4">
						<span className="text-sm">Sort Order</span>
						<input 
							name="sortOrder" 
							type="number" 
							className="mt-1 w-full border rounded px-3 py-2" 
							defaultValue={category.sortOrder || 0}
						/>
					</label>
					<label className="flex items-center gap-2 mb-4">
						<input 
							name="isActive" 
							type="checkbox" 
							checked={isActive}
							onChange={(e) => setIsActive(e.target.checked)}
						/>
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

