import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';
import api, { getCurrentBusinessId } from '@/lib/api';
import type { CategoryDto, ProductDto } from '@/lib/types';

export default function EditProductPage() {
    const router = useRouter();
    const { id } = router.query as { id?: string };
    const [categories, setCategories] = useState<CategoryDto[]>([]);
    const [product, setProduct] = useState<ProductDto | null>(null);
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
                // Load categories
                const catRes = await api.get(`/api/category/business/${businessId}/active`);
                setCategories(catRes.data as CategoryDto[]);

                // Load product details
                if (id) {
                    const prodRes = await api.get(`/api/product/${id}?businessId=${businessId}`);
                    const productData = prodRes.data as ProductDto;
                    setProduct(productData);
                    setTrackInventory(productData.trackInventory);
                    setIsAvailable(productData.isAvailable);
                    setIsFeatured(productData.isFeatured);
                }
            } catch (e: any) {
                setError(e?.response?.data || 'Failed to load data');
            }
        })();
    }, [id]);

    async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const businessId = getCurrentBusinessId();
        if (!businessId || !id) { 
            setError('No business context available. Please log in as a business admin.'); 
            return; 
        }
        const form = new FormData(e.currentTarget);
        const payload = {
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
        setLoading(true);
        setError('');
        try {
            await api.put(`/api/product/${id}`, payload);
            router.replace('/products');
        } catch (e: any) {
            setError(e?.response?.data || 'Update failed');
        } finally {
            setLoading(false);
        }
    }

    return (
        <ProtectedRoute>
                <h1 className="text-2xl font-semibold mb-4">Edit Product</h1>
                {error && <div className="text-sm text-red-600 mb-3">{error}</div>}
                {!product ? (
                    <div className="p-4">Loading...</div>
                ) : (
                    <form onSubmit={onSubmit} className="bg-white border rounded-md p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <label className="block">
                            <span className="text-sm">Category</span>
                            <select name="categoryId" defaultValue={product.categoryId} className="mt-1 w-full border rounded px-3 py-2">
                                {categories.map(c => <option key={c.categoryId} value={c.categoryId}>{c.name}</option>)}
                            </select>
                        </label>
                        <label className="block">
                            <span className="text-sm">Name</span>
                            <input name="name" defaultValue={product.name} required className="mt-1 w-full border rounded px-3 py-2" />
                        </label>
                        <label className="block">
                            <span className="text-sm">Price</span>
                            <input name="price" type="number" step="0.01" defaultValue={product.price} required className="mt-1 w-full border rounded px-3 py-2" />
                        </label>
                        <label className="block">
                            <span className="text-sm">Compare Price</span>
                            <input name="comparePrice" type="number" step="0.01" defaultValue={product.comparePrice || ''} className="mt-1 w-full border rounded px-3 py-2" />
                        </label>
                        <label className="block">
                            <span className="text-sm">Cost Price</span>
                            <input name="costPrice" type="number" step="0.01" defaultValue={product.costPrice || ''} className="mt-1 w-full border rounded px-3 py-2" />
                        </label>
                        <label className="block">
                            <span className="text-sm">SKU</span>
                            <input name="sku" defaultValue={product.sku || ''} className="mt-1 w-full border rounded px-3 py-2" />
                        </label>
                        <label className="block">
                            <span className="text-sm">Barcode</span>
                            <input name="barcode" defaultValue={product.barcode || ''} className="mt-1 w-full border rounded px-3 py-2" />
                        </label>
                        <label className="block">
                            <span className="text-sm">Image URL</span>
                            <input name="imageUrl" defaultValue={product.imageUrl || ''} className="mt-1 w-full border rounded px-3 py-2" />
                        </label>
                        <label className="block md:col-span-2">
                            <span className="text-sm">Description</span>
                            <textarea name="description" defaultValue={product.description || ''} className="mt-1 w-full border rounded px-3 py-2" rows={3} />
                        </label>
                        <label className="block">
                            <span className="text-sm">Stock Level</span>
                            <input name="stockLevel" type="number" className="mt-1 w-full border rounded px-3 py-2" defaultValue={product.stockLevel} />
                        </label>
                        <label className="block">
                            <span className="text-sm">Reorder Threshold</span>
                            <input name="reorderThreshold" type="number" className="mt-1 w-full border rounded px-3 py-2" defaultValue={product.reorderThreshold} />
                        </label>
                        <label className="block">
                            <span className="text-sm">Preparation Time (minutes)</span>
                            <input name="preparationTime" type="number" className="mt-1 w-full border rounded px-3 py-2" defaultValue={product.preparationTime} />
                        </label>
                        <label className="block md:col-span-2">
                            <span className="text-sm">Allergens</span>
                            <input name="allergens" defaultValue={product.allergens || ''} className="mt-1 w-full border rounded px-3 py-2" />
                        </label>
                        <label className="block md:col-span-2">
                            <span className="text-sm">Nutritional Info</span>
                            <textarea name="nutritionalInfo" defaultValue={product.nutritionalInfo || ''} className="mt-1 w-full border rounded px-3 py-2" rows={2} />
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
                )}
        </ProtectedRoute>
    );
}


