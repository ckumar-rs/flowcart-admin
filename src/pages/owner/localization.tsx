import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';
import api from '@/lib/api';

type Language = {
	code: string;
	name: string;
	nativeName: string;
	isActive: boolean;
	isDefault: boolean;
	completionPercentage: number;
	lastUpdated: string;
};

type TranslationKey = {
	key: string;
	category: string;
	description: string;
	translations: Record<string, string>;
};

export default function LocalizationPage() {
	const [languages, setLanguages] = useState<Language[]>([]);
	const [translations, setTranslations] = useState<TranslationKey[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [selectedCategory, setSelectedCategory] = useState<string>('all');
	const [searchTerm, setSearchTerm] = useState('');

	useEffect(() => {
		loadLocalizationData();
	}, []);

	const loadLocalizationData = async () => {
		try {
			setLoading(true);
			setError('');

		// Fetch real data from API
		try {
			const languagesResponse = await api.get('/api/localization/languages');
			const languagesData = languagesResponse.data || [];
			
			// Transform API response to match frontend format
			const languages: Language[] = languagesData.map((lang: any) => ({
				code: lang.code || lang.Code || '',
				name: lang.name || lang.Name || '',
				nativeName: lang.nativeName || lang.NativeName || '',
				isActive: lang.isActive ?? lang.IsActive ?? true,
				isDefault: lang.isDefault ?? lang.IsDefault ?? false,
				completionPercentage: lang.completionPercentage ?? lang.CompletionPercentage ?? 0,
				lastUpdated: lang.updatedAt || lang.UpdatedAt || lang.lastUpdated || new Date().toISOString(),
			}));
			
			setLanguages(languages);

			// Fetch translations for each active language
			const activeLanguages = languages.filter(l => l.isActive);
			const allTranslations: TranslationKey[] = [];
			
			for (const lang of activeLanguages) {
				try {
					const translationsResponse = await api.get(`/api/localization/languages/${lang.code}/translations`);
					const translationsData = translationsResponse.data || [];
					
					translationsData.forEach((trans: any) => {
						const existingKey = allTranslations.find(t => t.key === (trans.key || trans.Key));
						const translationKey = trans.key || trans.Key || '';
						const translationValue = trans.value || trans.Value || '';
						const langCode = lang.code;
						
						if (existingKey) {
							existingKey.translations[langCode] = translationValue;
						} else {
							allTranslations.push({
								key: translationKey,
								category: trans.category || trans.Category || 'common',
								description: trans.description || trans.Description || '',
								translations: {
									[langCode]: translationValue
								},
							});
						}
					});
				} catch (err) {
					console.warn(`Failed to load translations for ${lang.code}:`, err);
				}
			}
			
			setTranslations(allTranslations);
		} catch (apiError: any) {
			// Fallback to empty arrays if API fails
			console.warn('Failed to load localization data from API:', apiError);
			setLanguages([]);
			setTranslations([]);
		}
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to load localization data');
		} finally {
			setLoading(false);
		}
	};

	const toggleLanguageStatus = async (languageCode: string, isActive: boolean) => {
		try {
			setLanguages(prev => prev.map(lang => 
				lang.code === languageCode 
					? { ...lang, isActive, lastUpdated: new Date().toISOString() }
					: lang
			));
		} catch (e: any) {
			setError(e?.response?.data || 'Failed to update language status');
		}
	};

	const getFilteredTranslations = () => {
		let filtered = translations;

		if (selectedCategory !== 'all') {
			filtered = filtered.filter(trans => trans.category === selectedCategory);
		}

		if (searchTerm) {
			const term = searchTerm.toLowerCase();
			filtered = filtered.filter(trans => 
				trans.key.toLowerCase().includes(term) ||
				trans.description.toLowerCase().includes(term)
			);
		}

		return filtered;
	};

	const getCategories = () => {
		const categories = new Set(translations.map(t => t.category));
		return Array.from(categories);
	};

	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
		});
	};

	const filteredTranslations = getFilteredTranslations();
	const categories = getCategories();

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading localization data...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute>
			<Layout>
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Localization</h1>
						<p className="text-gray-600 mt-1">Manage languages and translations</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={loadLocalizationData}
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

				{/* Languages Section */}
				<div className="bg-white border border-gray-200 rounded-lg overflow-hidden mb-8">
					<div className="px-6 py-4 border-b border-gray-200">
						<h2 className="text-lg font-semibold text-gray-900">Languages</h2>
					</div>
					<div className="overflow-x-auto">
						<table className="w-full">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Language</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Completion</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Updated</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
								</tr>
							</thead>
							<tbody className="bg-white divide-y divide-gray-200">
								{languages.map((language) => (
									<tr key={language.code} className="hover:bg-gray-50">
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="flex items-center">
												<div className="text-sm font-medium text-gray-900">{language.name}</div>
												{language.isDefault && (
													<span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
														Default
													</span>
												)}
											</div>
											<div className="text-sm text-gray-500">{language.nativeName}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{language.code.toUpperCase()}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
												language.isActive 
													? 'bg-green-100 text-green-800 border-green-200' 
													: 'bg-red-100 text-red-800 border-red-200'
											}`}>
												{language.isActive ? 'Active' : 'Inactive'}
											</span>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="flex items-center">
												<div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
													<div 
														className="bg-blue-600 h-2 rounded-full" 
														style={{ width: `${language.completionPercentage}%` }}
													></div>
												</div>
												<span className="text-sm text-gray-900">{language.completionPercentage}%</span>
											</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm text-gray-900">{formatDate(language.lastUpdated)}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<button
												onClick={() => toggleLanguageStatus(language.code, !language.isActive)}
												className={`px-2 py-1 text-xs rounded ${
													language.isActive 
														? 'bg-red-600 text-white hover:bg-red-700' 
														: 'bg-green-600 text-white hover:bg-green-700'
												} transition-colors`}
											>
												{language.isActive ? 'Deactivate' : 'Activate'}
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>

				{/* Translations Section */}
				<div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
					<div className="px-6 py-4 border-b border-gray-200">
						<div className="flex items-center justify-between">
							<h2 className="text-lg font-semibold text-gray-900">Translations</h2>
							<div className="flex items-center gap-4">
								<input
									type="text"
									value={searchTerm}
									onChange={(e) => setSearchTerm(e.target.value)}
									placeholder="Search translations..."
									className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
								/>
								<select 
									value={selectedCategory}
									onChange={(e) => setSelectedCategory(e.target.value)}
									className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
								>
									<option value="all">All Categories</option>
									{categories.map(category => (
										<option key={category} value={category}>{category}</option>
									))}
								</select>
							</div>
						</div>
					</div>
					<div className="overflow-x-auto">
						<table className="w-full">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Key</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
									{languages.filter(l => l.isActive).map(language => (
										<th key={language.code} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
											{language.name}
										</th>
									))}
								</tr>
							</thead>
							<tbody className="bg-white divide-y divide-gray-200">
								{filteredTranslations.map((translation) => (
									<tr key={translation.key} className="hover:bg-gray-50">
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="text-sm font-medium text-gray-900">{translation.key}</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
												{translation.category}
											</span>
										</td>
										<td className="px-6 py-4">
											<div className="text-sm text-gray-900 max-w-xs">{translation.description}</div>
										</td>
										{languages.filter(l => l.isActive).map(language => (
											<td key={language.code} className="px-6 py-4">
												<div className="text-sm text-gray-900">
													{translation.translations[language.code] || 'Not translated'}
												</div>
											</td>
										))}
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>

				{filteredTranslations.length === 0 && (
					<div className="text-center py-12">
						<div className="text-6xl mb-4">🌍</div>
						<h3 className="text-xl font-semibold text-gray-900 mb-2">No translations found</h3>
						<p className="text-gray-600">No translations match the current filters</p>
					</div>
				)}
			</Layout>
		</ProtectedRoute>
	);
}


