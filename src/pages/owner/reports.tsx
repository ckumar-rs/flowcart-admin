import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';

type ReportType = 'REVENUE' | 'BUSINESS_PERFORMANCE' | 'USER_ACTIVITY' | 'SECURITY' | 'SYSTEM_HEALTH' | 'CUSTOM';

type Report = {
	id: string;
	name: string;
	type: ReportType;
	description: string;
	generatedAt: string;
	period: string;
	format: 'PDF' | 'CSV' | 'EXCEL';
	status: 'GENERATING' | 'COMPLETED' | 'FAILED';
	downloadUrl?: string;
	size?: string;
};

type ReportTemplate = {
	id: string;
	name: string;
	type: ReportType;
	description: string;
	parameters: string[];
	availableFormats: string[];
};

export default function ReportsPage() {
	const [reports, setReports] = useState<Report[]>([]);
	const [templates, setTemplates] = useState<ReportTemplate[]>([]);
	const [showGenerateReport, setShowGenerateReport] = useState(false);
	const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplate | null>(null);
	const [loading, setLoading] = useState(true);
	const [generating, setGenerating] = useState(false);
	const [error, setError] = useState('');
	const [success, setSuccess] = useState('');

	const reportTemplates: ReportTemplate[] = [
		{
			id: 'revenue_monthly',
			name: 'Monthly Revenue Report',
			type: 'REVENUE',
			description: 'Comprehensive monthly revenue analysis with business breakdown',
			parameters: ['month', 'year', 'business_filter'],
			availableFormats: ['PDF', 'CSV', 'EXCEL']
		},
		{
			id: 'business_performance',
			name: 'Business Performance Report',
			type: 'BUSINESS_PERFORMANCE',
			description: 'Detailed performance metrics for all businesses',
			parameters: ['date_range', 'metrics', 'sort_by'],
			availableFormats: ['PDF', 'CSV', 'EXCEL']
		},
		{
			id: 'user_activity',
			name: 'User Activity Report',
			type: 'USER_ACTIVITY',
			description: 'User engagement and activity patterns',
			parameters: ['date_range', 'user_type', 'activity_type'],
			availableFormats: ['PDF', 'CSV']
		},
		{
			id: 'security_audit',
			name: 'Security Audit Report',
			type: 'SECURITY',
			description: 'Security events and compliance audit',
			parameters: ['date_range', 'severity', 'event_type'],
			availableFormats: ['PDF', 'CSV']
		},
		{
			id: 'system_health',
			name: 'System Health Report',
			type: 'SYSTEM_HEALTH',
			description: 'Platform performance and system metrics',
			parameters: ['date_range', 'metrics'],
			availableFormats: ['PDF', 'CSV']
		},
		{
			id: 'subscription_analytics',
			name: 'Subscription Analytics',
			type: 'REVENUE',
			description: 'Subscription trends and churn analysis',
			parameters: ['date_range', 'subscription_type'],
			availableFormats: ['PDF', 'CSV', 'EXCEL']
		}
	];

	useEffect(() => {
		loadReports();
	}, []);

	const loadReports = async () => {
		try {
			setLoading(true);
			setError('');
			
					// Load generated reports
		const reportsResponse = await api.get('/api/platform-owner/analytics/reports');
		setReports(reportsResponse.data.reports || []);
			setTemplates(reportTemplates);
		} catch (error: any) {
			console.error('Error loading reports:', error);
			// Use sample data if API fails
			const sampleReports: Report[] = [
				{
					id: 'report_1',
					name: 'Monthly Revenue Report - January 2024',
					type: 'REVENUE' as ReportType,
					description: 'Comprehensive monthly revenue analysis',
					generatedAt: '2024-01-31T23:59:59Z',
					period: 'January 2024',
					format: 'PDF' as const,
					status: 'COMPLETED' as const,
					downloadUrl: '/reports/revenue_jan_2024.pdf',
					size: '2.4 MB'
				},
				{
					id: 'report_2',
					name: 'Business Performance Report - Q4 2023',
					type: 'BUSINESS_PERFORMANCE' as ReportType,
					description: 'Quarterly business performance analysis',
					generatedAt: '2024-01-15T10:30:00Z',
					period: 'Q4 2023',
					format: 'EXCEL' as const,
					status: 'COMPLETED' as const,
					downloadUrl: '/reports/business_q4_2023.xlsx',
					size: '1.8 MB'
				},
				{
					id: 'report_3',
					name: 'Security Audit Report - December 2023',
					type: 'SECURITY' as ReportType,
					description: 'Monthly security audit and compliance report',
					generatedAt: '2024-01-01T00:00:00Z',
					period: 'December 2023',
					format: 'PDF' as const,
					status: 'COMPLETED' as const,
					downloadUrl: '/reports/security_dec_2023.pdf',
					size: '3.1 MB'
				},
				{
					id: 'report_4',
					name: 'User Activity Report - January 2024',
					type: 'USER_ACTIVITY' as ReportType,
					description: 'User engagement and activity patterns',
					generatedAt: '2024-01-31T12:00:00Z',
					period: 'January 2024',
					format: 'CSV' as const,
					status: 'GENERATING' as const
				}
			];
			setReports(sampleReports);
			setTemplates(reportTemplates);
		} finally {
			setLoading(false);
		}
	};

	const generateReport = async (templateId: string, parameters: any) => {
		try {
			setGenerating(true);
			setError('');
			
			const newReport: Report = {
				id: `report_${Date.now()}`,
				name: `${templates.find(t => t.id === templateId)?.name} - ${new Date().toLocaleDateString()}`,
				type: templates.find(t => t.id === templateId)?.type || 'CUSTOM',
				description: templates.find(t => t.id === templateId)?.description || '',
				generatedAt: new Date().toISOString(),
				period: parameters.period || 'Custom',
				format: parameters.format || 'PDF',
				status: 'GENERATING'
			};

			const selectedTemplateData = templates.find(t => t.id === templateId);
			await api.post('/api/platform-owner/analytics/reports/generate', {
				templateId: templateId,
				templateName: selectedTemplateData?.name || 'Custom Report',
				templateType: selectedTemplateData?.type || 'CUSTOM',
				format: parameters.format || 'PDF',
				parameters: parameters
			});

			setReports(prev => [newReport, ...prev]);
			setShowGenerateReport(false);
			setSelectedTemplate(null);
			setSuccess('Report generation started! You will be notified when it\'s ready.');
		} catch (error: any) {
			console.error('Error generating report:', error);
			// Handle different error response formats
			let errorMessage = 'Failed to generate report';
			if (error?.response?.data) {
				if (typeof error.response.data === 'string') {
					errorMessage = error.response.data;
				} else if (error.response.data.message) {
					errorMessage = error.response.data.message;
				} else if (error.response.data.title) {
					errorMessage = error.response.data.title;
				} else if (error.response.data.errors) {
					errorMessage = Object.values(error.response.data.errors).flat().join(', ');
				}
			}
			setError(errorMessage);
		} finally {
			setGenerating(false);
		}
	};

	const downloadReport = async (reportId: string) => {
		try {
			const response = await api.get(`/api/platform-owner/analytics/reports/${reportId}/download`, {
				responseType: 'blob'
			});
			
			const url = window.URL.createObjectURL(new Blob([response.data]));
			const link = document.createElement('a');
			link.href = url;
			link.setAttribute('download', `report_${reportId}.pdf`);
			document.body.appendChild(link);
			link.click();
			link.remove();
		} catch (error: any) {
			console.error('Error downloading report:', error);
			// Handle different error response formats
			let errorMessage = 'Failed to download report';
			if (error?.response?.data) {
				if (typeof error.response.data === 'string') {
					errorMessage = error.response.data;
				} else if (error.response.data.message) {
					errorMessage = error.response.data.message;
				} else if (error.response.data.title) {
					errorMessage = error.response.data.title;
				} else if (error.response.data.errors) {
					errorMessage = Object.values(error.response.data.errors).flat().join(', ');
				}
			}
			setError(errorMessage);
		}
	};

	const deleteReport = async (reportId: string) => {
		if (!confirm('Are you sure you want to delete this report?')) return;
		
		try {
			await api.delete(`/api/platform-owner/analytics/reports/${reportId}`);
			setReports(prev => prev.filter(report => report.id !== reportId));
			setSuccess('Report deleted successfully!');
		} catch (error: any) {
			console.error('Error deleting report:', error);
			// Handle different error response formats
			let errorMessage = 'Failed to delete report';
			if (error?.response?.data) {
				if (typeof error.response.data === 'string') {
					errorMessage = error.response.data;
				} else if (error.response.data.message) {
					errorMessage = error.response.data.message;
				} else if (error.response.data.title) {
					errorMessage = error.response.data.title;
				} else if (error.response.data.errors) {
					errorMessage = Object.values(error.response.data.errors).flat().join(', ');
				}
			}
			setError(errorMessage);
		}
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case 'COMPLETED': return 'bg-green-100 text-green-800 border-green-200';
			case 'GENERATING': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
			case 'FAILED': return 'bg-red-100 text-red-800 border-red-200';
			default: return 'bg-gray-100 text-gray-800 border-gray-200';
		}
	};

	const getTypeIcon = (type: ReportType) => {
		switch (type) {
			case 'REVENUE': return '💰';
			case 'BUSINESS_PERFORMANCE': return '📊';
			case 'USER_ACTIVITY': return '👥';
			case 'SECURITY': return '🛡️';
			case 'SYSTEM_HEALTH': return '⚙️';
			case 'CUSTOM': return '📋';
			default: return '📄';
		}
	};

	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	};

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-64">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
					<p className="mt-2 text-gray-600">Loading reports...</p>
				</div>
			</div>
		);
	}

	return (
		<ProtectedRoute>
				<div className="flex items-center justify-between mb-6">
					<div>
						<h1 className="text-3xl font-bold text-gray-900">Reports & Analytics</h1>
						<p className="text-gray-600 mt-1">Generate and manage platform reports</p>
					</div>
					<div className="flex items-center gap-4">
						<button 
							onClick={() => setShowGenerateReport(true)}
							className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
						>
							📊 Generate Report
						</button>
						<button 
							onClick={loadReports}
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

				{success && (
					<div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
						<div className="flex">
							<div className="flex-shrink-0">
								<svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
									<path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
								</svg>
							</div>
							<div className="ml-3">
								<p className="text-sm text-green-800">{success}</p>
							</div>
						</div>
					</div>
				)}

				<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
					{/* Report Templates */}
					<div className="lg:col-span-1 bg-white border border-gray-200 rounded-lg p-6">
						<h2 className="text-xl font-semibold text-gray-900 mb-4">Report Templates</h2>
						<div className="space-y-3">
							{templates.map(template => (
								<div 
									key={template.id} 
									className="border border-gray-200 rounded-lg p-4 cursor-pointer hover:border-blue-300 hover:bg-blue-50 transition-colors"
									onClick={() => {
										setSelectedTemplate(template);
										setShowGenerateReport(true);
									}}
								>
									<div className="flex items-start">
										<span className="text-2xl mr-3">{getTypeIcon(template.type)}</span>
										<div className="flex-1">
											<h3 className="font-medium text-gray-900">{template.name}</h3>
											<p className="text-sm text-gray-600 mt-1">{template.description}</p>
											<div className="flex items-center gap-2 mt-2">
												<span className="text-xs text-gray-500">Formats:</span>
												{template.availableFormats.map(format => (
													<span key={format} className="text-xs bg-gray-100 px-2 py-1 rounded">
														{format}
													</span>
												))}
											</div>
										</div>
									</div>
								</div>
							))}
						</div>
					</div>

					{/* Generated Reports */}
					<div className="lg:col-span-2 bg-white border border-gray-200 rounded-lg p-6">
						<h2 className="text-xl font-semibold text-gray-900 mb-4">Generated Reports</h2>
						<div className="space-y-4">
							{reports.map(report => (
								<div key={report.id} className="border border-gray-200 rounded-lg p-4">
									<div className="flex items-start justify-between mb-3">
										<div className="flex items-start">
											<span className="text-2xl mr-3">{getTypeIcon(report.type)}</span>
											<div>
												<h3 className="font-medium text-gray-900">{report.name}</h3>
												<p className="text-sm text-gray-600">{report.description}</p>
												<div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
													<span>Period: {report.period}</span>
													<span>Format: {report.format}</span>
													{report.size && <span>Size: {report.size}</span>}
												</div>
											</div>
										</div>
										<div className="flex items-center gap-2">
											<span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(report.status)}`}>
												{report.status === 'GENERATING' && (
													<svg className="animate-spin -ml-1 mr-2 h-3 w-3 text-yellow-800" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
														<circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
														<path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
													</svg>
												)}
												{report.status}
											</span>
										</div>
									</div>
									
									<div className="flex items-center justify-between">
										<div className="text-sm text-gray-500">
											Generated: {formatDate(report.generatedAt)}
										</div>
										<div className="flex items-center gap-2">
											{report.status === 'COMPLETED' && (
												<button
													onClick={() => downloadReport(report.id)}
													className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
												>
													📥 Download
												</button>
											)}
											<button
												onClick={() => deleteReport(report.id)}
												className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
											>
												🗑️ Delete
											</button>
										</div>
									</div>
								</div>
							))}
							
							{reports.length === 0 && (
								<div className="text-center py-8">
									<div className="text-4xl mb-2">📊</div>
									<h3 className="text-lg font-medium text-gray-900 mb-1">No reports generated</h3>
									<p className="text-gray-600">Generate your first report using the templates on the left</p>
								</div>
							)}
						</div>
					</div>
				</div>

				{/* Quick Stats */}
				<div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="flex items-center">
							<div className="p-2 bg-blue-100 rounded-lg">
								<span className="text-2xl">📊</span>
							</div>
							<div className="ml-3">
								<div className="text-2xl font-bold text-gray-900">{reports.length}</div>
								<div className="text-sm text-gray-600">Total Reports</div>
							</div>
						</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="flex items-center">
							<div className="p-2 bg-green-100 rounded-lg">
								<span className="text-2xl">✅</span>
							</div>
							<div className="ml-3">
								<div className="text-2xl font-bold text-gray-900">
									{reports.filter(r => r.status === 'COMPLETED').length}
								</div>
								<div className="text-sm text-gray-600">Completed</div>
							</div>
						</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="flex items-center">
							<div className="p-2 bg-yellow-100 rounded-lg">
								<span className="text-2xl">⏳</span>
							</div>
							<div className="ml-3">
								<div className="text-2xl font-bold text-gray-900">
									{reports.filter(r => r.status === 'GENERATING').length}
								</div>
								<div className="text-sm text-gray-600">Generating</div>
							</div>
						</div>
					</div>
					<div className="bg-white p-4 rounded-lg border border-gray-200">
						<div className="flex items-center">
							<div className="p-2 bg-purple-100 rounded-lg">
								<span className="text-2xl">📋</span>
							</div>
							<div className="ml-3">
								<div className="text-2xl font-bold text-gray-900">{templates.length}</div>
								<div className="text-sm text-gray-600">Templates</div>
							</div>
						</div>
					</div>
				</div>

				{/* Generate Report Modal */}
				{showGenerateReport && selectedTemplate && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<div className="bg-white rounded-lg p-6 w-full max-w-md">
							<div className="flex items-center justify-between mb-4">
								<h2 className="text-xl font-semibold">📊 Generate Report</h2>
								<button 
									onClick={() => {
										setShowGenerateReport(false);
										setSelectedTemplate(null);
									}}
									className="text-gray-500 hover:text-gray-700"
								>
									✕
								</button>
							</div>
							
							<div className="mb-4">
								<h3 className="font-medium text-gray-900 mb-2">{selectedTemplate.name}</h3>
								<p className="text-sm text-gray-600">{selectedTemplate.description}</p>
							</div>
							
							<form onSubmit={(e) => {
								e.preventDefault();
								const formData = new FormData(e.currentTarget);
								generateReport(selectedTemplate.id, {
									period: formData.get('period'),
									format: formData.get('format'),
									parameters: formData.get('parameters')
								});
							}} className="space-y-4">
								
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Report Period *
									</label>
									<select 
										name="period" 
										required 
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
									>
										<option value="last_7_days">Last 7 Days</option>
										<option value="last_30_days">Last 30 Days</option>
										<option value="last_90_days">Last 90 Days</option>
										<option value="this_month">This Month</option>
										<option value="last_month">Last Month</option>
										<option value="this_quarter">This Quarter</option>
										<option value="last_quarter">Last Quarter</option>
										<option value="this_year">This Year</option>
										<option value="last_year">Last Year</option>
									</select>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Output Format *
									</label>
									<select 
										name="format" 
										required 
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
									>
										{selectedTemplate.availableFormats.map(format => (
											<option key={format} value={format}>{format}</option>
										))}
									</select>
								</div>

								{selectedTemplate.parameters.length > 0 && (
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-2">
											Additional Parameters
										</label>
										<textarea
											name="parameters"
											rows={3}
											className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
											placeholder="Enter any additional parameters as JSON..."
										/>
									</div>
								)}

								<div className="flex justify-end space-x-3 pt-4">
									<button
										type="button"
										onClick={() => {
											setShowGenerateReport(false);
											setSelectedTemplate(null);
										}}
										className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
									>
										Cancel
									</button>
									<button
										type="submit"
										disabled={generating}
										className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
									>
										{generating ? 'Generating...' : '✅ Generate Report'}
									</button>
								</div>
							</form>
						</div>
					</div>
				)}
		</ProtectedRoute>
	);
}
