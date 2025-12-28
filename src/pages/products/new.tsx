import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';
import api, { getCurrentBusinessId } from '@/lib/api';
import type { CategoryDto } from '@/lib/types';

export default function NewProductPage() {
	const router = useRouter();
	const [categories, setCategories] = useState<CategoryDto[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');
	const [trackInventory, setTrackInventory] = useState(true);
	const [isAvailable, setIsAvailable] = useState(true);
	const [isFeatured, setIsFeatured] = useState(false);

	useEffect(() => {
		(async () => {
			const businessId = getCurrentBusinessId();
			if (!businessId) { 
				setError('No business context available. Please log in as a business admin.'); 
				return; 
			}
			try {
				const res = await api.get(`/api/category/business/${businessId}/active`);
				setCategories(res.data as CategoryDto[]);
			} catch (e: any) {
				setError(e?.response?.data || 'Failed to load categories');
			}
		})();
	}, []);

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
			categoryId: form.get('categoryId'),
			name: form.get('name'),
			description: form.get('description') || undefined,
			price: Number(form.get('price')),
			comparePrice: form.get('comparePrice') ? Number(form.get('comparePrice')) : undefined,
			costPrice: form.get('costPrice') ? Number(form.get('costPrice')) : undefined,
			sku: form.get('sku') || undefined,
			barcode: form.get('barcode') || undefined,
			stockLevel: Number(form.get('stockLevel') || 0),
			reorderThreshold: Number(form.get('reorderThreshold') || 5),
			trackInventory: trackInventory,
			isAvailable: isAvailable,
			isFeatured: isFeatured,
			imageUrl: form.get('imageUrl') || undefined,
			additionalImages: form.get('additionalImages') || undefined,
			preparationTime: Number(form.get('preparationTime') || 15),
			allergens: form.get('allergens') || undefined,
			nutritionalInfo: form.get('nutritionalInfo') || undefined,
			customFields: form.get('customFields') || undefined,
		};
		
		console.log('Creating product with payload:', payload);
		
		setLoading(true);
		setError('');
		try {
			const response = await api.post('/api/product', payload);
			console.log('Product created successfully:', response.data);
			// Navigate back to products list - this will trigger a remount and reload
			router.push('/products');
		} catch (e: any) {
			console.error('Create product error:', e);
			const errorMessage = e?.response?.data?.message || e?.response?.data || e?.message || 'Create failed';
			setError(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
		} finally {
			setLoading(false);
		}
	}

	return (
		<ProtectedRoute>
				<h1 className="text-2xl font-semibold mb-4">New Product</h1>
				{error && (
					<div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded mb-4">
						<strong className="font-bold">Error: </strong>
						<span className="block sm:inline">{error}</span>
					</div>
				)}
				<form onSubmit={onSubmit} className="bg-white border rounded-md p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
					<label className="block">
						<span className="text-sm font-medium">Category *</span>
						<select name="categoryId" required className="mt-1 w-full border rounded px-3 py-2">
							<option value="">Select a category</option>
							{categories.map(c => <option key={c.categoryId} value={c.categoryId}>{c.name}</option>)}
						</select>
					</label>
					<label className="block">
						<span className="text-sm font-medium">Name *</span>
						<input name="name" required className="mt-1 w-full border rounded px-3 py-2" />
					</label>
					<label className="block">
						<span className="text-sm font-medium">Price *</span>
						<input name="price" type="number" step="0.01" required className="mt-1 w-full border rounded px-3 py-2" />
					</label>
					<label className="block">
						<span className="text-sm">Compare Price</span>
						<input name="comparePrice" type="number" step="0.01" className="mt-1 w-full border rounded px-3 py-2" />
					</label>
					<label className="block">
						<span className="text-sm">Cost Price</span>
						<input name="costPrice" type="number" step="0.01" className="mt-1 w-full border rounded px-3 py-2" />
					</label>
					<label className="block">
						<span className="text-sm">SKU</span>
						<input name="sku" className="mt-1 w-full border rounded px-3 py-2" />
					</label>
					<label className="block">
						<span className="text-sm">Barcode</span>
						<input name="barcode" className="mt-1 w-full border rounded px-3 py-2" />
					</label>
					<label className="block">
						<span className="text-sm">Image URL</span>
						<input name="imageUrl" className="mt-1 w-full border rounded px-3 py-2" />
					</label>
					<label className="block md:col-span-2">
						<span className="text-sm">Description</span>
						<textarea name="description" className="mt-1 w-full border rounded px-3 py-2" rows={3} />
					</label>
					<label className="block">
						<span className="text-sm">Initial Stock</span>
						<input name="stockLevel" type="number" className="mt-1 w-full border rounded px-3 py-2" defaultValue={0} />
					</label>
					<label className="block">
						<span className="text-sm">Reorder Threshold</span>
						<input name="reorderThreshold" type="number" className="mt-1 w-full border rounded px-3 py-2" defaultValue={5} />
					</label>
					<label className="block">
						<span className="text-sm">Preparation Time (minutes)</span>
						<input name="preparationTime" type="number" className="mt-1 w-full border rounded px-3 py-2" defaultValue={15} />
					</label>
					<label className="block md:col-span-2">
						<span className="text-sm">Allergens</span>
						<input name="allergens" className="mt-1 w-full border rounded px-3 py-2" placeholder="e.g., Nuts, Dairy, Gluten" />
					</label>
					<label className="block md:col-span-2">
						<span className="text-sm">Nutritional Info</span>
						<textarea name="nutritionalInfo" className="mt-1 w-full border rounded px-3 py-2" rows={2} placeholder="e.g., Calories: 250, Protein: 10g" />
					</label>
					<label className="flex items-center gap-2">
						<input name="trackInventory" type="checkbox" checked={trackInventory} onChange={(e) => setTrackInventory(e.target.checked)} />
						<span className="text-sm">Track Inventory</span>
					</label>
					<label className="flex items-center gap-2">
						<input name="isAvailable" type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} />
						<span className="text-sm">Available</span>
					</label>
					<label className="flex items-center gap-2">
						<input name="isFeatured" type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
						<span className="text-sm">Featured</span>
					</label>
					<div className="md:col-span-2 flex items-center gap-2">
						<button disabled={loading} className="bg-black text-white px-3 py-2 rounded disabled:opacity-50">{loading ? 'Saving...' : 'Save'}</button>
						<button type="button" onClick={() => router.back()} className="px-3 py-2 border rounded">Cancel</button>
					</div>
				</form>
		</ProtectedRoute>
	);
}
