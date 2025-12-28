import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessContext } from '@/lib/api';
import type { CategoryDto } from '@/lib/types';

type CategoryListDto = {
	categories: CategoryDto[];
	totalCount: number;
	pageNumber: number;
	pageSize: number;
	totalPages: number;
};

export default function CategoriesPage() {
	const router = useRouter();
	const [data, setData] = useState<CategoryListDto | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [page, setPage] = useState(1);
	const [businessContext, setBusinessContext] = useState<any>(null);
	const [deleting, setDeleting] = useState<string | null>(null);

	useEffect(() => {
		const context = getCurrentBusinessContext();
		setBusinessContext(context);
		
		if (context?.businessId) {
			loadCategories();
		}
	}, []);

	useEffect(() => {
		if (businessContext?.businessId) {
			loadCategories();
		}
	}, [page, businessContext]);

	const loadCategories = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) { 
			setError('No business context available'); 
			setLoading(false); 
			return; 
		}
		
		setLoading(true);
		setError('');
		try {
			const res = await api.get(`/api/category/business/${context.businessId}?pageNumber=${page}&pageSize=20&isActive=true`);
			setData(res.data as CategoryListDto);
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to load categories');
		} finally {
			setLoading(false);
		}
	};

	const handleDelete = async (categoryId: string) => {
		if (!window.confirm('Are you sure you want to delete this category?')) {
			return;
		}
		
		const businessId = getCurrentBusinessContext()?.businessId;
		if (!businessId) {
			alert('No business context available');
			return;
		}
		
		setDeleting(categoryId);
		try {
			await api.delete(`/api/category/${categoryId}?businessId=${businessId}`);
			// Reload categories after successful delete
			await loadCategories();
		} catch (e: any) {
			console.error('Delete error:', e);
			const errorMessage = e?.response?.data?.message || e?.response?.data || e?.message || 'Failed to delete category';
			alert(`Error: ${errorMessage}`);
		} finally {
			setDeleting(null);
		}
	};

	const handleEdit = (categoryId: string) => {
		router.push(`/categories/${categoryId}`);
	};

	return (
		<ProtectedRoute>
			<div className="flex items-center justify-between mb-4">
				<h1 className="text-2xl font-semibold">Categories</h1>
				<Link href="/categories/new" className="bg-black text-white px-3 py-2 rounded text-sm">New Category</Link>
			</div>
			<div className="bg-white border rounded-md overflow-hidden">
				{loading && <div className="p-4">Loading...</div>}
				{error && <div className="p-4 text-red-600 text-sm">{error}</div>}
				{!loading && !error && (
					<table className="w-full text-sm">
						<thead className="bg-gray-50 text-left">
							<tr>
								<th className="p-2">Name</th>
								<th className="p-2">Status</th>
								<th className="p-2">Actions</th>
							</tr>
						</thead>
						<tbody>
							{data?.categories?.map((c) => (
								<tr key={c.categoryId} className="border-t">
									<td className="p-2">{c.name}</td>
									<td className="p-2">{c.status}</td>
									<td className="p-2">
										<div className="flex items-center gap-2">
											<button 
												onClick={() => handleEdit(c.categoryId)}
												className="text-blue-600 hover:text-blue-800 text-xs"
											>
												Edit
											</button>
											<button 
												type="button"
												onClick={(e) => {
													e.preventDefault();
													e.stopPropagation();
													handleDelete(c.categoryId);
												}}
												disabled={deleting === c.categoryId}
												className="text-red-600 hover:text-red-800 text-xs disabled:opacity-50 cursor-pointer"
											>
												{deleting === c.categoryId ? 'Deleting...' : 'Delete'}
											</button>
										</div>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				)}
			</div>
			{data && (
				<div className="flex items-center gap-2 mt-4">
					<button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p-1))} className="px-3 py-2 border rounded disabled:opacity-50">Prev</button>
					<span className="text-sm">Page {data.pageNumber} of {data.totalPages}</span>
					<button disabled={data.pageNumber >= data.totalPages} onClick={() => setPage(p => p+1)} className="px-3 py-2 border rounded disabled:opacity-50">Next</button>
				</div>
			)}
		</ProtectedRoute>
	);
}
