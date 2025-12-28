import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api, { getCurrentBusinessContext } from '@/lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';
import type { ProductDto } from '@/lib/types';

type InventoryItem = ProductDto & {
	stockLevel: number;
	reorderThreshold: number;
	reorderQuantity: number;
	lastUpdated: string;
};

export default function InventoryPage() {
	const [products, setProducts] = useState<InventoryItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [filter, setFilter] = useState('all'); // all, low-stock, out-of-stock
	const [searchTerm, setSearchTerm] = useState('');
	const { format } = useCurrencyFormatter();
	const [businessContext, setBusinessContext] = useState<any>(null);

	useEffect(() => {
		const context = getCurrentBusinessContext();
		setBusinessContext(context);
		
		if (context?.businessId) {
			loadInventory();
		}
	}, []);

	const loadInventory = async () => {
		const context = getCurrentBusinessContext();
		if (!context?.businessId) { 
			setError('No business context available'); 
			setLoading(false); 
			return; 
		}
		
		try {
			setLoading(true);
			setError('');
			
			const res = await api.get(`/api/product/business/${context.businessId}?pageSize=100`);
			const allProducts = res.data.products || [];
			
			// Transform to inventory items using REAL stock data from database
			const inventoryItems: InventoryItem[] = allProducts.map((product: ProductDto) => ({
				...product,
				stockLevel: product.stockLevel || 0, // Use real stock level from database
				reorderThreshold: product.reorderThreshold || 10, // Use real reorder threshold
				reorderQuantity: 20, // Default reorder quantity
				lastUpdated: product.updatedAt || new Date().toISOString(),
			}));
			
			console.log('Loaded inventory:', inventoryItems);
			setProducts(inventoryItems);
		} catch (e: any) {
			console.error('Failed to load inventory:', e);
			setError(e?.response?.data || 'Failed to load inventory');
		} finally {
			setLoading(false);
		}
	};

	const updateStockLevel = async (productId: string, newStockLevel: number) => {
		try {
			console.log(`Updating stock for product ${productId} to ${newStockLevel}`);
			
			// Call the real API to update stock in database
			await api.patch(`/api/product/${productId}/stock`, { 
				newQuantity: newStockLevel 
			});
			
			console.log('Stock updated successfully');
			
			// Update local state to reflect the change immediately
			setProducts(prev => prev.map(product => 
				product.productId === productId 
					? { ...product, stockLevel: newStockLevel, lastUpdated: new Date().toISOString() }
					: product
			));
		} catch (e: any) {
			console.error('Failed to update stock:', e);
			const errorMsg = e?.response?.data?.message || e?.response?.data || e?.message || 'Failed to update stock level';
			setError(typeof errorMsg === 'string' ? errorMsg : JSON.stringify(errorMsg));
			// Reload to get actual data from server
			await loadInventory();
		}
	};

	const handleReorder = (product: InventoryItem) => {
		const reorderQuantity = product.reorderQuantity;
		const totalCost = reorderQuantity * product.price;
		const newStockLevel = product.stockLevel + reorderQuantity;
		
		const message = `Reorder ${product.name}?\n\n` +
			`• Quantity: ${reorderQuantity} units\n` +
			`• Unit Price: ${format(product.price)}\n` +
			`• Total Cost: ${format(totalCost)}\n\n` +
			`Stock will increase from ${product.stockLevel} to ${newStockLevel} units.`;
		
		if (confirm(message)) {
			updateStockLevel(product.productId, newStockLevel);
		}
	};

	const getStockStatus = (stockLevel: number, reorderThreshold: number) => {
		if (stockLevel === 0) return { status: 'out-of-stock', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200' };
		if (stockLevel <= reorderThreshold) return { status: 'low-stock', color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200' };
		return { status: 'in-stock', color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' };
	};

	const getFilteredProducts = () => {
		let filtered = products;

		// Apply search filter
		if (searchTerm) {
			filtered = filtered.filter(product => 
				product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
				product.description?.toLowerCase().includes(searchTerm.toLowerCase())
			);
		}

		// Apply status filter
		switch (filter) {
			case 'low-stock':
				filtered = filtered.filter(product => 
					product.stockLevel > 0 && product.stockLevel <= product.reorderThreshold
				);
				break;
			case 'out-of-stock':
				filtered = filtered.filter(product => product.stockLevel === 0);
				break;
			default:
				break;
		}

		return filtered;
	};

	const getInventoryStats = () => {
		const totalProducts = products.length;
		const inStock = products.filter(p => p.stockLevel > p.reorderThreshold).length;
		const lowStock = products.filter(p => p.stockLevel > 0 && p.stockLevel <= p.reorderThreshold).length;
		const outOfStock = products.filter(p => p.stockLevel === 0).length;
		const totalValue = products.reduce((sum, p) => sum + (p.price * p.stockLevel), 0);

		return { totalProducts, inStock, lowStock, outOfStock, totalValue };
	};

	const stats = getInventoryStats();
	const filteredProducts = getFilteredProducts();

	if (loading) {
		return (
			<ProtectedRoute>
				<div className="min-h-screen flex items-center justify-center">
					<div className="text-center">
						<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
						<p className="mt-4 text-gray-600">Loading inventory...</p>
					</div>
				</div>
			</ProtectedRoute>
		);
	}

	return (
		<ProtectedRoute>
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Inventory Management</h1>
						<p className="text-gray-600 mt-1">Track and manage product stock levels</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={loadInventory}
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
				<div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-gray-900">{stats.totalProducts}</div>
						<div className="text-sm text-gray-600">Total Products</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-green-600">{stats.inStock}</div>
						<div className="text-sm text-gray-600">In Stock</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-orange-600">{stats.lowStock}</div>
						<div className="text-sm text-gray-600">Low Stock</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-red-600">{stats.outOfStock}</div>
						<div className="text-sm text-gray-600">Out of Stock</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="text-2xl font-bold text-blue-600">{format(stats.totalValue)}</div>
						<div className="text-sm text-gray-600">Total Value</div>
					</div>
				</div>

				{/* Filters */}
				<div className="bg-white p-4 rounded-lg border border-gray-200 mb-6">
					<div className="flex flex-col md:flex-row gap-4">
						<div className="flex-1">
							<input
								type="text"
								placeholder="Search products..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
							/>
						</div>
						<div className="flex gap-2">
							<select 
								value={filter}
								onChange={(e) => setFilter(e.target.value)}
								className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
							>
								<option value="all">All Items</option>
								<option value="low-stock">Low Stock</option>
								<option value="out-of-stock">Out of Stock</option>
							</select>
						</div>
					</div>
				</div>

				{/* Inventory Table */}
				<div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
					<div className="overflow-x-auto">
						<table className="w-full">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock Level</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reorder Threshold</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
								</tr>
							</thead>
							<tbody className="bg-white divide-y divide-gray-200">
								{filteredProducts.map((product) => {
									const stockStatus = getStockStatus(product.stockLevel, product.reorderThreshold);
									return (
										<tr key={product.productId} className="hover:bg-gray-50">
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="flex items-center">
													{product.imageUrl && (
														<img 
															className="h-10 w-10 rounded-lg object-cover mr-3" 
															src={product.imageUrl} 
															alt={product.name}
														/>
													)}
													<div>
														<div className="text-sm font-medium text-gray-900">{product.name}</div>
														<div className="text-sm text-gray-500">{format(product.price)}</div>
													</div>
												</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm text-gray-900">{product.stockLevel}</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${stockStatus.bg} ${stockStatus.color} ${stockStatus.border}`}>
													{stockStatus.status === 'out-of-stock' && '❌'}
													{stockStatus.status === 'low-stock' && '⚠️'}
													{stockStatus.status === 'in-stock' && '✅'}
													{stockStatus.status.replace('-', ' ').toUpperCase()}
												</span>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm text-gray-900">{product.reorderThreshold}</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="text-sm text-gray-900">{format(product.price * product.stockLevel)}</div>
											</td>
											<td className="px-6 py-4 whitespace-nowrap">
												<div className="flex items-center gap-2">
													<input
														type="number"
														min="0"
														value={product.stockLevel}
														onChange={(e) => updateStockLevel(product.productId, parseInt(e.target.value) || 0)}
														className="w-16 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
														title="Current stock level"
													/>
													<button
														onClick={() => handleReorder(product)}
														className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors flex items-center gap-1"
														title={`Reorder ${product.reorderQuantity} units at ${format(product.price)} each = ${format(product.reorderQuantity * product.price)}`}
													>
														<svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
															<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
														</svg>
														Reorder
													</button>
												</div>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				</div>

				{filteredProducts.length === 0 && (
					<div className="text-center py-12">
						<div className="text-6xl mb-4">📦</div>
						<h3 className="text-xl font-semibold text-gray-900 mb-2">No products found</h3>
						<p className="text-gray-600">Try adjusting your search or filter criteria</p>
					</div>
				)}
		</ProtectedRoute>
	);
}
