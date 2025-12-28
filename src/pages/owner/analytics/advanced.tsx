import React, { useState, useEffect } from 'react';
import api from '../../../lib/api';
import { useCurrencyFormatter } from '@/hooks/useCurrencyFormatter';

interface BusinessPerformance {
  id: string;
  businessName: string;
  businessId: string;
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  customerCount: number;
  growthRate: number;
  status: 'active' | 'inactive' | 'suspended';
  subscriptionTier: string;
  lastActivity: string;
  performanceScore: number;
}

interface PlatformMetrics {
  totalBusinesses: number;
  activeBusinesses: number;
  totalRevenue: number;
  averageRevenuePerBusiness: number;
  totalOrders: number;
  totalCustomers: number;
  platformGrowth: number;
  topPerformingBusinesses: BusinessPerformance[];
  revenueByTier: {
    tier: string;
    revenue: number;
    businessCount: number;
  }[];
}

interface BusinessTrend {
  businessId: string;
  businessName: string;
  monthlyRevenue: {
    month: string;
    revenue: number;
  }[];
  monthlyOrders: {
    month: string;
    orders: number;
  }[];
}

const AdvancedBusinessAnalytics: React.FC = () => {
  const [businesses, setBusinesses] = useState<BusinessPerformance[]>([]);
  const [platformMetrics, setPlatformMetrics] = useState<PlatformMetrics | null>(null);
  const [businessTrends, setBusinessTrends] = useState<BusinessTrend[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBusiness, setSelectedBusiness] = useState<BusinessPerformance | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('revenue');
  const { format } = useCurrencyFormatter();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [businessesRes, metricsRes, trendsRes] = await Promise.all([
        api.get('/api/platform-owner/analytics/business-performance'),
        api.get('/api/platform-owner/analytics/platform-metrics'),
        api.get('/api/platform-owner/analytics/business-trends')
      ]);
      
      setBusinesses(businessesRes.data || []);
      setPlatformMetrics(metricsRes.data || null);
      setBusinessTrends(trendsRes.data || []);
    } catch (error) {
      console.error('Error loading advanced analytics data:', error);
      // Mock data for development
      setBusinesses([
        {
          id: '1',
          businessName: 'TechMart Electronics',
          businessId: 'techmart-001',
          totalRevenue: 1250000,
          totalOrders: 8500,
          averageOrderValue: 147,
          customerCount: 3200,
          growthRate: 15.5,
          status: 'active',
          subscriptionTier: 'premium',
          lastActivity: '2024-01-20T10:30:00Z',
          performanceScore: 92
        },
        {
          id: '2',
          businessName: 'Fashion Forward',
          businessId: 'fashion-002',
          totalRevenue: 890000,
          totalOrders: 6200,
          averageOrderValue: 143,
          customerCount: 2100,
          growthRate: 8.2,
          status: 'active',
          subscriptionTier: 'standard',
          lastActivity: '2024-01-20T09:15:00Z',
          performanceScore: 78
        },
        {
          id: '3',
          businessName: 'Home & Garden Plus',
          businessId: 'homegarden-003',
          totalRevenue: 650000,
          totalOrders: 4800,
          averageOrderValue: 135,
          customerCount: 1800,
          growthRate: 12.8,
          status: 'active',
          subscriptionTier: 'premium',
          lastActivity: '2024-01-20T08:45:00Z',
          performanceScore: 85
        },
        {
          id: '4',
          businessName: 'Sports Equipment Co',
          businessId: 'sports-004',
          totalRevenue: 420000,
          totalOrders: 3100,
          averageOrderValue: 135,
          customerCount: 1200,
          growthRate: -2.1,
          status: 'inactive',
          subscriptionTier: 'basic',
          lastActivity: '2024-01-15T14:20:00Z',
          performanceScore: 45
        },
        {
          id: '5',
          businessName: 'Book Haven',
          businessId: 'books-005',
          totalRevenue: 280000,
          totalOrders: 2200,
          averageOrderValue: 127,
          customerCount: 900,
          growthRate: 5.3,
          status: 'active',
          subscriptionTier: 'basic',
          lastActivity: '2024-01-20T11:10:00Z',
          performanceScore: 62
        }
      ]);
      setPlatformMetrics({
        totalBusinesses: 45,
        activeBusinesses: 38,
        totalRevenue: 3490000,
        averageRevenuePerBusiness: 77555,
        totalOrders: 24800,
        totalCustomers: 9200,
        platformGrowth: 12.3,
        topPerformingBusinesses: [],
        revenueByTier: [
          { tier: 'premium', revenue: 1900000, businessCount: 12 },
          { tier: 'standard', revenue: 1200000, businessCount: 18 },
          { tier: 'basic', revenue: 390000, businessCount: 15 }
        ]
      });
      setBusinessTrends([
        {
          businessId: 'techmart-001',
          businessName: 'TechMart Electronics',
          monthlyRevenue: [
            { month: '2023-10', revenue: 95000 },
            { month: '2023-11', revenue: 105000 },
            { month: '2023-12', revenue: 120000 },
            { month: '2024-01', revenue: 125000 }
          ],
          monthlyOrders: [
            { month: '2023-10', orders: 650 },
            { month: '2023-11', orders: 720 },
            { month: '2023-12', orders: 800 },
            { month: '2024-01', orders: 850 }
          ]
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'inactive': return 'bg-gray-100 text-gray-800';
      case 'suspended': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPerformanceColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'premium': return 'bg-purple-100 text-purple-800';
      case 'standard': return 'bg-blue-100 text-blue-800';
      case 'basic': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredBusinesses = businesses.filter(business => {
    if (filterStatus === 'all') return true;
    return business.status === filterStatus;
  });

  const sortedBusinesses = [...filteredBusinesses].sort((a, b) => {
    switch (sortBy) {
      case 'revenue':
        return b.totalRevenue - a.totalRevenue;
      case 'orders':
        return b.totalOrders - a.totalOrders;
      case 'growth':
        return b.growthRate - a.growthRate;
      case 'performance':
        return b.performanceScore - a.performanceScore;
      default:
        return b.totalRevenue - a.totalRevenue;
    }
  });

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
          <h1 className="text-2xl font-bold text-gray-900">Advanced Business Analytics</h1>
          <p className="text-gray-600">Deep insights into business performance across the platform</p>
        </div>
        <div className="flex items-center space-x-4">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          >
            <option value="revenue">Sort by Revenue</option>
            <option value="orders">Sort by Orders</option>
            <option value="growth">Sort by Growth</option>
            <option value="performance">Sort by Performance</option>
          </select>
        </div>
      </div>

      {/* Platform Overview */}
      {platformMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Total Businesses</h3>
            <p className="text-2xl font-bold text-gray-900">{platformMetrics.totalBusinesses || 0}</p>
            <p className="text-sm text-green-600">+{platformMetrics.activeBusinesses || 0} active</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Total Revenue</h3>
1            <p className="text-2xl font-bold text-green-600">{format(platformMetrics.totalRevenue || 0)}</p>
            <p className="text-sm text-gray-600">Avg: {format(platformMetrics.averageRevenuePerBusiness || 0)}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Total Orders</h3>
            <p className="text-2xl font-bold text-blue-600">{(platformMetrics.totalOrders || 0).toLocaleString()}</p>
            <p className="text-sm text-gray-600">Across all businesses</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Platform Growth</h3>
            <p className="text-2xl font-bold text-purple-600">+{platformMetrics.platformGrowth || 0}%</p>
            <p className="text-sm text-gray-600">This month</p>
          </div>
        </div>
      )}

      {/* Revenue by Subscription Tier */}
      {platformMetrics && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Revenue by Subscription Tier</h2>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Array.isArray(platformMetrics.revenueByTier) ? platformMetrics.revenueByTier.map((tier) => (
                <div key={tier.tier || 'unknown'} className="text-center">
                  <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getTierColor(tier.tier || 'basic')}`}>
                    {(tier.tier || 'basic').charAt(0).toUpperCase() + (tier.tier || 'basic').slice(1)}
                  </div>
                  <p className="text-2xl font-bold text-gray-900 mt-2">${(tier.revenue || 0).toLocaleString()}</p>
                  <p className="text-sm text-gray-600">{tier.businessCount || 0} businesses</p>
                </div>
              )) : null}
            </div>
          </div>
        </div>
      )}

      {/* Business Performance Table */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Business Performance</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Business
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Revenue
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Orders
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Avg. Order
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customers
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Growth
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Performance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {Array.isArray(sortedBusinesses) ? sortedBusinesses.map((business) => (
                <tr key={business.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{business.businessName}</div>
                      <div className="text-sm text-gray-500">{business.businessId}</div>
                      <div className="text-xs text-gray-400">
                        Last activity: {new Date(business.lastActivity).toLocaleDateString()}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    ${(business.totalRevenue || 0).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {(business.totalOrders || 0).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${business.averageOrderValue || 0}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {(business.customerCount || 0).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`text-sm font-medium ${
                      (business.growthRate || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {(business.growthRate || 0) >= 0 ? '+' : ''}{business.growthRate || 0}%
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(business.status)}`}>
                      {business.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className={`text-sm font-medium ${getPerformanceColor(business.performanceScore || 0)}`}>
                        {business.performanceScore || 0}/100
                      </span>
                      <div className="ml-2 w-16 bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            (business.performanceScore || 0) >= 90 ? 'bg-green-600' :
                            (business.performanceScore || 0) >= 70 ? 'bg-yellow-600' : 'bg-red-600'
                          }`}
                          style={{ width: `${business.performanceScore || 0}%` }}
                        ></div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => setSelectedBusiness(business)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              )) : null}
            </tbody>
          </table>
        </div>
      </div>

      {/* Business Trends Chart Placeholder */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Business Growth Trends</h2>
        </div>
        <div className="p-6">
          <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="text-gray-500 mb-2">📈</div>
              <p className="text-gray-600">Business growth trends visualization</p>
              <p className="text-sm text-gray-500">Integration with Chart.js for trend analysis</p>
            </div>
          </div>
        </div>
      </div>

      {/* Performance Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Top Performers</h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {Array.isArray(sortedBusinesses) ? sortedBusinesses.slice(0, 5).map((business, index) => (
                <div key={business.id} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <span className="text-sm font-medium text-gray-500 w-6">#{index + 1}</span>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900">{business.businessName}</p>
                      <p className="text-xs text-gray-500">${(business.totalRevenue || 0).toLocaleString()}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-medium ${getPerformanceColor(business.performanceScore || 0)}`}>
                    {business.performanceScore || 0}/100
                  </span>
                </div>
              )) : null}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Growth Leaders</h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {Array.isArray(sortedBusinesses) ? sortedBusinesses
                .filter(b => (b.growthRate || 0) > 0)
                .sort((a, b) => (b.growthRate || 0) - (a.growthRate || 0))
                .slice(0, 5)
                .map((business, index) => (
                  <div key={business.id} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-500 w-6">#{index + 1}</span>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">{business.businessName}</p>
                        <p className="text-xs text-gray-500">{business.totalOrders || 0} orders</p>
                      </div>
                    </div>
                    <span className="text-sm font-medium text-green-600">
                      +{business.growthRate || 0}%
                    </span>
                  </div>
                )) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvancedBusinessAnalytics;
