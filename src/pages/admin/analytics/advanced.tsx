import React, { useState, useEffect } from 'react';
import api, { getCurrentBusinessContext } from '../../../lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';

interface AnalyticsData {
  revenue: {
    total: number;
    monthly: { month: string; amount: number }[];
    daily: { date: string; amount: number }[];
  };
  orders: {
    total: number;
    pending: number;
    completed: number;
    cancelled: number;
    monthly: { month: string; count: number }[];
  };
  customers: {
    total: number;
    new: number;
    returning: number;
    monthly: { month: string; count: number }[];
  };
  products: {
    total: number;
    topSelling: { name: string; sales: number; revenue: number }[];
    lowStock: { name: string; stock: number }[];
  };
  performance: {
    conversionRate: number;
    averageOrderValue: number;
    customerLifetimeValue: number;
    repeatPurchaseRate: number;
  };
}

interface Report {
  id: string;
  name: string;
  type: 'revenue' | 'orders' | 'customers' | 'products' | 'custom';
  format: 'pdf' | 'excel' | 'csv';
  schedule: 'daily' | 'weekly' | 'monthly' | 'manual';
  lastGenerated: string;
  status: 'active' | 'inactive';
}

const AdvancedAnalyticsPage: React.FC = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const { format } = useCurrencyFormatter();
  const [activeTab, setActiveTab] = useState<'overview' | 'reports' | 'insights'>('overview');
  const [dateRange, setDateRange] = useState('30'); // days
  const [showReportModal, setShowReportModal] = useState(false);
  const [newReport, setNewReport] = useState<Partial<Report>>({});

  useEffect(() => {
    loadAnalyticsData();
  }, [dateRange]);

  const loadAnalyticsData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        console.error('No business context available');
        setAnalyticsData(null);
        setReports([]);
        return;
      }

      // Calculate date range
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - parseInt(dateRange));

      const [businessAnalyticsRes, salesAnalyticsRes, productAnalyticsRes, customerAnalyticsRes] = await Promise.all([
        api.get(`/api/analytics/business/${context.businessId}`, {
          params: { startDate: startDate.toISOString(), endDate: endDate.toISOString() }
        }),
        api.get(`/api/analytics/business/${context.businessId}/sales`, {
          params: { startDate: startDate.toISOString(), endDate: endDate.toISOString() }
        }),
        api.get(`/api/analytics/business/${context.businessId}/products`, {
          params: { startDate: startDate.toISOString(), endDate: endDate.toISOString() }
        }),
        api.get(`/api/analytics/business/${context.businessId}/customers`, {
          params: { startDate: startDate.toISOString(), endDate: endDate.toISOString() }
        })
      ]);

      console.log('Analytics API responses:', {
        business: businessAnalyticsRes.data,
        sales: salesAnalyticsRes.data,
        products: productAnalyticsRes.data,
        customers: customerAnalyticsRes.data
      });

      // Transform backend data to frontend format
      const businessData = businessAnalyticsRes.data;
      const salesData = salesAnalyticsRes.data;
      const productData = productAnalyticsRes.data;
      const customerData = customerAnalyticsRes.data;

      const transformedAnalyticsData: AnalyticsData = {
        revenue: {
          total: businessData?.totalRevenue || 0,
          monthly: businessData?.dailyData?.map((item: any) => ({
            month: new Date(item.date).toLocaleDateString('en-US', { month: 'short' }),
            amount: item.revenue || 0
          })) || [],
          daily: businessData?.dailyData?.map((item: any) => ({
            date: item.date,
            amount: item.revenue || 0
          })) || []
        },
        orders: {
          total: businessData?.totalOrders || 0,
          pending: businessData?.totalOrders - (businessData?.completedOrders || 0) - (businessData?.cancelledOrders || 0),
          completed: businessData?.completedOrders || 0,
          cancelled: businessData?.cancelledOrders || 0,
          monthly: businessData?.dailyData?.map((item: any) => ({
            month: new Date(item.date).toLocaleDateString('en-US', { month: 'short' }),
            count: item.orderCount || 0
          })) || []
        },
        customers: {
          total: businessData?.totalCustomers || 0,
          new: businessData?.newCustomers || 0,
          returning: businessData?.repeatCustomers || 0,
          monthly: businessData?.dailyData?.map((item: any) => ({
            month: new Date(item.date).toLocaleDateString('en-US', { month: 'short' }),
            count: item.customerCount || 0
          })) || []
        },
        products: {
          total: businessData?.totalProducts || 0,
          topSelling: productData?.topSellingProducts?.map((product: any) => ({
            name: product.productName || 'Unknown Product',
            sales: product.quantitySold || 0,
            revenue: product.totalRevenue || 0
          })) || [],
          lowStock: productData?.products?.filter((p: any) => p.stockLevel <= 10).map((product: any) => ({
            name: product.name || 'Unknown Product',
            stock: product.stockLevel || 0,
            threshold: 10
          })) || []
        },
        performance: {
          conversionRate: businessData?.orderCompletionRate || 0,
          averageOrderValue: businessData?.averageOrderValue || 0,
          customerLifetimeValue: customerData?.customerLifetimeValue || 0,
          repeatPurchaseRate: businessData?.customerRetentionRate || 0
        }
      };

      setAnalyticsData(transformedAnalyticsData);
      
      // Fetch actual reports from API
      try {
        const reportsRes = await api.get(`/api/analytics/reports?businessId=${context.businessId}`);
        setReports(reportsRes.data || []);
      } catch (reportsErr) {
        console.error('Error loading reports:', reportsErr);
        setReports([]); // Set empty array if API fails
      }
    } catch (err: any) {
      console.error('Error loading analytics data:', err);
      setError(err.response?.data?.message || 'Failed to load analytics data');
      setAnalyticsData(null);
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  const generateReport = async (reportId: string) => {
    try {
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      await api.post(`/api/analytics/reports/${reportId}/generate`, null, {
        params: { businessId: context.businessId }
      });
      setSuccess('Report generation started');
      loadAnalyticsData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to generate report');
    }
  };

  const createReport = async () => {
    if (!newReport.name || !newReport.type || !newReport.format) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      await api.post('/api/analytics/reports', newReport, {
        params: { businessId: context.businessId }
      });
      setSuccess('Report created successfully');
      setShowReportModal(false);
      setNewReport({});
      loadAnalyticsData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create report');
    }
  };

  const exportAnalytics = async (format: 'pdf' | 'excel' | 'csv') => {
    try {
      const context = getCurrentBusinessContext();
      if (!context?.businessId) {
        setError('No business context available');
        return;
      }

      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - parseInt(dateRange));

      const response = await api.get(`/api/analytics/business/${context.businessId}/export`, {
        params: { 
          startDate: startDate.toISOString(), 
          endDate: endDate.toISOString(),
          format: format
        },
        responseType: 'blob'
      });

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `analytics-${format}-${new Date().toISOString().split('T')[0]}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setSuccess(`Analytics exported successfully as ${format.toUpperCase()}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to export analytics');
    }
  };

  // Using the currency formatter from the hook instead of hardcoded USD

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Advanced Analytics</h1>
          <p className="text-gray-600">Comprehensive business insights and reporting</p>
        </div>
        <div className="flex items-center space-x-4">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last year</option>
          </select>
          <button
            onClick={() => exportAnalytics('csv')}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Export CSV
          </button>
          <button
            onClick={() => setShowReportModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Create Report
          </button>
        </div>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
          {success}
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'overview'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'reports'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Reports
          </button>
          <button
            onClick={() => setActiveTab('insights')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'insights'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Insights
          </button>
        </nav>
      </div>

      {/* Content */}
      {activeTab === 'overview' && analyticsData && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Revenue</p>
                  <p className="text-2xl font-bold text-gray-900">{format(analyticsData.revenue.total)}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Orders</p>
                  <p className="text-2xl font-bold text-gray-900">{formatNumber(analyticsData.orders.total)}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Customers</p>
                  <p className="text-2xl font-bold text-gray-900">{formatNumber(analyticsData.customers.total)}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Conversion Rate</p>
                  <p className="text-2xl font-bold text-gray-900">{analyticsData.performance.conversionRate.toFixed(1)}%</p>
                </div>
              </div>
            </div>
          </div>

          {/* Performance Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Metrics</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Average Order Value</span>
                  <span className="font-medium">{format(analyticsData.performance.averageOrderValue)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Customer Lifetime Value</span>
                  <span className="font-medium">{format(analyticsData.performance.customerLifetimeValue)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Repeat Purchase Rate</span>
                  <span className="font-medium">{analyticsData.performance.repeatPurchaseRate.toFixed(1)}%</span>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Status</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Completed</span>
                  <span className="font-medium">{formatNumber(analyticsData.orders.completed)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Pending</span>
                  <span className="font-medium">{formatNumber(analyticsData.orders.pending)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Cancelled</span>
                  <span className="font-medium">{formatNumber(analyticsData.orders.cancelled)}</span>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Customer Growth</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">New Customers</span>
                  <span className="font-medium">{formatNumber(analyticsData.customers.new)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Returning</span>
                  <span className="font-medium">{formatNumber(analyticsData.customers.returning)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Products</span>
                  <span className="font-medium">{formatNumber(analyticsData.products.total)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Top Selling Products */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900">Top Selling Products</h3>
                <button
                  onClick={() => exportAnalytics('csv')}
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  Export
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Sales
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Revenue
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {analyticsData.products.topSelling.map((product, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {product.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatNumber(product.sales)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {format(product.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Low Stock Alert */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Low Stock Alert</h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {analyticsData.products.lowStock.map((product, index) => (
                  <div key={index} className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-red-800">{product.name}</h4>
                    <p className="text-sm text-red-600">Stock: {product.stock}</p>
                  </div>
                ))}
                {analyticsData.products.lowStock.length === 0 && (
                  <p className="text-gray-500 col-span-4 text-center py-4">No low stock items</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Scheduled Reports</h3>
            </div>
            <div className="p-6">
              {reports.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No reports configured</p>
              ) : (
                <div className="space-y-4">
                  {reports.map((report) => (
                    <div key={report.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                      <div>
                        <h4 className="font-medium text-gray-900">{report.name}</h4>
                        <p className="text-sm text-gray-500">
                          {report.type} • {report.format.toUpperCase()} • {report.schedule}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          report.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {report.status}
                        </span>
                        <button
                          onClick={() => generateReport(report.id)}
                          className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                        >
                          Generate
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'insights' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Business Insights</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Revenue Trends</h4>
                <p className="text-sm text-gray-600">
                  {(() => {
                    const revenueTotal = analyticsData?.revenue?.total ?? 0;
                    const conversionRate = analyticsData?.performance?.conversionRate ?? 0;
                    const trend = revenueTotal > 0 ? 'growing' : 'stable';
                    const focusArea = conversionRate > 50 ? 'customer retention' : 'conversion optimization';

                    return (
                      <>
                        Your revenue has been {trend} over the selected period.
                        {' '}Focus on {focusArea}.
                      </>
                    );
                  })()}
                </p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Customer Insights</h4>
                <p className="text-sm text-gray-600">
                  {(() => {
                    const newCustomers = analyticsData?.customers?.new ?? 0;
                    const returningCustomers = analyticsData?.customers?.returning ?? 0;
                    return (
                      <>
                        You have {newCustomers} new customers and {returningCustomers} returning customers.
                      </>
                    );
                  })()}
                  Consider implementing loyalty programs to increase retention.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Create New Report</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Report Name</label>
                  <input
                    type="text"
                    value={newReport.name || ''}
                    onChange={(e) => setNewReport({...newReport, name: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Type</label>
                  <select
                    value={newReport.type || ''}
                    onChange={(e) => setNewReport({...newReport, type: e.target.value as any})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                    <option value="">Select Type</option>
                    <option value="revenue">Revenue</option>
                    <option value="orders">Orders</option>
                    <option value="customers">Customers</option>
                    <option value="products">Products</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Format</label>
                  <select
                    value={newReport.format || ''}
                    onChange={(e) => setNewReport({...newReport, format: e.target.value as any})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                    <option value="">Select Format</option>
                    <option value="pdf">PDF</option>
                    <option value="excel">Excel</option>
                    <option value="csv">CSV</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Schedule</label>
                  <select
                    value={newReport.schedule || ''}
                    onChange={(e) => setNewReport({...newReport, schedule: e.target.value as any})}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                    <option value="">Select Schedule</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="manual">Manual</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={createReport}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdvancedAnalyticsPage;
